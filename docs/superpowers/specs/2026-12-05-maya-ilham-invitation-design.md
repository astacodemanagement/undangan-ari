# Desain Undangan Maya & Ilham

Tanggal: 5 Desember 2026

## Tujuan

Membuat undangan digital baru untuk Maya Septiari dan Ilham Pauzi dengan tampilan dan fitur yang mengikuti undangan Shofa & Ari, tanpa mengubah situs, domain, deployment, file runtime, atau database Shofa & Ari yang sudah berjalan.

## Keputusan Utama

- `https://undangan.astacode.id` tetap menjadi undangan Shofa & Ari.
- Undangan baru menggunakan `https://maya-ilham.undangan.astacode.id`.
- Implementasi baru berada pada proyek/deployment terpisah.
- Undangan Maya & Ilham menggunakan proyek Supabase baru dan tidak memakai tabel atau kredensial Supabase Shofa & Ari.
- Aset visual lama boleh disalin sebagai placeholder ke proyek baru, tetapi file sumber lama tidak boleh dipindahkan, ditimpa, atau dihapus.
- Bagian Wedding Gift disembunyikan sampai data rekening Maya & Ilham tersedia.

## Pendekatan yang Dipilih

### Dipilih: deployment dan database terpisah

Satu salinan template dibuat untuk Maya & Ilham, dipasang pada proyek hosting baru, dan dihubungkan ke Supabase baru. Pendekatan ini dipilih karena memberikan isolasi paling kuat dan risiko paling kecil terhadap undangan yang sudah tersebar.

### Tidak dipilih: satu deployment multi-tenant

Satu aplikasi dengan pemilihan tenant berdasarkan hostname lebih efisien untuk puluhan undangan, tetapi refaktornya lebih besar dan kesalahan konfigurasi dapat menghubungkan subdomain ke tenant yang salah. Pendekatan ini dapat dibuat sebagai proyek lanjutan setelah undangan Maya & Ilham selesai dan terverifikasi.

### Tidak dipilih: database bersama dengan `tenant_id`

Database bersama lebih mudah dikelola dalam skala besar, tetapi membutuhkan kebijakan RLS multi-tenant yang lebih kompleks. Karena persyaratan utama adalah tidak mengganggu database lama, Supabase terpisah lebih aman untuk versi pertama.

## Data Undangan

### Mempelai wanita

- Nama: Maya Septiari
- Keterangan: Putri pertama dari Bapak Agus Abdul Salam (Alm) dan Ibu Ai Suryati

### Mempelai pria

- Nama: Ilham Pauzi
- Keterangan: Putra keempat dari Bapak Hasim Daud dan Ibu Ratini (Almh)

### Akad nikah

- Hari/tanggal: Sabtu, 26 Desember 2026
- Waktu: 08.00 WIB
- Tempat: Mesjid Nurul Ihsan

### Resepsi

- Hari/tanggal: Sabtu, 26 Desember 2026
- Waktu: 10.00–13.00 WIB
- Tempat: Lapang Parkiran TK-IT Fatimah

Tulisan waktu pada foto sumber yang kurang jelas dinormalisasi menjadi WIB. Tautan Maps menggunakan pencarian berdasarkan nama tempat sampai alamat atau koordinat resmi diberikan.

## Tampilan dan Fitur

- Struktur, tipografi, warna, animasi, amplop pembuka, musik, navigasi, RSVP, komentar, dan reaksi love mengikuti undangan Shofa & Ari.
- Nama, data orang tua, jadwal, lokasi, metadata sosial, kalender, serta teks kartu ucapan diganti untuk Maya & Ilham.
- Foto lama disalin ke proyek baru sebagai placeholder sementara dan dapat diganti tanpa mengubah struktur halaman.
- Bagian Wedding Gift dan tombol navigasinya tidak dirender.
- Parameter tamu tetap mendukung format `?to=Nama+Tamu&guest=2`.

## Database Baru

Supabase baru menyimpan data Maya & Ilham saja:

- komentar dan doa;
- RSVP serta jumlah tamu;
- reaksi love.

Skema baru boleh mempertahankan kontrak data yang sudah dipakai frontend agar perubahan template minimal. Kebijakan akses baru tidak boleh memberi pengunjung umum hak menghapus data. Penghapusan melalui panel admin harus dilindungi autentikasi atau jalur server yang memiliki otorisasi.

Kredensial Supabase lama tidak boleh disalin ke deployment baru. Kredensial publishable Supabase baru ditempatkan hanya pada konfigurasi proyek Maya & Ilham.

## Domain dan Deployment

- Proyek hosting lama tidak diubah.
- Proyek hosting baru menerima domain `maya-ilham.undangan.astacode.id`.
- DNS baru ditambahkan khusus untuk hostname tersebut; record `undangan.astacode.id` tidak diubah.
- Deployment pertama diverifikasi melalui URL preview sebelum domain produksi baru diaktifkan.

## Struktur Isolasi

Implementasi dibuat dalam checkout atau worktree terpisah. Hanya file proyek baru dan dokumentasi terkait yang boleh masuk ke commit. Perubahan lokal yang sudah ada di workspace utama tidak boleh ikut di-stage, di-commit, atau dihapus.

## Penanganan Kesalahan

- Jika konfigurasi Supabase baru belum tersedia, halaman tetap dapat dibuka tetapi RSVP, komentar, dan love menampilkan status belum aktif tanpa mencoba database lama.
- Jika musik atau gambar gagal dimuat, konten inti tetap terbaca.
- Jika pencarian Maps belum tepat, tautan tidak dianggap final sampai lokasi dikonfirmasi.
- Kegagalan deployment baru tidak boleh memicu perubahan atau rollback pada deployment lama.

## Verifikasi

- Pastikan `undangan.astacode.id` tetap menampilkan Shofa & Ari sebelum dan sesudah pekerjaan.
- Pastikan hostname baru menampilkan Maya & Ilham.
- Pastikan query `to` dan `guest` tampil benar.
- Uji RSVP, komentar, dan love hanya terhadap Supabase baru.
- Pastikan data baru tidak muncul di admin Shofa & Ari dan data lama tidak muncul di admin Maya & Ilham.
- Pastikan bagian Wedding Gift dan navigasinya tidak terlihat.
- Uji tampilan seluler, pembukaan amplop, musik, navigasi, kalender, Maps, dan kartu ucapan.
- Tinjau diff dan daftar file commit untuk memastikan tidak ada file runtime lama yang berubah.

## Di Luar Cakupan Versi Ini

- Sistem multi-tenant otomatis untuk banyak pasangan.
- Migrasi database Shofa & Ari.
- Perubahan desain undangan Shofa & Ari.
- Rekening atau QRIS Maya & Ilham.
- Penggantian foto placeholder sebelum aset baru diberikan.
