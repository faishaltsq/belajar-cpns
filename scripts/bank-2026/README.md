# Bank soal paket 2026 (tryout-35, 36, 37)

Sumber tunggal untuk tiga paket "Terbaru 2026". JSON di `src/data/packages/`
dan gambar di `public/images/questions/2026/` adalah **hasil build** dari folder
ini: ubah soal di sini, lalu build ulang. Jangan edit JSON-nya langsung, karena
akan tertimpa pada build berikutnya.

| File | Isi |
|---|---|
| `p{1,2,3}_twk.py` | 30 soal TWK per paket (paket 1 = tryout-35, dst.) |
| `p{1,2,3}_tiu.py` | 35 soal TIU, termasuk `build_figs()` untuk soal bergambar |
| `p{1,2,3}_tkp.py` | 45 soal TKP dengan bobot 1–5 per opsi |
| `fig.py` | Penggambar figur (serial, analogi, matriks, ketidaksamaan, tabel angka) dengan Pillow |
| `build.py` | Merakit paket: mengacak posisi kunci secara seimbang, menggambar figur, menulis JSON |
| `seo.py` | Mencetak entri `TRYOUT_SEO` (topik, contoh soal, komposisi) dari JSON paket |

## Pemakaian

```sh
pip install pillow
python scripts/bank-2026/build.py . --check   # validasi + bandingkan dengan JSON di repo, tidak menulis apa pun
python scripts/bank-2026/build.py .           # tulis ulang JSON dan gambar
python scripts/bank-2026/seo.py .             # cetak entri SEO setelah build
```

`--check` gagal (exit 1) jika jumlah soal bukan 30/35/45, kunci TWK/TIU tidak
tepat satu opsi berskor 5, ada opsi kembar, atau JSON di repo berbeda dari hasil
build. Jalankan sebelum commit setiap kali sumber diubah.

## Setelah build

Paket 2026 disajikan dari JSON (tidak ada baris di tabel `questions`), jadi
perubahan langsung berlaku setelah deploy. Jika suatu saat paket ini di-seed ke
database, jalankan juga `node scripts/backfill-sub-category.mjs --apply` agar
subtopiknya ikut tersalin.

Posisi kunci diacak per paket. Soal yang pembahasannya menyebut "pilihan X",
"opsi X" atau "X:" tidak diacak (`kind()` di `build.py`), tetapi bentuk lain
seperti "Kalimat C hemat ..." tidak terdeteksi dan hurufnya akan salah setelah
diacak. Itulah yang terjadi pada tryout-36 #29. Tulis pembahasan tanpa huruf
opsi; `tests/pembahasan-quality.test.ts` menolak pembahasan yang mengklaim huruf
selain kunci.
