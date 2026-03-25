# U-Commerce Frontend Workflow

## 1. Tujuan Workflow

Dokumen ini menjelaskan alur kerja frontend U-Commerce berbasis Next.js App Router yang terhubung ke backend Go di `http://localhost:8080`.

Fokus workflow:
- menjaga alur develop tetap rapi
- memudahkan integrasi frontend dan backend
- memudahkan debugging auth, katalog, dan tambah produk

## 2. Stack yang Dipakai

- Next.js App Router
- TypeScript
- Tailwind CSS v4
- Framer Motion
- REST API Go di `http://localhost:8080`

## 3. Struktur Frontend

- `app/page.tsx`
  Halaman utama SPA U-Commerce. Berisi header HUD, hero, katalog, modal auth, modal tambah produk, dan toast.

- `app/layout.tsx`
  Layout global dan metadata aplikasi.

- `app/globals.css`
  Global styling dark futuristic, font stack, scrollbar, dan base theme.

- `components/catalog/product-card.tsx`
  Komponen kartu produk dengan animasi, glassmorphism, dan tampilan bento grid.

- `components/catalog/product-skeleton.tsx`
  Skeleton loading untuk katalog saat fetch berlangsung.

- `components/ui/modal.tsx`
  Modal reusable untuk login/register dan tambah produk.

- `components/ui/toast-stack.tsx`
  Toast notification estetik untuk success, error, dan info.

- `hooks/use-auth.ts`
  Hook auth untuk membaca dan menyimpan token JWT serta data user dari `localStorage`.

- `lib/api.ts`
  Semua helper fetch ke backend Go.

- `lib/format.ts`
  Utility umum seperti formatter Rupiah dan helper class.

- `types/index.ts`
  Semua interface TypeScript untuk request, response, auth state, toast, dan katalog.

## 4. Workflow Menjalankan Project

### Backend

Pastikan backend Go aktif lebih dulu:

```powershell
cd "D:\collage\Fullstack Learn\Backend"
go run .
```

Backend harus tersedia di:

```txt
http://localhost:8080
```

### Frontend

Jalankan frontend Next.js:

```powershell
cd "D:\collage\Fullstack Learn\FrontEnd\ucommerce"
npm run dev
```

Buka:

```txt
http://localhost:3000
```

## 5. Workflow Aplikasi Saat Dipakai User

### A. Load awal halaman

1. User membuka halaman `/`.
2. `app/page.tsx` dirender sebagai client page.
3. Hook `useAuth()` membaca data auth dari `localStorage`.
4. Fungsi `loadCatalog()` memanggil `GET /catalog`.
5. Selama fetch berjalan, skeleton grid ditampilkan.
6. Setelah data masuk, produk tampil dengan staggered fade-in animation.

### B. Register

1. User klik tombol `Register`.
2. Modal register terbuka tanpa pindah halaman.
3. Form submit ke `POST /register`.
4. Jika berhasil:
   - tampil toast sukses
   - mode auth dipindah ke login
5. Jika gagal:
   - tampil toast error

### C. Login

1. User klik tombol `Login`.
2. Modal login terbuka.
3. Form submit ke `POST /login`.
4. Jika berhasil:
   - token JWT disimpan di `localStorage`
   - data user disimpan di auth state
   - header berubah menjadi state login
   - tombol `Jual Barang` muncul
5. Jika gagal:
   - tampil toast error

### D. Tambah Produk

1. User klik `Jual Barang`.
2. Modal seller console terbuka.
3. User isi:
   - `owner_id`
   - `title`
   - `price`
4. Form submit ke `POST /add_product`.
5. Header `Authorization: Bearer <token>` dikirim otomatis.
6. Jika berhasil:
   - toast sukses tampil
   - katalog di-refresh
   - grid produk memuat ulang data terbaru
7. Jika gagal:
   - tampil toast error

### E. Logout

1. User klik `Logout`.
2. Token dan user state dihapus dari `localStorage`.
3. Header kembali ke mode guest.
4. Toast info ditampilkan.

## 6. Workflow Auth Saat Ini

Auth frontend bekerja dengan alur berikut:

1. Setelah login berhasil, frontend menerima:
   - `token`
   - `user`
   - `role`
2. Data tersebut disimpan ke `localStorage` dengan key:

```txt
ucommerce-auth
```

3. Hook `useAuth()` membaca data itu secara stabil menggunakan `useSyncExternalStore`.
4. Header dan modal seller membaca state ini untuk menentukan apakah user sudah login.

## 7. Catatan Penting Integrasi Backend

Ada satu keterbatasan backend saat ini:

- endpoint `POST /login` belum mengembalikan `owner_id`
- endpoint `POST /add_product` tetap membutuhkan `owner_id`

Karena itu workflow frontend saat ini adalah:

1. user login dulu
2. saat pertama kali menambah produk, user mengisi `owner_id` manual
3. nilai `owner_id` itu disimpan lokal agar tidak perlu diisi ulang terus

Rekomendasi backend ke depan:

- tambahkan `owner_id` pada response login agar seller flow sepenuhnya otomatis

Contoh response login yang ideal:

```json
{
  "code": 200,
  "message": "Login successful",
  "token": "eyJ...",
  "user": "timothy",
  "role": "Mahasiswa",
  "owner_id": 1
}
```

## 8. Workflow Pengembangan Fitur Baru

Saat menambah fitur baru, gunakan alur ini:

1. Definisikan tipe data di `types/index.ts`.
2. Tambahkan helper API di `lib/api.ts`.
3. Jika fitur butuh state global lokal, pertimbangkan simpan lewat hook di `hooks/`.
4. Buat komponen UI reusable di `components/`.
5. Hubungkan ke `app/page.tsx` atau route baru jika memang dibutuhkan.
6. Tambahkan loading state, error state, dan toast.
7. Pastikan animasi Framer Motion tetap halus dan tidak mengganggu usability.
8. Jalankan verifikasi lint dan build.

## 9. Workflow Testing Sebelum Selesai

Sebelum perubahan dianggap selesai, jalankan:

```powershell
npm run lint
npm run build
```

Checklist manual:

- halaman bisa dibuka tanpa error console
- katalog bisa fetch dari backend
- register berhasil
- login berhasil dan token tersimpan
- add product mengirim header bearer token
- katalog refresh setelah produk baru berhasil ditambah
- logout membersihkan state auth

## 10. Workflow Debugging

Jika katalog gagal tampil:

- cek backend aktif di `http://localhost:8080`
- cek endpoint `GET /catalog`
- cek toast error di frontend

Jika login gagal:

- cek body request sesuai:

```json
{
  "username": "....",
  "password": "...."
}
```

- cek response backend
- cek apakah token benar-benar masuk ke `localStorage`

Jika add product gagal:

- cek token masih valid
- cek header `Authorization`
- cek `owner_id` terisi benar
- cek backend menerima body JSON dengan field yang sesuai

Jika `next dev` masih menampilkan error lama:

1. hentikan dev server
2. jalankan lagi `npm run dev`
3. refresh browser

## 11. Ringkasan Workflow Utama

Flow utama aplikasi:

1. frontend load
2. auth dibaca dari local storage
3. katalog di-fetch dari backend
4. user bisa register atau login lewat modal
5. token disimpan setelah login
6. user menambah produk lewat modal seller
7. request add product membawa bearer token
8. katalog di-refresh otomatis

Dokumen ini bisa dipakai sebagai acuan utama untuk maintain dan mengembangkan frontend U-Commerce berikutnya.
