import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { ExamAnswer, Question, QuestionCategory } from '@/lib/types';
import { DRILL_TOPICS } from '@/lib/drillHelper';
import { normalizeSubtopics } from '@/lib/loadPackage';
import { SUBTOPICS, canonicalSubtopic, drillHasSubtopics, drillTopicFor } from '@/lib/subtopics';
import { calculateSubcategoryDiagnostic } from '@/lib/diagnostic';

const CATS: QuestionCategory[] = ['TWK', 'TIU', 'TKP'];

function packageFiles(): [string, string][] {
  const dir = path.join(process.cwd(), 'src/data/packages');
  const out: [string, string][] = [['tryout-1', path.join(process.cwd(), 'src/data/sample_questions.json')]];
  for (const f of fs.readdirSync(dir)) {
    const m = f.match(/^(tryout-[\w-]+)\.json$/);
    if (m && m[1] !== 'tryout-1') out.push([m[1], path.join(dir, f)]);
  }
  return out;
}

describe('canonicalSubtopic', () => {
  it('folds every spelling of one topic into one name', () => {
    expect(canonicalSubtopic('TIU', 'Serial Gambar')).toBe('Figural Serial');
    expect(canonicalSubtopic('TIU', 'Figural Serial')).toBe('Figural Serial');
    expect(canonicalSubtopic('TIU', 'Verbal - Analogi')).toBe('Analogi Verbal');
    expect(canonicalSubtopic('TIU', 'Verbal Analogi')).toBe('Analogi Verbal');
    expect(canonicalSubtopic('TIU', '  penalaran   deduktif ')).toBe('Silogisme');
    expect(canonicalSubtopic('TKP', 'Teknologi Informasi & Komunikasi')).toBe('Teknologi Informasi dan Komunikasi');
    expect(canonicalSubtopic('TKP', 'Mengendalikan Diri')).toBe('Pengendalian Diri');
    expect(canonicalSubtopic('TWK', 'Pilar Negara (UUD 1945)')).toBe('Pilar Negara');
  });

  it('treats the bare category name and unknown labels as no subtopic', () => {
    expect(canonicalSubtopic('TIU', 'TIU')).toBeNull();
    expect(canonicalSubtopic('TWK', 'TWK')).toBeNull();
    expect(canonicalSubtopic('TKP', 'Kategori Karangan')).toBeNull();
    expect(canonicalSubtopic('TKP', '')).toBeNull();
    expect(canonicalSubtopic('TKP', undefined)).toBeNull();
  });

  it('does not let a label cross categories', () => {
    // "Integritas" is a TWK topic; the TKP aspect is "Integritas Diri".
    expect(canonicalSubtopic('TKP', 'Integritas')).toBeNull();
    expect(canonicalSubtopic('TWK', 'Integritas')).toBe('Integritas');
  });
});

describe('drillTopicFor', () => {
  it('only ever returns a drill the /drill route serves', () => {
    for (const cat of CATS) {
      for (const sub of SUBTOPICS[cat]) {
        const d = drillTopicFor(cat, sub);
        if (d) expect(DRILL_TOPICS).toContainEqual(d);
      }
    }
  });

  it('links the subtopics that used to 404 to a real drill', () => {
    expect(drillTopicFor('TWK', 'Pilar Negara')?.subCategory).toBe('Pancasila');
    expect(drillTopicFor('TIU', 'Figural Serial')?.subCategory).toBe('Figural');
    expect(drillTopicFor('TIU', 'Silogisme')?.subCategory).toBe('Silogisme');
    expect(drillTopicFor('TKP', 'Anti Radikalisme')?.subCategory).toBe('Anti-Radikalisme');
    expect(drillTopicFor('TKP', 'Teknologi Informasi dan Komunikasi')?.subCategory).toBe('TIK');
  });

  it('gives no drill for a subtopic none practises, so no dead "Latih" link renders', () => {
    expect(drillTopicFor('TIU', 'Sinonim')).toBeNull();
    expect(drillTopicFor('TKP', 'Kepemimpinan')).toBeNull();
    expect(drillTopicFor('TWK', 'Umum')).toBeNull();
  });

  it('keeps text matching for a drill no subtopic reaches', () => {
    expect(drillHasSubtopics('TWK', 'Pancasila')).toBe(true);
    expect(drillHasSubtopics('TWK', 'UUD 1945')).toBe(false);
  });
});

describe('package content', () => {
  it('every subtopic label in a bundled package is a known spelling', () => {
    const unknown: string[] = [];
    for (const [pkg, file] of packageFiles()) {
      for (const q of JSON.parse(fs.readFileSync(file, 'utf8')) as Question[]) {
        if (q.subCategory && !canonicalSubtopic(q.category, q.subCategory)) {
          unknown.push(`${pkg}#${q.id} ${q.category} "${q.subCategory}"`);
        }
      }
    }
    expect(unknown).toEqual([]);
  });

  it('no package hands out labels round-robin by position', () => {
    // tryout-8..17 once labelled question n with topic n mod 5 regardless of
    // content ("Burung : Terbang = Ikan" filed under Integritas). Five or more
    // distinct labels cycling with a fixed period across a whole section is
    // that pattern; tryout-1's TIU cycles too, but its text names the topic.
    const offenders: string[] = [];
    for (const [pkg, file] of packageFiles()) {
      if (pkg === 'tryout-1') continue;
      const qs = JSON.parse(fs.readFileSync(file, 'utf8')) as Question[];
      for (const cat of CATS) {
        const labels = qs.filter((q) => q.category === cat && q.subCategory).map((q) => q.subCategory);
        const k = new Set(labels.slice(0, 7)).size;
        if (k < 5 || labels.length < 2 * k) continue;
        if (labels.every((l, i) => l === labels[i % k])) offenders.push(`${pkg} ${cat}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe('normalizeSubtopics', () => {
  it('stops placeholders from becoming their own diagnostic row', () => {
    const q = (id: number, category: QuestionCategory, subCategory: string): Question => ({
      id,
      category,
      subCategory,
      text: 't',
      explanation: '',
      options: [
        { id: 'A', text: 'a', score: 5 },
        { id: 'B', text: 'b', score: 0 },
      ],
    });
    const questions = normalizeSubtopics([
      q(1, 'TIU', 'TIU'),
      q(2, 'TIU', 'Serial Gambar'),
      q(3, 'TIU', 'Figural Serial'),
    ]);
    expect(questions.map((x) => x.subCategory)).toEqual(['', 'Figural Serial', 'Figural Serial']);

    const answers = [
      { questionId: 1, selectedOptionId: 'A' },
      { questionId: 2, selectedOptionId: 'A' },
      { questionId: 3, selectedOptionId: 'B' },
    ] as ExamAnswer[];
    const report = calculateSubcategoryDiagnostic(questions, answers);
    const names = report.allSubcategories.map((s) => s.name).sort();
    expect(names).toEqual(['Figural Serial', 'Umum']);
    expect(report.allSubcategories.find((s) => s.name === 'Figural Serial')?.total).toBe(2);
  });
});
