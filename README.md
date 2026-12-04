# SISFOR Lab Booking System

Sistem peminjaman lab menggunakan Next.js, PostgreSQL, shadcn/ui, Aceternity UI, dan Auth.js.

## Fitur

✓ **Melihat Jadwal Peminjaman** - Lihat ketersediaan waktu untuk peminjaman lab
✓ **Form Peminjaman** - Isi form untuk mengajukan peminjaman lab
✓ **Admin Dashboard** - Panel CMS untuk melihat dan mengelola semua peminjaman
✓ **Approve/Reject Bookings** - Admin bisa menyetujui atau menolak peminjaman
✓ **Neo-brutalism responsif** - Tampilan berani dengan palet lima warna Lab SISFOR
✓ **Smooth Animations** - Animasi halus menggunakan GSAP dan anime.js

## Tech Stack

- **Frontend**: Next.js 16, React, TypeScript
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL
- **UI Components**: shadcn/ui, Tailwind CSS
- **Animations**: GSAP, Swiper, Anime.js, AOS, dan Lottie
- **ORM**: Prisma
- **Autentikasi admin**: Auth.js Credentials dengan sesi JWT maksimal 8 jam sejak login

## Prerequisites

- Node.js 20.19+, 22.13+, atau 24+
- PostgreSQL 13+
- npm atau yarn

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup PostgreSQL

Pastikan PostgreSQL sudah terinstall dan berjalan. Buat database baru:

```sql
CREATE DATABASE sisfor_lab;
```

### 3. Configure Environment

Edit `.env.local`:

```
DATABASE_URL="postgresql://username:password@localhost:5432/sisfor_lab"
NEXTAUTH_URL="http://localhost:3000"
AUTH_SECRET="<secret acak unik>"
ADMIN_ID="<id admin>"
ADMIN_KEY_HASH="<hash kata sandi admin>"
ADMIN_TOTP_SECRET="<kunci authenticator admin awal>"
```

### 4. Initialize Database

Ekspor `DATABASE_URL` untuk role pengelola skema di terminal sebelum menjalankan Prisma CLI.

```bash
npx prisma migrate deploy
npx prisma generate
```

### Login dua langkah dan akun admin

Sebelum menjalankan versi ini, buat kunci authenticator admin awal di terminal lokal dengan `node -e "console.log(new (require('otpauth').Secret)({size:20}).base32)"`. Masukkan kunci tersebut ke aplikasi authenticator sebagai kunci penyiapan berbasis waktu (TOTP), dan simpan sebagai `ADMIN_TOTP_SECRET` pada environment server. Perlakukan kunci ini seperti kata sandi; jangan masukkan ke Git atau bagikan di chat. Gunakan `AUTH_SECRET` acak minimal 32 byte dan berbeda di setiap environment.

Buat hash untuk password admin awal (15–256 karakter) dengan menempatkan password sementara di variabel proses `ADMIN_KEY`, lalu jalankan `node scripts/hash-admin-key.mjs`. Simpan hanya hash yang dihasilkan sebagai `ADMIN_KEY_HASH` di environment server, hapus `ADMIN_KEY` dari environment dan penyimpanan konfigurasi, dan jangan membagikan hash atau password. Script memeriksa kebocoran melalui Pwned Passwords sebelum membuat hash. Untuk PowerShell, masukkan password tanpa menampilkannya dengan `$credential = Get-Credential` dan set `$env:ADMIN_KEY = $credential.GetNetworkCredential().Password`; setelah menjalankan script hapus dengan `Remove-Item Env:ADMIN_KEY` dan `Remove-Variable credential`.

Pembuatan dan reset akun memeriksa password ke layanan Pwned Passwords melalui lima karakter pertama hash SHA-1 dengan padding; password lengkap tidak dikirim. Operasi tersebut gagal jika layanan tidak dapat diakses. Password lama tidak diperiksa secara otomatis; reset akun untuk memeriksanya.

Jalankan migrasi dengan role pengelola skema, lalu jalankan kembali `prisma/runtime-grants.sql` sebagai pengelola skema agar role aplikasi dapat mengakses tabel akun baru. Atur `ADMIN_TOTP_SECRET` di setiap environment sebelum merilis versi ini. Setelah rilis, semua sesi lama harus masuk ulang dengan kode authenticator. Jika konfigurasi atau migrasi belum lengkap, login tidak akan berfungsi.

Sesi admin berakhir setelah 30 menit tanpa aktivitas pada halaman atau API admin, atau setelah maksimal 8 jam sejak login. Saat memperbarui versi yang menambahkan timeout ini, jalankan migrasi dan `prisma/runtime-grants.sql` sebelum menjalankan aplikasi baru; role runtime memerlukan hak UPDATE pada `AdminSession`. Perubahan nama cookie sesi di production mengharuskan admin masuk kembali.

Di halaman admin, bagian **Akun admin** membuat akun terpisah dengan kata sandi dan kunci authenticator sendiri. Berikan kata sandi dan kunci penyiapan kepada pemilik akun melalui saluran aman yang berbeda. Kunci hanya ditampilkan sekali. Admin lain dapat memulihkan akun dengan mengganti kata sandi dan kunci authenticator; tindakan ini mengakhiri sesi akun tersebut. Hapus akun ketika akses tidak lagi diperlukan. Akun awal dari `ADMIN_ID` tidak dikelola melalui halaman ini: pulihkan aksesnya dengan membuat `ADMIN_KEY_HASH` baru dan/atau mengganti `ADMIN_TOTP_SECRET` di environment server dan melakukan deploy ulang.

`AUTH_SECRET` juga digunakan untuk mengenkripsi kunci authenticator akun baru. Menggantinya tanpa prosedur migrasi kunci akan membuat kunci lama tidak dapat dibaca; setelah penggantian, akun baru harus dipulihkan oleh admin awal. Simpan cadangan `AUTH_SECRET` dan kunci admin awal dengan aman.

### 5. Start Development Server

```bash
npm run dev
```

Server akan berjalan di `http://localhost:3000`

## Project Structure

```
src/
├── app/
│   ├── page.tsx           # Landing page
│   ├── schedule/page.tsx  # Schedule view
│   ├── booking/page.tsx   # Booking form
│   ├── admin/page.tsx     # Admin dashboard
│   ├── api/
│   │   └── bookings/
│   │       ├── route.ts   # GET/POST bookings
│   │       └── [id]/route.ts  # GET/PATCH/DELETE booking
│   └── layout.tsx
├── globals.css            # Global styles
└── components/            # Reusable components (optional)

prisma/
└── schema.prisma          # Database schema
```

## Database Schema

### Booking Table
- `id` - Unique identifier (cuid)
- `fullName` - Nama lengkap peminjam
- `borrowerType` - `mahasiswa` atau `dosen`
- `studentId` - NIM, NIDN, atau NIP yang disimpan dengan nama kolom lama
- `date` - Booking date
- `timeSlots` - Daftar jam mulai sesi. `timeSlot` tetap berisi jam pertama untuk kompatibilitas.
- `purpose` - Purpose of lab usage
- `status` - pending | approved | rejected
- `createdAt` - Created timestamp
- `updatedAt` - Updated timestamp

### User Table
- `id` - Unique identifier
- `email` - User email
- `password` - Hashed password
- `role` - admin | staff
- `createdAt` - Created timestamp
- `updatedAt` - Updated timestamp

## API Endpoints

### GET /api/bookings
Daftar pengajuan khusus admin. Tambahkan `?date=YYYY-MM-DD` untuk jadwal publik yang mengembalikan `timeSlot` dan `fullName` per sesi terisi.

**Response:**
```json
[
  {
    "id": "...",
    "fullName": "John Doe",
    "studentId": "s-12345678",
    "borrowerType": "mahasiswa",
    "date": "2026-05-10",
    "timeSlot": "09:30",
    "timeSlots": ["09:30", "11:30", "12:30"],
    "purpose": "Research",
    "status": "pending",
    "createdAt": "...",
    "updatedAt": "..."
  }
]
```

### POST /api/bookings
Ajukan satu atau beberapa sesi pada satu tanggal. Kirim `timeSlots` sebagai array JSON atau ulangi field `timeSlots` dalam `multipart/form-data` untuk menyertakan lampiran. Field `timeSlot` dan `studentId` dari klien lama tetap diterima.

**Request:**
```json
{
  "fullName": "John Doe",
  "borrowerType": "mahasiswa",
  "borrowerId": "s-12345678",
  "prodi": "sistem-informasi",
  "date": "2026-05-10",
  "timeSlots": ["09:30", "11:30", "12:30"],
  "purpose": "Praktikum basis data"
}
```

### GET /api/bookings/[id]
Ringkasan publik berdasarkan ID berisi ID, tanggal, daftar sesi, dan satu status pengajuan.

### PATCH /api/bookings/[id]
Perbarui pengajuan dengan sesi admin.

**Request:**
```json
{
  "status": "approved"
}
```

### DELETE /api/bookings/[id]
Hapus pengajuan dengan sesi admin.

## Penggunaan

Mahasiswa dan dosen memilih **Lihat jadwal**, membuka sesi yang tersedia, lalu dapat menambahkan sesi lain pada tanggal yang sama. Surat Korin opsional untuk semua peminjam dan menerima PDF, DOC, atau DOCX. KTM opsional untuk mahasiswa. Simpan satu ID dari bukti pengajuan untuk membuka **Cek status**.

Admin masuk melalui `/admin/login` dengan ID dan kata sandi yang dikonfigurasi di server. Buka **Detail** pada antrean untuk mengunduh lampiran, menyetujui, menolak, mengoreksi keputusan, atau menghapus pengajuan. Pengajuan yang ditolak hanya dapat disetujui kembali jika sesinya masih tersedia. Galeri menerima unggahan foto dan URL gambar.

## Desain dan konfigurasi

Palet Pine Teal, Dark Cyan, Emerald, Light Bronze, dan Medium Violet Red, tipografi, serta status interaktif diatur di `src/globals.css`. Ikon Potlab dan ilustrasi komputer Lottie disajikan dari folder `public`.

### Change PostgreSQL Credentials

Update `.env.local`:
```
DATABASE_URL="postgresql://username:password@localhost:5432/database_name"
```

### Modify Time Slots

Ubah daftar sesi di `src/lib/lab-time-slots.ts`. Semua tanggal jadwal menggunakan WIB.

## Deployment

### Deploy to Vercel

1. Siapkan database Preview terpisah dengan data uji. Atur `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_ID`, `ADMIN_KEY_HASH`, `ADMIN_TOTP_SECRET`, `RATE_LIMIT_SECRET`, dan kedua kunci Turnstile untuk masing-masing environment. Simpan kredensial server sebagai Secret. Aktifkan akses ke [System Environment Variables](https://vercel.com/docs/environment-variables/system-environment-variables#enable-system-environment-variables) agar rate limit mengenali IP dari Vercel. `NEXTAUTH_URL` yang diatur manual harus memakai alamat HTTPS deployment. Gateway OpenWA opsional dan memakai HTTPS di produksi.
2. Pada database lama yang dibuat dengan `prisma db push`, cocokkan tabel, kolom, dan indeks dengan migrasi `0001_initial`, `0002_add_prodi`, dan `0003_booking_details` pada salinan database. Jalankan `npx prisma migrate status`. Untuk setiap migrasi lama yang strukturnya terverifikasi sudah ada dan belum tercatat, jalankan `npx prisma migrate resolve --applied NAMA_MIGRASI`.
3. Set `DATABASE_URL` di proses migrasi ke koneksi langsung milik role pengelola skema dengan `sslmode=require&sslaccept=strict`. Jalankan `npx prisma migrate deploy`. Buat role PostgreSQL `sisfor_runtime` melalui SQL dengan hak login dan kata sandi unik. Jalankan `prisma/runtime-grants.sql` sebagai pengelola skema. Isi `DATABASE_URL` aplikasi dengan koneksi role `sisfor_runtime`. Gunakan koneksi pooler jika tersedia.
4. Deploy Preview, lalu uji HTTPS, login, pengajuan dan cek status, lampiran, serta unggahan galeri. Terapkan urutan migrasi lalu deploy yang sama untuk produksi. Admin dengan cookie sesi lama perlu login ulang setelah rilis.

`npm run build` menghasilkan Prisma Client dan membangun Next.js. Migrasi dijalankan melalui langkah deployment di atas.

### Deploy to Other Platforms

1. Terapkan migrasi dan izin database melalui langkah yang sama, lalu build:
```bash
npm run build
```

2. Jalankan `npm start` dengan `NEXTAUTH_URL` HTTPS dan konfigurasi database runtime. Deployment tanpa IP tepercaya dari Vercel memakai satu bucket pembatasan per kelompok rute.

**Note**: Pastikan PostgreSQL tersedia di production

## Troubleshooting

### Port Already in Use

```bash
# Find process on port 3000
lsof -i :3000

# Kill process
kill -9 <PID>
```

### Database Connection Error

1. Check PostgreSQL is running:
```bash
psql -U postgres -c "select 1"
```

2. Verify `DATABASE_URL` in `.env.local`

3. Cocokkan kredensial pada `DATABASE_URL` dengan akun database.

### Prisma Migration Error

```bash
# Reset database
npx prisma migrate reset

# Or create new migration
npx prisma migrate dev --name fix_migration_name
```

## Performance Tips

- Use Prisma caching untuk database queries
- Implement pagination untuk large datasets
- Optimize images dan assets
- Enable Next.js Image Optimization

## Security Considerations

Header keamanan aplikasi menolak penyematan halaman dalam iframe, membatasi objek aktif dan target formulir, serta mengaktifkan HSTS untuk host produksi. Pastikan seluruh host produksi menggunakan HTTPS sebelum deployment; HSTS tidak memaksa HTTPS pada kunjungan pertama dan tidak mencakup subdomain. Konfigurasikan pengalihan HTTP ke HTTPS dan sertifikat TLS yang valid di penyedia hosting, serta gunakan koneksi terenkripsi untuk database dan gateway eksternal.

CSP skrip menggunakan nonce baru untuk setiap permintaan dan `strict-dynamic`; skrip inline tanpa nonce dan atribut event inline diblokir. Halaman dirender dinamis agar nonce sesuai dan tidak boleh disimpan sebagai HTML bersama oleh CDN. Turnstile dimuat sebagai skrip tepercaya. Mode pengembangan mengizinkan `unsafe-eval` untuk Next.js; produksi tidak. CSP mengurangi dampak XSS tetapi tetap memerlukan validasi input dan penanganan output yang aman.

Rate limit aplikasi dan Turnstile membantu membatasi penyalahgunaan, tetapi tidak menggantikan perlindungan DDoS dan bot di jaringan. Aktifkan perlindungan DDoS/WAF penyedia hosting, batasi trafik otomatis terutama pada login dan API, dan pantau lonjakan serta penolakan. Pastikan informasi IP yang dipakai rate limit berasal dari proxy tepercaya; di luar Vercel aplikasi memakai satu bucket bersama per kelompok rute.

Gunakan hanya domain resmi untuk login admin, lindungi akses DNS dan akun hosting dengan MFA, dan verifikasi alamat situs sebelum memasukkan kata sandi atau kode autentikator. Kode TOTP tetap dapat dicuri melalui phishing; untuk ketahanan yang lebih kuat diperlukan autentikasi tahan phishing seperti passkey. Setelah deployment, periksa header keamanan dan uji login, Turnstile, pengajuan, logout, serta timeout sesi pada Preview sebelum produksi.

Untuk mengurangi pemesanan otomatis, buat widget [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/get-started/), batasi hostname di dashboard, lalu atur `NEXT_PUBLIC_TURNSTILE_SITE_KEY` dan `TURNSTILE_SECRET_KEY` di environment deployment. Deploy ulang setelah mengubah keduanya karena site key disertakan saat build. Di produksi, pengajuan memerlukan kedua kunci. Pengembangan lokal dapat memakai kedua kunci kosong. API memverifikasi hostname dan action Turnstile dan mengembalikan `429` dengan `Retry-After` ketika batas permintaan tercapai.

⚠️ **Important**: 
- Change default password di production
- Use HTTPS untuk production
- Atur `AUTH_SECRET`, `ADMIN_ID`, dan `ADMIN_KEY_HASH` pada environment server. Setelah migrasi dari sesi lama, admin perlu masuk kembali.
- Validate semua user inputs di backend
- Use environment variables untuk sensitive data

## Contributing

1. Create feature branch: `git checkout -b feature/nama-fitur`
2. Commit changes: `git commit -m "Add fitur"`
3. Push to branch: `git push origin feature/nama-fitur`
4. Open Pull Request

## License

MIT

## Support

Untuk pertanyaan atau issues, hubungi tim development.

---

**Made with 💚 by SISFOR Team**

## Penanganan insiden dan pemantauan

Log `operation_error` berisi nama operasi, jenis error terbatas, kode Prisma bila tersedia, dan hash ID resource. Log tidak berisi pesan exception, kredensial, isi permintaan, atau data pribadi. Audit aktivitas berbeda dari log kegagalan. Circuit breaker OpenWA menghentikan panggilan selama 30 detik setelah tiga kegagalan, lalu mencoba satu panggilan pemulihan. Status circuit bersifat per instance, bukan lintas server. Pengiriman WhatsApp tidak dicoba ulang secara otomatis karena hasil timeout bisa saja sudah terkirim; booking tetap disimpan.

Jika `AXIOM_INGEST_TOKEN` diatur, aplikasi mengirim metrik status API dan hasil pengiriman OpenWA ke dataset Axiom `lab-sisfor-production`, tanpa isi permintaan, alamat IP, atau identitas pengguna. Pengiriman berlangsung setelah respons dan bersifat best-effort; kegagalan pengiriman tidak menghentikan aplikasi dan dapat membuat metrik tidak lengkap. Atur monitor Axiom untuk tingkat respons API 5xx sebesar 5% dalam jendela 5 menit, serta monitor terpisah untuk kegagalan OpenWA, karena booking dapat berhasil meskipun notifikasi gagal. Sesuaikan ambang dengan trafik aktual dan uji notifikasi. Token harus memiliki izin ingest ke dataset tersebut saja dan disimpan sebagai secret di Vercel; perubahan environment memerlukan deployment baru.

Saat insiden: catat waktu dan dampak; periksa tingkat 5xx dan kelompok operasi di log; pastikan status database dan penyedia eksternal; gunakan hash resource hanya untuk korelasi dan jangan mencatat data pribadi; pulihkan layanan dan verifikasi alur booking serta notifikasi. Setelah pulih, buat postmortem tanpa menyalahkan individu: waktu dan durasi, dampak, kronologi, penyebab utama dan faktor penyumbang, tindakan pemulihan, serta tindak lanjut dengan penanggung jawab dan tenggat. Gunakan template `docs/postmortem-template.md`, simpan laporan di lokasi internal yang disepakati, dan tinjau tindak lanjut sampai selesai.
