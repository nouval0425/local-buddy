# Menjalankan backend Local-Buddy

Jalankan perintah dari root repositori. Gunakan Python 3.11 dan lewati pembuatan virtual environment jika `.venv` sudah tersedia. `/health` memeriksa proses. `/api/v1/status` melaporkan `unconfigured`, `loading`, `ready`, atau `failed` untuk setiap model. Fixture di [fixtures/api.json](fixtures/api.json) dapat dipakai Developer A sebelum seluruh model siap.

```powershell
py -3.11 -m venv .venv
$python = '.\.venv\Scripts\python.exe'
& $python -m pip install -r backend/requirements-test.txt
& $python -m unittest backend.test_api ml.test_pipeline -v
& $python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --workers 1 --no-access-log --no-proxy-headers
```

## Inferensi lokal

Untuk uji model CPU di Windows, pasang varian PyTorch CPU dulu, kemudian dependensi lainnya. Unduh model sekali sebelum menjalankan Uvicorn. Backend membaca bobot dari disk selama startup. Foto, suara dan teks pengguna diproses lokal.

```powershell
& $python -m pip install 'torch==2.15.0+cpu' --index-url https://download.pytorch.org/whl/cpu
& $python -m pip install -c backend/constraints-win-cpu.txt -r backend/requirements-models.txt -r backend/requirements-test.txt
& $python -m backend.fetch_models all
```

Lokasi model default adalah `.local/models/`. Jika ketiga model Talk sudah terpasang, jalankan `& $python -m backend.fetch_models vision` untuk menambahkan CLIP (sekitar 605 MB). Perintah `all` melewati visi jika sudah ada `vision/vision.keras`. Untuk menguji MobileNetV2 secara terpisah, arahkan `LOCAL_BUDDY_MODEL_ROOT` ke direktori lain berisi `vision/vision.keras`, `vision/model.json` dan model Talk. Tunggu sampai layanan yang dibutuhkan berstatus `ready`.

- [CLIP ViT-B/32](https://huggingface.co/openai/clip-vit-base-patch32/tree/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268)
- [Whisper Base Multilingual, MIT](https://huggingface.co/Systran/faster-whisper-base/tree/ebe41f70d5b6dfa9166e2c581c45c9c0cfc57b66)
- [OPUS-MT EN → ID, Apache 2.0](https://huggingface.co/Helsinki-NLP/opus-mt-en-id/tree/6e4c52d61a6b16fe3509b0267cbfec65011b860b)
- [OPUS-MT ID → EN, Apache 2.0](https://huggingface.co/Helsinki-NLP/opus-mt-id-en/tree/9a7f1b0d0dfe0a92ba691030b01d6f23f966e7ec)

## Kontrak integrasi

Untuk demo dengan data terbatas, CLIP membandingkan foto dengan deskripsi eksterior Lawang Sewu, aktivitas memakai canting pada kain, dan contoh di luar cakupan. Versi `local-buddy-v1` menjumlahkan skor per kelas dengan ambang 0,93 untuk Lawang Sewu dan 0,75 untuk aktivitas canting. Skor bergantung pada pilihan deskripsi dan belum terkalibrasi untuk foto lapangan. Foto tim dipakai untuk pengujian, pemilihan deskripsi pembanding dan penyesuaian ambang. Bobot CLIP tetap.

`POST /api/v1/vision/predict` menerima unggahan `image`. Selain field kontrak utama, prediksi yang diterima memuat `description` dalam bahasa Inggris, `content_status` bernilai `Sample content` dan `audio_url` relatif terhadap origin backend. Ketiganya bernilai `null` jika foto ditolak. Ambil MP3 dengan GET pada URL yang dikembalikan.

| ID | MP3 narasi | Rujukan deskripsi |
| --- | --- | --- |
| `lawang-sewu` | `/api/v1/narration/lawang-sewu.mp3` | [Dinas Pariwisata Jawa Tengah](https://visitjawatengah.jatengprov.go.id/en/article/lawang-sewu-and-its-history/) |
| `batik-making` | `/api/v1/narration/batik-making.mp3` | [UNESCO](https://ich.unesco.org/en/RL/indonesian-batik-00170) dan [Indonesia Travel](https://www.indonesia.travel/id/en/travel-ideas/culture/discover-6-types-of-traditional-indonesian-fabrics-with-rich-cultural-heritage) |

Narasi contoh memakai Microsoft Zira Desktop dengan penyesuaian fonetik nama lokal. Periksa pengucapan, isi, dan izin distribusi sebelum publikasi. Talk memakai Whisper CPU INT8 dan OPUS-MT. Nama bahasa yang berdiri sendiri mengikuti glosarium. Untuk masukan Indonesia, backend memperjelas kata membatik dan menandai nama Lawang Sewu sebelum menerjemahkan. Transkrip asli tetap utuh.

Lihat [kontrak utama](../BACKEND_STRUCTURE.md) untuk jalur dan field. Backend mengembalikan `{"error":{"code":"…","message":"…"}}` saat permintaan gagal. Untuk `/talk/process`, kegagalan terjemahan setelah transkripsi juga mengembalikan `transcript`, `source_language`, `target_language`, dan `transcription_ms` di objek `error` agar klien bisa mencoba lagi lewat `/talk/translate`.

| Kondisi | Respons |
| --- | --- |
| Foto valid di luar cakupan | HTTP 200, `accepted: false`, `culture_id: null`, alasan `unknown` atau `below_threshold` |
| Media rusak, ucapan kosong, audio terlalu panjang | HTTP 422 dengan `invalid_media`, `no_speech`, atau `audio_too_long` |
| Ucapan masih meragukan setelah pemeriksaan kedua | HTTP 422 dengan `unclear_speech`, `transcript` dan `source_language`. Pengguna bisa mengoreksi teks lalu mengirim ke `/talk/translate` atau merekam ulang. |
| Teks atau bahasa tidak dapat diproses | HTTP 422 dengan `invalid_text`, `unsupported_language`, atau `invalid_request` |
| Melebihi jatah unggahan | HTTP 413, `upload_too_large` |
| Unggahan melampaui waktu tunggu | HTTP 408, `upload_timeout` |
| Permintaan lain sedang diproses | HTTP 503, `busy`, dengan `Retry-After: 1` |
| Model belum siap atau gagal | HTTP 503, `model_unavailable` atau `model_failure` |
| Inferensi melampaui waktu tunggu | HTTP 504, `processing_timeout` |

Untuk sementara, foto JPEG/PNG/WebP statis dibatasi 8 MiB dan 25 juta piksel. Audio mono atau stereo dibatasi 3 MiB dan 15 detik setelah decoding. Gunakan WebM/Opus untuk uji Chrome pertama. Parser juga mendukung Ogg/Opus, Ogg/Vorbis, MP4/AAC, dan WAV/PCM. Teks dibatasi 1.000 karakter serta kapasitas token model. Batas unggah 15 detik dan batas pemrosesan 10 detik berlaku pada satu worker. Cocokkan batas akhir dengan rekaman perangkat target. Simpan skor `confidence` untuk debugging internal.

## Pelatihan dan evaluasi pengenalan

Lengkapi [manifest berlisensi](../ml/manifest.csv) dengan ID, kelas, sumber, kreator, lisensi, atribusi, grup kemiripan, split, dan jalur relatif foto. Tinjau tiap gambar berdasarkan kriteria [PRD](../PRD.md). Masukkan foto beruntun dan variasi dari asli yang sama dalam satu grup. Gunakan salinan baru manifest untuk menambah data, lalu pertahankan grup test setelah dibekukan.

```powershell
& $python -m ml.dataset dataset.csv .local/dataset-splits.csv
& $python -m ml.train .local/dataset-splits.csv .local/originals .local/candidate/vision
& $python -m ml.evaluate .local/candidate/vision .local/dataset-splits.csv .local/originals
```

[Manifest seed](../ml/manifest.csv) dan [manifest tantangan](../ml/challenge.csv) memuat sumber untuk uji kecil. Unduh media dengan `python -m ml.fetch_commons <manifest> <direktori>`. Untuk uji pipeline, `--preview` mengunduh versi JPEG 960 piksel bagi file yang belum tersedia. Gunakan `ml.train ... --smoke --epochs 1` dengan direktori artefak baru untuk menguji pipeline sebelum mencapai 350 foto. Untuk uji terpisah, teruskan `--challenge-manifest` dan `--challenge-root` ke `ml.evaluate`. Simpan hasil uji held-out, tantangan, dan lapangan beserta hitungannya. Lakukan audit lisensi sebelum distribusi dataset atau bobot model.

## Pengukuran CPU dan uji perangkat

```powershell
& $python -m ml.fetch_commons backend/fixtures/speech.csv .local/speech
& $python -m backend.benchmark backend/fixtures/speech.csv .local/speech
```

Tambahkan `--photo <jalur>` untuk tiap foto uji visi. Laporan mencatat waktu model siap, permintaan pertama dan pengulangan per sampel, peak RSS gabungan proses, hasil API, dan WER per bahasa. Pengulangan waktu tidak menambah denominator WER. Untuk penilaian terjemahan, kumpulkan contoh terpisah per arah dan hitung terjemahan memadai jika makna serta kesopanan dipertahankan dan istilah budaya yang muncul diterjemahkan dengan tepat. Catat jumlah dinilai dan jumlah memadai per arah.

Untuk HTTPS loopback, buat sertifikat uji dengan SAN `localhost` dan `127.0.0.1`. Tambahkan `--ssl-keyfile` dan `--ssl-certfile` ke perintah Uvicorn dan konfigurasikan klien agar mempercayai sertifikat uji itu. Untuk uji ponsel, siapkan rute HTTPS yang dipercaya Chrome Android dan set `LOCAL_BUDDY_ORIGINS` ke origin frontend yang diuji. Gunakan origin persis, termasuk skema dan port bila ada. Matikan perekaman isi permintaan pada proxy. Verifikasi satu kiriman rekaman, kedua arah dan suara browser, penolakan foto, pemulihan jaringan serta warm-up di jaringan demo. Catat perangkat dan hasil nyata di [update.md](../update.md).
