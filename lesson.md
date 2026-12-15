# Catatan pembelajaran Developer B

## 2026-12-15 · Persiapan

- Gunakan `BACKEND_STRUCTURE.md` untuk kontrak dan `PRD.md` untuk batas kelas. Aktivitas membatik memerlukan canting yang terlihat sedang digunakan pada kain. Foto alat saja masuk kelas `unknown`.
- Pisahkan bukti pengujian kontrak, inferensi dengan model, dan pengujian perangkat. Ketiganya menjawab pertanyaan yang berbeda.
- Pertahankan satu entri per temuan yang bisa dipakai kembali. Catat langkah yang berubah serta alasan atau bukti yang mendasarinya.

## 2026-12-15 · Validasi dan evaluasi

- Periksa properti format yang opsional setelah decoding. JPEG biasa bisa tidak memiliki atribut animasi meskipun foto valid.
- Saat pekerjaan model CPU melewati batas tunggu HTTP, pertahankan slot inferensi sampai thread selesai. Ini membatasi penggunaan sumber daya selama klien mencoba ulang.
- Ukur false acceptance hanya dari sampel berlabel `unknown`, dan laporkan pembilang serta penyebutnya. Kalibrasi ambang memakai validasi, lalu bekukan artefak serta inventaris sebelum membuka hasil test.
- Periksa gambar langsung sebelum membekukan label. Satu foto berjudul kain batik ternyata memperlihatkan penggunaan canting. Satu foto kompleks Lawang Sewu lebih menonjolkan bangunan tambahan daripada fasad yang bisa dikenali, sehingga diganti untuk split test.
- Sertakan bangunan kolonial dari kota yang sama dalam data negatif. Pada percobaan awal, bentuk dan warna Gereja Blenduk cukup mirip untuk memicu penerimaan salah sebagai Lawang Sewu. Pertahankan foto tantangan yang sudah dilihat sebagai data diagnosis dan kumpulkan foto baru untuk pengukuran akhir.

## 2026-12-15 · Dataset tambahan

- Audit semua foto secara visual sebelum memakai nama folder sebagai label. Dari 37 file dalam folder Cantin Batik, tiga kandidat jelas menunjukkan canting dipakai pada kain dan 30 hanya menampilkan motif atau kain jadi.
- Cocokkan dataset masuk dengan arsip evaluasi sebelumnya. Versi lebih kecil dari foto yang sama bisa memiliki hash file dan piksel yang berbeda. Catat kedua versi agar contoh yang sudah dilihat tidak dihitung sebagai pengujian baru.
- Periksa tabel jumlah per kelas setelah membagi grup. Total test delapan foto pada pratinjau ini menyembunyikan bahwa kelas aktivitas canting memiliki nol foto di test.

## 2026-12-15 · Pemeriksaan backend bawaan

- Jalankan uji media dengan direktori model yang dipakai saat startup normal. Tes kontrak menyuntikkan layanan contoh dan benchmark sebelumnya memakai direktori gabungan, sehingga keduanya bisa lulus saat model visi bawaan belum terpasang.
- Periksa arti terjemahan terpisah dari status HTTP dan akurasi transkripsi. OPUS-MT bisa mengembalikan nama bahasa yang salah untuk transkrip yang tepat. Uji juga nama tempat dan istilah kerajinan.
- Uji motif tunggal dan lorong gedung sebagai contoh negatif. Kain bermotif berulang dan interior generik saja belum mencakup dua jenis kekeliruan tersebut.
- Saat mengubah pilihan teks pembanding CLIP, periksa lagi skor tiap kelas. Penambahan pembanding motif menurunkan skor satu foto aktivitas asli dari 0,847 menjadi 0,771. Simpan versi teks dan ambang bersama hasil. Foto yang dipakai untuk memilih keduanya menjadi contoh pengembangan.
- Uji jalur glosarium dan model terjemahan dengan masukan berbeda agar keberhasilan satu frasa pendek tidak menutupi kegagalan inferensi. Periksa juga isi MP3 melalui URL dari respons prediksi, termasuk durasi dan keberadaan sinyal audio.
