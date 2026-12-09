// Copies each question's subCategory from the bundled package JSON into
// questions.sub_category (migration 015). A row is only touched when its text
// still equals the JSON text, so a question an admin rewrote in the database is
// never given a label that belonged to the old wording.
//
// Usage: node scripts/backfill-sub-category.mjs [--apply]
// Without --apply it reports what would change and writes nothing.
// Never prints DATABASE_URL.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { neon } from '@neondatabase/serverless';

const root = fileURLToPath(new URL('..', import.meta.url));
const env = {};
for (const raw of readFileSync(root + '.env.local', 'utf8').split(/\r?\n/)) {
  const line = raw.trim();
  if (!line || line.startsWith('#') || !line.includes('=')) continue;
  const i = line.indexOf('=');
  env[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
}
if (!env.DATABASE_URL?.startsWith('postgres')) {
  console.error('DATABASE_URL missing from .env.local');
  process.exit(1);
}
const apply = process.argv.includes('--apply');
const sql = neon(env.DATABASE_URL);

const files = [['tryout-1', 'src/data/sample_questions.json']];
for (const f of readdirSync(root + 'src/data/packages')) {
  const m = f.match(/^(tryout-[\w-]+)\.json$/);
  if (m && m[1] !== 'tryout-1') files.push([m[1], 'src/data/packages/' + f]);
}

const stats = { set: 0, cleared: 0, unchanged: 0, textDiffers: 0, notInDb: 0 };
for (const [pkg, path] of files) {
  const questions = JSON.parse(readFileSync(root + path, 'utf8'));
  const rows = await sql`SELECT number, text, sub_category FROM questions WHERE package_id = ${pkg}`;
  const byNumber = new Map(rows.map((r) => [Number(r.number), r]));
  const updates = [];
  for (const q of questions) {
    const row = byNumber.get(Number(q.id));
    if (!row) { stats.notInDb++; continue; }
    if (row.text !== q.text) { stats.textDiffers++; continue; }
    const want = q.subCategory?.trim() || null;
    if ((row.sub_category ?? null) === want) { stats.unchanged++; continue; }
    want ? stats.set++ : stats.cleared++;
    updates.push({ number: Number(q.id), want });
  }
  if (apply && updates.length) {
    await sql`
      UPDATE questions AS q SET sub_category = u.want
      FROM jsonb_to_recordset(${JSON.stringify(updates)}::jsonb) AS u(number int, want text)
      WHERE q.package_id = ${pkg} AND q.number = u.number
    `;
  }
}
console.log(apply ? 'APPLIED' : 'DRY RUN (pass --apply to write)', stats);
