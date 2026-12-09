import type { QuestionCategory } from '@/lib/types';
import { DRILL_TOPICS, type DrillTopic } from '@/lib/drillHelper';

/**
 * One name per subtopic.
 *
 * Packages were written over time by different pipelines, so the same topic
 * arrives as "Serial Gambar", "Figural Serial" and "Figural - Serial", and some
 * packages carry only the category name ("TIU") as a placeholder. The
 * diagnostic groups by this string, so every spelling became its own row and a
 * placeholder became a meaningless "TIU 12/35" row. Everything that shows or
 * stores a subtopic goes through `canonicalSubtopic`.
 */
const ALIASES: Record<QuestionCategory, Record<string, string>> = {
  TWK: {
    'nasionalisme': 'Nasionalisme',
    'integritas': 'Integritas',
    'bela negara': 'Bela Negara',
    'pilar negara': 'Pilar Negara',
    'pilar negara (pancasila)': 'Pilar Negara',
    'pilar negara (uud 1945)': 'Pilar Negara',
    'bahasa indonesia': 'Bahasa Indonesia',
  },
  TIU: {
    'verbal sinonim': 'Sinonim',
    'sinonim': 'Sinonim',
    'verbal antonim': 'Antonim',
    'antonim': 'Antonim',
    'verbal analogi': 'Analogi Verbal',
    'verbal - analogi': 'Analogi Verbal',
    'analogi verbal': 'Analogi Verbal',
    'verbal silogisme': 'Silogisme',
    'verbal - silogisme': 'Silogisme',
    'silogisme': 'Silogisme',
    'penalaran deduktif': 'Silogisme',
    'verbal analitis': 'Penalaran Analitis',
    'verbal - analitis': 'Penalaran Analitis',
    'penalaran analitis': 'Penalaran Analitis',
    'penalaran induktif': 'Penalaran Induktif',
    'numerik deret angka': 'Deret Angka',
    'numerik - deret angka': 'Deret Angka',
    'deret angka': 'Deret Angka',
    'numerik berhitung': 'Berhitung',
    'numerik - berhitung': 'Berhitung',
    'berhitung': 'Berhitung',
    'hitung cepat': 'Berhitung',
    'numerik perbandingan kuantitatif': 'Perbandingan Kuantitatif',
    'perbandingan kuantitatif': 'Perbandingan Kuantitatif',
    'numerik soal cerita': 'Soal Cerita',
    'numerik - soal cerita': 'Soal Cerita',
    'soal cerita': 'Soal Cerita',
    'penalaran kuantitatif': 'Soal Cerita',
    'kecukupan data': 'Kecukupan Data',
    'serial gambar': 'Figural Serial',
    'figural serial': 'Figural Serial',
    'analogi gambar': 'Figural Analogi',
    'figural analogi': 'Figural Analogi',
    'ketidaksamaan gambar': 'Figural Ketidaksamaan',
    'figural - ketidaksamaan': 'Figural Ketidaksamaan',
    'figural ketidaksamaan': 'Figural Ketidaksamaan',
    'figural matriks': 'Figural Matriks',
    'penalaran spasial / jaring kubus': 'Figural Spasial',
    'pola spasial': 'Figural Spasial',
    'figural spasial': 'Figural Spasial',
    'figural': 'Figural',
  },
  TKP: {
    'pelayanan publik': 'Pelayanan Publik',
    'jejaring kerja': 'Jejaring Kerja',
    'sosial budaya': 'Sosial Budaya',
    'teknologi informasi dan komunikasi': 'Teknologi Informasi dan Komunikasi',
    'teknologi informasi & komunikasi': 'Teknologi Informasi dan Komunikasi',
    'profesionalisme': 'Profesionalisme',
    'anti radikalisme': 'Anti Radikalisme',
    // Aspects of the pre-2024 TKP blueprint, still present in older packages.
    'orientasi pelayanan': 'Orientasi Pelayanan',
    'integritas diri': 'Integritas Diri',
    'semangat berprestasi': 'Semangat Berprestasi',
    'kemauan belajar': 'Kemauan Belajar',
    'kerjasama tim': 'Kerjasama Tim',
    'kepemimpinan': 'Kepemimpinan',
    'bekerja mandiri': 'Bekerja Mandiri',
    'kemampuan adaptasi': 'Kemampuan Adaptasi',
    'kemampuan beradaptasi': 'Kemampuan Adaptasi',
    'pengendalian diri': 'Pengendalian Diri',
    'mengendalikan diri': 'Pengendalian Diri',
  },
};

/** Every canonical name per category, in display order. */
export const SUBTOPICS: Record<QuestionCategory, string[]> = {
  TWK: Array.from(new Set(Object.values(ALIASES.TWK))),
  TIU: Array.from(new Set(Object.values(ALIASES.TIU))),
  TKP: Array.from(new Set(Object.values(ALIASES.TKP))),
};

/**
 * The canonical subtopic for a raw label, or null when the label is missing,
 * a placeholder (the bare category name) or unknown. Null reads as "Umum".
 */
export function canonicalSubtopic(
  category: QuestionCategory,
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  const key = raw.replace(/\s+/g, ' ').trim().toLowerCase();
  return ALIASES[category]?.[key] ?? null;
}

/**
 * Which drill a subtopic practises. A diagnostic row links to `/drill/...`,
 * and that route only knows DRILL_TOPICS, so a subtopic without a drill must
 * not render a link (it 404'd for "Pilar Negara", "Figural Serial", ...).
 */
const DRILL_FOR: Record<QuestionCategory, Record<string, string>> = {
  TWK: {
    Nasionalisme: 'Nasionalisme',
    Integritas: 'Integritas',
    'Bela Negara': 'Bela Negara',
    'Pilar Negara': 'Pancasila',
    'Bahasa Indonesia': 'Bahasa Indonesia',
  },
  TIU: {
    'Analogi Verbal': 'Analogi',
    Silogisme: 'Silogisme',
    'Penalaran Analitis': 'Analitis',
    'Deret Angka': 'Deret Angka',
    Berhitung: 'Soal Cerita',
    'Perbandingan Kuantitatif': 'Soal Cerita',
    'Soal Cerita': 'Soal Cerita',
    'Kecukupan Data': 'Soal Cerita',
    'Figural Serial': 'Figural',
    'Figural Analogi': 'Figural',
    'Figural Ketidaksamaan': 'Figural',
    'Figural Matriks': 'Figural',
    'Figural Spasial': 'Figural',
    Figural: 'Figural',
  },
  TKP: {
    'Pelayanan Publik': 'Pelayanan Publik',
    'Orientasi Pelayanan': 'Pelayanan Publik',
    'Jejaring Kerja': 'Jejaring Kerja',
    'Kerjasama Tim': 'Jejaring Kerja',
    'Sosial Budaya': 'Sosial Budaya',
    'Teknologi Informasi dan Komunikasi': 'TIK',
    Profesionalisme: 'Profesionalisme',
    'Anti Radikalisme': 'Anti-Radikalisme',
  },
};

export function drillTopicFor(category: QuestionCategory, subtopic: string): DrillTopic | null {
  const target = DRILL_FOR[category]?.[subtopic];
  if (!target) return null;
  return DRILL_TOPICS.find((t) => t.category === category && t.subCategory === target) ?? null;
}

/**
 * True when some subtopic maps to this drill. A drill no subtopic reaches
 * ("UUD 1945": Pilar Negara maps to Pancasila) can only be filled by matching
 * question text, so it keeps the text heuristic.
 */
export function drillHasSubtopics(category: QuestionCategory, drill: string): boolean {
  const d = drill.toLowerCase();
  return Object.values(DRILL_FOR[category] ?? {}).some((t) => t.toLowerCase() === d);
}
