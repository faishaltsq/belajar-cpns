// src/app/api/pro/recap/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { aggregateWrongAnswers, groupByCategory, type QuestionRow } from '@/lib/wrongAnswerRecap';
import { loadStaticPackage } from '@/lib/loadPackage';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest) {
  try {
    const token = cookies().get('cpns_token')?.value;
    const payload = token ? await verifyToken(token) : null;
    if (!payload?.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sql = getDb();
    if (!sql) {
      return NextResponse.json({ error: 'DATABASE_URL not set' }, { status: 500 });
    }

    const userRows = await sql`
      SELECT is_pro FROM users WHERE id = ${payload.userId} LIMIT 1
    `;
    if (userRows.length === 0 || !userRows[0].is_pro) {
      return NextResponse.json(
        { error: 'PRO_REQUIRED', message: 'Fitur ini hanya untuk akun PRO.' },
        { status: 403 }
      );
    }

    const [resultRows, questionRows] = await Promise.all([
      sql`
        SELECT package_id, answers
        FROM exam_results
        WHERE user_id = ${payload.userId}
          AND answers IS NOT NULL
          AND answers::text <> '{}'
        ORDER BY finished_at ASC
      `,
      sql`
        SELECT package_id, number, category, correct_answer, explanation, options
        FROM questions
      `,
    ]);

    const results = (resultRows as any[]).map((r) => ({
      packageId: r.package_id,
      answers: (r.answers ?? {}) as Record<string, string>,
    }));

    const questions = (questionRows as any[]).map((q) => ({
      packageId: q.package_id,
      number: Number(q.number),
      category: q.category,
      correctAnswer: q.correct_answer ?? null,
      explanation: q.explanation ?? null,
      options: Array.isArray(q.options)
        ? q.options.map((o: any) => ({ id: o?.id ?? '', score: typeof o?.score === 'number' ? o.score : 0 }))
        : [],
    }));

    // Packages that ship only as bundled JSON (tryout-35..37) have no rows in
    // `questions`; grading reads them from that JSON, so the recap must too or
    // their wrong answers silently vanish from it.
    const covered = new Set(questions.map((q) => q.packageId));
    const missing = Array.from(new Set(results.map((r) => r.packageId))).filter(
      (id) => id && !covered.has(id)
    );
    for (const pkgId of missing) {
      for (const q of await loadStaticPackage(pkgId)) {
        questions.push({
          packageId: pkgId,
          number: Number(q.id),
          category: q.category,
          correctAnswer: null, // best answer comes from option scores, as in the scorer
          explanation: q.explanation ?? null,
          options: q.options.map((o) => ({ id: o.id, score: typeof o.score === 'number' ? o.score : 0 })),
        } satisfies QuestionRow);
      }
    }

    const items = aggregateWrongAnswers(results, questions);
    const grouped = groupByCategory(items);

    const byPackage: Record<string, number> = {};
    for (const i of items) byPackage[i.packageId] = (byPackage[i.packageId] ?? 0) + 1;

    return NextResponse.json({ success: true, isPro: true, total: items.length, grouped, byPackage });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[pro/recap]', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
