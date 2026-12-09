-- Paket terbaru 2026: tryout-35, tryout-36, tryout-37.
--
-- /api/packages membaca katalog dari tabel packages bila tabel itu berisi, jadi
-- paket baru baru tampil di /simulasi setelah barisnya ada di sini. Soalnya
-- tetap dilayani dari src/data/packages/tryout-3{5,6,7}.json (loadPackage jatuh
-- ke JSON statis selama tabel questions belum berisi paket ini).
--
-- Jalankan: node scripts/apply-migration.mjs migrations/014_packages_2026.sql
-- Aman diulang (upsert).

INSERT INTO packages (id, title, description, question_count, duration_sec, is_active)
VALUES
  ('tryout-35', 'Tryout 35 (Paket 1 2026)', 'Paket terbaru 2026 — 30 TWK, 35 TIU (termasuk figural bergambar), 45 TKP', 110, 6000, true),
  ('tryout-36', 'Tryout 36 (Paket 2 2026)', 'Paket terbaru 2026 — 30 TWK, 35 TIU (termasuk figural bergambar), 45 TKP', 110, 6000, true),
  ('tryout-37', 'Tryout 37 (Paket 3 2026)', 'Paket terbaru 2026 — 30 TWK, 35 TIU (termasuk figural bergambar), 45 TKP', 110, 6000, true)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  question_count = EXCLUDED.question_count,
  duration_sec = EXCLUDED.duration_sec,
  is_active = true,
  updated_at = now();
