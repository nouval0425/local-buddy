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

## 2026-12-15 · Inventaris dataset dari tim

- Folder `DATASET/` berisi 67 file gambar. Folder asal Cantin Batik memuat 37 file dan folder asal Lawang Sewu memuat 30 file. Hitungan tersebut mengikuti folder asal dan belum memakai label hasil pemeriksaan foto.
- Menambahkan `/DATASET/` ke `.gitignore` agar foto mentah tetap tersimpan lokal. Pemeriksaan dataset membaca file di tempatnya.

## 2026-12-15 · Audit label dan kesiapan split

- Seluruh 67 file bisa dibaca lewat prapemrosesan backend. Pemeriksaan SHA-256 isi file dan piksel menemukan nol duplikat persis di folder masuk. Pencocokan dengan arsip uji lama menemukan dua versi berukuran lebih kecil dari foto yang sudah dikenal. Satu di antaranya, `L18`, pernah dipakai untuk held-out dan dikeluarkan dari kandidat evaluasi akhir.
- Tinjauan visual menghasilkan 14 kandidat `lawang_sewu`, 3 kandidat `batik_canting_activity`, dan 43 kandidat `unknown`. Tujuh file ditahan untuk peninjauan karena foto arsip evaluasi sebelumnya, subjek utama ambigu, kolase, atau watermark dengan asal dan izin yang belum terverifikasi. Motif dan kain jadi dari folder Cantin Batik diberi label sementara `unknown`.
- Pratinjau split berbasis grup menghasilkan 42 train, 10 validation, dan 8 test. Kelas aktivitas canting terbagi 2/1/0, sehingga test belum mencakup ketiga kelas. Split pada manifest tetap kosong sampai grup, sumber, dan izin ditinjau.
- Inventaris lengkap, manifest sementara, dan hitungan split tersimpan di `.local/dataset-audit/`. Satu dari 60 kandidat sudah cocok dengan sumber dan lisensi yang tercatat. Bukti asal, kreator, dan izin 59 kandidat lain belum terverifikasi. Dataset ini belum memenuhi baseline 350 foto asli unik, dan training belum dijalankan.

## 2026-12-15 · Pemeriksaan backend bawaan

- Tujuh tes kontrak backend lulus. Pada pengujian model asli di `.local/models`, empat permintaan Talk dari dua rekaman Ogg berhasil (HTTP 200). Whisper mengenali ketiga kata acuan. Dua permintaan per foto untuk `sewu-01.jpg` dan `batik-01.jpg` semuanya gagal dengan HTTP 503 `model_unavailable`. Status visi `unconfigured` karena folder model bawaan hanya memuat ketiga model suara dan terjemahan.

## 2026-12-15 · Visi dan narasi di backend

- Menambahkan unduhan dan pemuatan CLIP ViT-B/32 lokal tanpa melatih ulang model. Backend memverifikasi SHA-256 bobot dan tetap mendukung artefak MobileNetV2. Respons prediksi yang diterima memuat deskripsi, tautan MP3 dan status konten contoh. Dua rekaman suara sintetis menggunakan Microsoft Zira Desktop. Sembilan tes backend lulus.
- Pengujian awal memakai ambang 0,80. Dua belas contoh lama (termasuk tiga foto tantangan) dipakai untuk pengembangan. Dari 60 kandidat tim, 14/14 eksterior dan 3/3 aktivitas canting dikenali. Model menerima 3/43 negatif secara keliru, yaitu motif B33 serta interior L17 dan L20. Ketujuh foto berstatus review tidak dihitung. Hasil awal menjadi data diagnosis untuk perbaikan.
- Kedua rekaman WebM dan MP4 menghasilkan HTTP 200. Terjemahan “Welcome!” sesuai, tetapi OPUS-MT mengubah “Bahasa Indonesia” menjadi “English”. Pemeriksaan teks juga menemukan kesalahan pada nama Lawang Sewu dan kata membatik. Transkripsi otomatis atas MP3 narasi menandai pelafalan nama lokal yang perlu diperiksa.

## 2026-12-15 · Penyesuaian visi dan Talk

- Menambah contoh pembanding motif kain dan lorong. Pada ambang 0,80 hasilnya 59/60 kandidat tim dan 11/12 contoh pengembangan lama. Interior L20 masih diterima pada skor 0,906 dan foto aktivitas batik-01 ditolak pada 0,771. Versi `local-buddy-v1` memakai ambang demo 0,93 untuk eksterior dan 0,75 untuk aktivitas canting berdasarkan contoh yang sudah dilihat.
- Menambahkan glosarium nama bahasa yang berdiri sendiri serta penyesuaian masukan OPUS-MT untuk Lawang Sewu dan membatik. Rekaman “Bahasa Indonesia” kini menghasilkan “Indonesian”. Empat uji teks memberi terjemahan yang sesuai untuk salam, lokasi Lawang Sewu, belajar membatik, dan harga tiket. MP3 dibuat ulang dengan penyesuaian fonetik. Panduan dan fixture API diperbarui.

## 2026-12-15 · Verifikasi akhir backend lokal

- Sepuluh tes `backend.test_api` lulus. Kompilasi backend dan `git diff --check` berhasil. TestClient dengan konfigurasi bawaan melaporkan empat layanan siap dalam 42,8 detik, peak RSS 2,11 GB. Talk memproses WebM EN → ID dalam 2,86 detik dan MP4 ID → EN dalam 2,45 detik. Uji ID → EN pada rekaman memakai glosarium dan uji kalimat terpisah memakai OPUS-MT.
- Dari 60 kandidat tim, 14/14 eksterior Lawang Sewu dan 3/3 aktivitas canting mendapat deskripsi dan URL yang sesuai. Model menolak 43/43 foto negatif tanpa memberi narasi. Dua belas contoh lama juga sesuai. Hasil tersimpan di `.local/clip-api-results.json`. Ini uji regresi pada foto pengembangan dengan label sementara, bukan pengukuran independen. Tujuh foto berstatus review tetap di luar hitungan.
- GET untuk kedua MP3 berhasil. Decoder membaca sinyal audio Lawang Sewu sepanjang 12,63 detik dan batik 12,55 detik. Penilaian pengucapan oleh penutur, izin publikasi, integrasi frontend, dan uji lapangan belum dilakukan. Salinan sementara CLIP di `.local/clip-demo/vision` masih ada karena kebijakan eksekusi memblokir pembersihan. Backend memakai `.local/models/vision`.
## Developer A — 2026-12-15
- 1–4. Branch developer-a/frontend dari main. Inspeksi sembilan dokumen, backend/fixtures/api.json dan lima design/*/code.html. frontend kosong. Stitch mengganti Plus Jakarta dengan Mulish, menambah Spline Sans Mono dan mempertahankan Playfair Display. Ivory #FAF9F7, hijau #16241F dan cokelat #904D00 mengganti aksen terakota. Ilustrasi 3D menggantikan foto. Hak distribusi belum jelas. Berikutnya pasang stack dan salin aset.
- 5–6. frontend/app, public, sources.json dan tailwind.config.cjs memakai token Stitch dan lima aset lokal. Ekstraksi berhasil. npm sandbox EACCES, instalasi ulang berizin berjalan. Berikutnya integrasi layar.
- 7–9. app/{page,explore,scan,culture,about,navigation,speech}, cards.json dan phrases.json di frontend. tsc awal tanpa diagnostik. About memakai rute, bookmark dihapus sesuai MVP, tinggi fleksibel dan target 44 px. MP3 belum ada, suara browser dilabeli. Berikutnya Talk dan uji alur.
- 10–12. frontend/app/api.ts, fixtures.json, scan dan talk memakai Fetch, MediaRecorder dan simulasi berlabel. Lint awal melaporkan purity timer dan peringatan location.assign. Lanjut perbaikan dan uji Chrome.
- 13. TypeScript, lint setelah perbaikan dan build pertama lulus. frontend/smoke.mjs awal gagal karena empat URL Stitch mengirim HTML login. Pengganti 3D lokal dan cek naturalWidth memulihkan pengujian 7 rute × 5 lebar, filter, unggah, unknown, detail batik dan Talk simulasi. Lanjut build akhir serta uji kegagalan.
- 13–14. Build produksi akhir, npm run lint, npm run typecheck, node contract.cjs dan npm test lulus di frontend. Chrome desktop headless menguji 320, 360, 390, 430 dan 1024 px pada tujuh halaman tanpa overflow dokumen atau target terukur di bawah 44 px. Kamera dan mikrofon virtual, penolakan izin tiruan, edit, batal, stop otomatis dan clear lulus. Fetch tiruan memeriksa jaringan gagal dan transkrip parsial. frontend/README.md memuat cara uji dan lisensi. Berikutnya perangkat Chrome Android, backend langsung, pengukuran durasi decoder, validasi isi, MP3 dan izin aset sebelum publikasi.
- Lanjutan 15 Desember 2026. frontend/app/api.ts, readiness.tsx, scan dan talk memeriksa status per model. FastAPI lokal melaporkan empat model unconfigured. Lint, TypeScript dan kontrak Fetch lulus. Uji Chrome 320 px pertama timeout saat kompilasi, pengulangan lulus untuk model kosong, jaringan terputus, coba lagi, draf utuh dan nol POST. Berikutnya uji media dengan server fixture.
- Integrasi 15 Desember 2026. frontend/fixture_server.py dan integration.mjs menjalankan FastAPI dengan inferensi fixture-only. Chrome 320 px mengirim nol POST sebelum Analyze Photo. Prediksi fixture membuka Lawang Sewu dan Talk kontekstual. Decoder mencatat EN otomatis 14,880 detik dan ID manual 1,380 detik pada perangkat virtual. Koreksi dan reload lulus. Belum ada inferensi berbobot. Lanjut build dan regresi visual.
- Regresi 15 Desember 2026. frontend/README.md memuat reproduksi uji integrasi. npm run build dan npm test lulus di Chrome desktop headless, 7 halaman × 320/360/390/430/1024 px, termasuk ukuran sentuh dan overflow. Preview lokal kembali memakai simulasi. Tahap berikutnya uji bobot aktual dan Chrome Android melalui HTTPS, validasi MP3 serta ilustrasi asli. Tidak ada perubahan pada backend, ML atau design/.
## 2026-12-17 · Integrasi Talk dan Scan

- Di localhost:3000, Talk menampilkan simulasi meski layanan transkripsi dan dua penerjemah di port 8000 siap. Vision gagal di proses lama. Pemuatan CLIP langsung dan startup baru di port 8001 berhasil dengan bobot yang sama.
- Normalisasi kata percakapan sebelum OPUS-MT mempertahankan transkrip asli. Glosarium memuat pertanyaan foto dan harga. Sebelas tes backend lulus, termasuk input lisan informal.
- Mode dev memakai backend lokal, dengan override port 8001 di mesin ini selama proses lama masih aktif. Scan menggunakan input file langsung dan memeriksa ulang model selama loading. Suara dipilih berdasarkan lokal bahasa. TypeScript dan lint lulus. Tes kontrak menemukan fixture visi frontend tertinggal tiga field, lalu fixture diselaraskan.
- Tes kontrak lulus setelah pembaruan. Galeri membuka kartu Lawang Sewu, kamera virtual menghasilkan penolakan yang tepat. Uji bersamaan dengan audio sempat mendapat 503 busy. Rekaman sintetis melalui Chrome sempat ditranskripsi sebagai “Selamat Surah”. Dengan petunjuk kosakata Indonesia, satu WAV dan empat variasi WebM terbaca “Selamat sore”, satu sampel lain terbaca “Bahasa Indonesia”. Sampel tersebut dipakai untuk penyetelan.
- Chrome sempat melaporkan frame kamera 2 × 2 piksel. Capture sekarang menunggu ukuran yang valid. Uji akhir dengan keempat model siap melewati mikrofon virtual (“Selamat sore” menjadi “Good afternoon.”), pemilih galeri (Lawang Sewu) dan kamera virtual (640 × 480, objek asing ditolak). Talk dan Scan muat pada lebar 320, 360, 390, 430 dan 1024 piksel. Lint, TypeScript, kontrak frontend dan sebelas tes API lulus.
- Pilihan en-GB dan id-ID lulus uji dengan daftar suara tiruan. Chrome headless hanya menawarkan suara AS. Pelafalan UK dan Indonesia serta perangkat fisik belum diuji.

## 2026-12-17 · Ucapan kurang jelas

- Rekaman sintetis “Selamat sore” dengan derau sempat terbaca “Selamat, selamat.” dengan avg_logprob -1,013. Talk menguatkan audio rendah, menolak hening, dan memeriksa ulang transkrip yang meragukan dengan pencarian lebih luas tanpa petunjuk kosakata. Hasil yang tetap meragukan masuk ke draf untuk diperiksa sebelum diterjemahkan atau dibacakan.
- Uji model lokal menghasilkan no_speech untuk hening dan derau saja. Audio sangat pelan dan ucapan bercampur derau masuk ke draf. Potongan satu detik sempat diterjemahkan sebagai “Greetings”. Setelah memeriksa sinyal 40 milidetik terakhir bersama no_speech_prob, potongan itu masuk ke draf. Rekaman utuh, “Welcome” dan “Bahasa Indonesia” berhasil diproses. Dua belas tes API, kontrak frontend, lint dan TypeScript lulus.
- Chrome 320 px dengan respons unclear_speech tiruan menampilkan draf tanpa memanggil speaker. Rekam ulang dan koreksi manual berhasil. Mikrofon virtual dengan WAV sintetis melewati model lokal dan menghasilkan “Selamat sore” → “Good afternoon.” dalam 3,29 detik pemrosesan backend.

## 2026-12-18 · Panduan wisata

- Beranda dan Explore memakai koleksi bersama serta foto sewu-04, sewu-02 dan batik-03 dari manifest. Lebar halaman mengikuti layar hingga 1160 px. Navigasi pindah dari bawah ke atas pada 768 px agar area baca desktop lebih luas.
- Scan menampilkan pratinjau dan aksi berdampingan di desktop. Talk mengutamakan mikrofon dan teks. Halaman detail memakai satu pemutar frasa karena tombol kedua tidak memiliki aksi. About memuat kredit foto. Lint, kontrak Fetch dan pemeriksaan spasi Git lulus.
- Build dan typecheck lulus. Tangkapan layar menunjukkan teks Home dan Explore membungkus pada desktop walau pemeriksaan overflow lulus. Ukuran tautan mengikuti isinya dan uji memeriksa satu baris per label. Kamera virtual di sandbox bertahan pada 2 × 2, di luar sandbox memberi 640 × 480 dan Capture aktif.

### Pemeriksaan desain · 18 Desember

- PASS R-02, R-15, R-16, R-28. Teks pendek menjelaskan tugas seperti Scan a photo dan Choose from gallery. Halaman About memuat batas pemindaian dan privasi.
- PASS R-03. Chrome menguji tujuh rute pada 320, 360, 390, 430, 620, 768, 1024 dan 1440 px. Seluruh 56 tampilan bebas overflow horizontal dan memenuhi target 44 px.
- PASS R-17, R-18, R-23, R-36, R-38. Tiga foto memiliki sumber dan kredit di About. Simulasi dan materi contoh berlabel.
- PASS R-24, R-26, R-32. Tab dan Enter membuka Explore dengan fokus terlihat. Filter, galeri, Capture, pemutar, pilihan frasa, Talk dan Replay merespons di Chrome.
- PASS R-25. Rasio kontras teks utama di atas gading 12,43:1, teks sekunder 5,97:1 dan tautan 6,29:1. Teks mikrofon Inggris 11,77:1 dan Indonesia 9,62:1.
- PASS R-27, R-35. Build, lint, typecheck, kontrak Fetch dan npm test lulus. Simulasi mencakup hasil tanpa kecocokan, izin ditolak, pembatalan rekaman, batas waktu otomatis, edit dan hapus percakapan.
- PASS R-33, R-34, R-37, R-39, R-40. Tema terang mengikuti panduan proyek. Komponen memiliki label, fokus dan ruang foto. Beranda memprioritaskan foto utama. CSS mendukung pengurangan gerakan.
- PASS R-01, R-04, R-07, R-08, R-09, R-10, R-12, R-13. Gradasi memberi kontras pada tulisan di atas foto. Ikon kamera dan terjemahan membedakan aksi, sedangkan bayangan menandai panel ketik yang melekat saat menggulir.
- PASS R-05, R-06, R-11, R-14, R-19, R-22. Playfair menandai cerita dan Mulish memudahkan pembacaan kontrol. Foto lebar memudahkan perbandingan di katalog. Daftar ringkas di beranda ponsel menghemat ruang. Gerak singkat menandai interaksi.
- PASS R-20, R-21, R-29, R-30, R-31. ENERGY 2 / RHYTHM 3 / MOTION 1. Hijau dan gading mengikuti panduan wisata Jawa Tengah. Aksen emas menonjolkan nama wilayah dan Scan. Ruang antarseksi memisahkan pilihan aksi dari bacaan.
- PASS C-1 hingga C-5. Pemeriksaan visual mencakup navigasi ponsel dan desktop, contoh foto, alur baca dan percakapan kosong. Uji memakai perangkat virtual dan data simulasi. Pengujian fisik serta inferensi langsung berada di luar uji desain ini.

## 2026-12-18 · Koneksi Talk

- Chrome mendapat ERR_CONNECTION_REFUSED di 8001/api/v1/status. Backend aktif di port 8000 dengan transkripsi dan dua model terjemahan siap. Menghapus override sementara di frontend/.env.development.local agar aplikasi memakai alamat bawaan di app/api.ts.
- Uji langsung di localhost:3000/talk mendapat HTTP 200 dari port 8000. Chrome menampilkan “Where is the entrance?” → “Di mana pintu masuknya?” dan “Berapa harga tiketnya?” → “How much for the tickets?”. Pengaturan awal mikrofon virtual hanya mengirim header WebM 110 byte. Dengan jalur WAV lokal yang valid, Chrome mengirim WebM 26.553 byte dan menampilkan “Selamat sore.” → “Good afternoon.” dalam 3,93 detik pemrosesan. Uji WebM langsung ke API menghasilkan “Welcome!” → “Selamat datang!”. Status vision masih failed dan memengaruhi Scan.

## 2026-12-18 · Onboarding

- Permintaan pengguna menggantikan keputusan awal untuk langsung membuka Home. Pada kunjungan pertama ke /, pengantar menjelaskan Scan dan Talk. Continue to Home menyimpan pilihan selama satu tahun melalui cookie localbuddy-welcome. Kunjungan langsung ke halaman lain tetap membuka tujuan.
- Foto katalog dan sepasang sapaan dari phrases.json memperagakan dua fitur. Foto batik masuk setelah foto bangunan, lalu sapaan muncul bergantian. Pengguna bisa masuk kapan saja. Tab dan Enter berhasil membuka Home di Chrome, fokus pindah ke judul dan reload menampilkan Home.

### Hasil uji onboarding

- PASS R-03, R-24, R-26, R-32, R-35. Chrome menguji kunjungan baru dan ulang pada lebar 320, 360, 390, 430, 620, 768, 1024 dan 1440 px. Di 320 × 640 tombol setinggi 50 px berakhir pada y=605. Tautan Talk langsung berfungsi tanpa cookie.
- PASS R-19, R-39, R-40. Chrome mencatat lima animasi saat masuk dan beralih ke Home, serta nol saat preferensi gerak dikurangi. Foto utama memiliki ruang khusus dan prioritas tinggi.
- PASS R-20, R-23, R-25, R-31. Layar pengantar memakai ENERGY 2 / RHYTHM 3 / MOTION 2. Bingkai lengkung menggemakan arsitektur Lawang Sewu. Balon sapaan memperlihatkan dua bahasa, bayangan membedakan foto batik yang bertumpuk. Tombol hijau dan teks putih memakai rasio 11,77:1.
- PASS C-1 hingga C-5. Build produksi, lint, typecheck, kontrak Fetch dan npm test lulus termasuk galeri, kamera virtual, Talk simulasi dan penolakan izin. Uji animasi memakai build produksi setelah penantian networkidle di server dev melewati 15 detik.
