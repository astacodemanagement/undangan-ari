# Undangan Maya & Ilham

Situs ini adalah deployment terpisah untuk `maya-ilham.undangan.astacode.id`. Folder ini tidak menggunakan konfigurasi Supabase atau deployment milik Shofa & Ari.

## Menyiapkan Supabase baru

1. Buat proyek Supabase baru khusus Maya & Ilham.
2. Jalankan seluruh isi `schema.sql` melalui SQL Editor proyek baru.
3. Salin Project URL dan publishable/anon key proyek baru.
4. Isi hanya dua nilai kosong di `supabase-config.js`:

```js
window.SUPABASE_CONFIG = Object.freeze({
  url: 'https://PROJECT-BARU.supabase.co',
  anonKey: 'PUBLISHABLE_KEY_PROYEK_BARU'
});
```

Tanpa kedua nilai tersebut, undangan tetap dapat dibuka. RSVP, komentar, dan love tersimpan lokal pada perangkat pengunjung sampai database baru diaktifkan. Konfigurasi tidak pernah kembali ke database Shofa & Ari.

## Membuat deployment Vercel baru

1. Import repository ini sebagai proyek Vercel baru.
2. Atur Root Directory menjadi `sites/maya-ilham`.
3. Lakukan preview deployment dan uji halaman utama serta `admin.html`.
4. Setelah preview lolos, tambahkan domain `maya-ilham.undangan.astacode.id` ke proyek baru.
5. Tambahkan hanya record DNS yang diminta Vercel untuk hostname baru tersebut.

Jangan mengubah record `undangan.astacode.id`, proyek Vercel Shofa & Ari, atau konfigurasi Supabase lamanya.

## Data sementara

- Foto masih memakai salinan aset lama sebagai placeholder.
- Wedding Gift disembunyikan.
- Maps masih berupa pencarian nama lokasi sampai alamat/koordinat resmi diberikan.
- Panel admin bersifat read-only dan memakai PIN sementara `mayailham2612` untuk kenyamanan antarmuka; PIN di browser bukan autentikasi server.
