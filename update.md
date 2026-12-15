# Pembaruan Developer B

## 2026-12-15 · Persiapan

- Tujuh dokumen Markdown proyek sudah dibaca. Pengerjaan dimulai di branch lokal `developer-b/backend-ml`.
- Inventaris awal menemukan Intel Core i7-1165G7 dengan 4 inti dan 8 thread serta Intel Iris Xe. Kapasitas RAM, memori grafis, dan versi driver akan dicatat setelah format keluaran inventaris diperiksa.
- Setelah setiap tahap, catat perubahan, pemeriksaan yang sudah berjalan, dan bukti yang masih diperlukan di file ini. Simpan temuan yang dapat digunakan lagi di `lesson.md`.

## 2026-12-15 · Kontrak API dan pipeline visi

- Inventaris lengkap menunjukkan 16,79 GB RAM terpasang, Intel Iris Xe dengan adapter RAM yang dilaporkan Windows 2,15 GB, dan driver `32.0.101.7088`.
- API meliputi liveness, status per model, klasifikasi foto, transkripsi, terjemahan teks, dan alur Talk gabungan. Fixture JSON mencakup kedua arah, penolakan visi, media rusak, dan kegagalan terjemahan setelah transkripsi.
- Pemeriksaan pertama menemukan bahwa sebagian format gambar tidak menyediakan atribut animasi dari decoder. Validasi diperbaiki dan suite dijalankan ulang.
- Pipeline visi kini memiliki manifest lisensi, split berdasarkan grup, pelatihan MobileNetV2, kalibrasi validasi, dan evaluasi dengan verifikasi sidik jari inventaris.

## 2026-12-15 · Inferensi suara dan HTTPS lokal

- Faster-Whisper Base CPU INT8 dan dua model OPUS-MT lulus alur transkripsi lalu terjemahan menggunakan dua rekaman publik. Permintaan pertama per bahasa memakan 3,36 detik untuk EN → ID dan 1,95 detik untuk ID → EN. Tiga pengulangan per bahasa memakan 2,47–3,03 detik dan 1,69–1,99 detik. Seluruh delapan permintaan berhasil dalam pengujian transport lokal TestClient.
- Pada sampel terbatas ini, transkripsi EN memiliki 0 kesalahan dari 1 kata dan ID memiliki 0 dari 2 kata. Peak RSS proses dengan tiga model audio tercatat 1,52 GB. Percobaan pertama memerlukan 140,19 detik sampai semua model audio siap.
- Uvicorn menerima WebM/Opus dan MP4/AAC melalui HTTPS loopback dengan verifikasi sertifikat dan respons 200 untuk kedua arah. Sampel merupakan hasil konversi rekaman publik. Perekaman dari Chrome Android, playback, keterjangkauan dari ponsel, dan penilaian penutur dwibahasa masih terbuka.
- Versi persis untuk runtime Windows CPU tercantum di [constraints-win-cpu.txt](backend/constraints-win-cpu.txt). Petunjuk startup, fixture dan reproduksi hasil ada di [panduan backend](backend/README.md).

## 2026-12-15 · Evaluasi awal MobileNetV2

- Lima epoch transfer learning memakai 9 sumber foto berlisensi, masing-masing 3 Lawang Sewu, 3 aktivitas canting, dan 3 `unknown`. Tiap split memakai satu foto per kelas. Empat file seed (`sewu-04`, `batik-03`, `unknown-03`, `unknown-04`) memakai pratinjau Commons resmi 960 piksel. Set tantangan berisi tiga sumber tambahan, termasuk satu pratinjau (`challenge-03`).
- Artefak lokal `mobilenetv2-smoke-809e999ac4a2` memakai ambang validasi 0,5957. Set held-out menghasilkan 2/3 klasifikasi benar, macro F1 0,556, dan 0/1 penerimaan salah untuk foto negatif. Model menerima batik, menolak foto Lawang Sewu pada sudut samping, dan menolak foto alat batik.
- Set tantangan menghasilkan 1/3 klasifikasi benar dan 1/2 penerimaan salah untuk foto negatif. Gereja Blenduk diterima sebagai Lawang Sewu. Artefak uji ini gagal pada kriteria pengenalan demo, dan pelatihan baseline secara normal masih menolak dataset di bawah 350 sumber unik.
- Laporan mentah tersimpan di `.local/vision-evaluation.json`. Bobot, gambar, dan rekaman uji disimpan di luar Git. Revisi bobot ImageNet MobileNetV2 yang dipakai ber-SHA256 `f8aff69536bd77a692c594f559c798c19bf7f3f36668fc9fa00b21c6aab4797c`.

## 2026-12-15 · Pemeriksaan gabungan dan pekerjaan terbuka

- MobileNetV2, Faster-Whisper, dan kedua OPUS-MT siap dalam satu worker pada CPU. Benchmark gabungan membukukan 24,45 detik hingga semua model siap dan peak RSS 1,63 GB. Empat foto dengan empat permintaan per foto mendapat respons HTTP 200 dalam 0,31–0,49 detik. Dua rekaman dengan empat permintaan per bahasa mendapat respons 200 dalam 1,70–3,40 detik. Angka ini memakai TestClient lokal, jadi waktu kamera, jaringan ponsel, dan playback belum tercakup. Laporan tersimpan di `.local/benchmark-combined.json`.
- Sebelas pengujian lulus. Cakupannya meliputi kontrak, dua arah bahasa, media rusak, batas durasi dan ukuran, transkrip saat terjemahan gagal, pembersihan unggahan, putus koneksi saat unggah, kapasitas saat timeout, isolasi split, dan metrik. Python berhasil mengompilasi kode backend dan ML, dan paket terpasang lolos pemeriksaan dependensi.
- Milestone berikutnya memerlukan minimal 350 foto unik berlisensi dengan cakupan tiap kelas, penilaian terjemahan oleh penutur dwibahasa, integrasi alur Developer A, serta uji kamera, mikrofon, playback, dan pemulihan jaringan pada perangkat demo. Artefak awal dan endpoint HTTPS loopback untuk pengujian lokal sudah diverifikasi. Publikasi menunggu hasil evaluasi dan tinjauan lisensi.
