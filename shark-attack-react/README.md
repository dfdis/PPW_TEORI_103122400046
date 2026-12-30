# Shark Attack 🦈

Aplikasi web fullstack bertema kelautan untuk mengenal berbagai spesies hiu, mengikuti kuis mitos/fakta, serta mengelola koleksi hiu pribadi secara aman dan permanen. Project ini dikembangkan secara bertahap untuk memenuhi tugas mata kuliah **Pengembangan dan Pemrograman Web (PPW)** dari HTML, CSS, JavaScript, React, NestJS REST API, integrasi basis data **PostgreSQL + Prisma ORM**, **JWT Authentication & Keamanan Dasar**, hingga **Integrasi AI Aman (Groq API + Human-in-the-Loop)**.

## Teknologi yang Digunakan

### Frontend
- React.js
- Vite
- CSS (Responsive Desktop & Mobile)

### Backend
- NestJS
- TypeScript
- PostgreSQL 19
- Prisma ORM (`@prisma/client`)
- `bcrypt` (password hashing)
- `@nestjs/jwt` (penerbitan & verifikasi JWT)
- `helmet` (HTTP security headers)
- `@nestjs/throttler` (rate limiting)
- `class-validator` & `class-transformer`

## Fitur Aplikasi

- **Autentikasi JWT & Keamanan Dasar**:
  - **Registrasi (`POST /auth/register`)**: Password di-hash menggunakan `bcrypt` (10 salt rounds) sebelum disimpan ke PostgreSQL (bukan plaintext) dan tidak pernah dikembalikan pada response API.
  - **Login (`POST /auth/login`)**: Verifikasi hash password dengan `bcrypt.compare` dan menerbitkan **JWT (`access_token`)** saat berhasil.
  - **Proteksi Endpoint Privat (`JwtAuthGuard`)**: Seluruh endpoint `/sharks` dan `/auth/profile` mewajibkan header `Authorization: Bearer <token>`. Request tanpa token atau dengan token tidak valid/kedaluwarsa otomatis ditolak dengan status **`401 Unauthorized`**.
  - **Security Headers (`helmet`)**: Menambahkan header keamanan standar (`X-Content-Type-Options`, `Content-Security-Policy`, `X-Frame-Options`, menyembunyikan `X-Powered-By`, dll.).
  - **Rate Limiting (`@nestjs/throttler`)**: Membatasi request pada `/auth/login` dan `/auth/register` maksimal **5 request per menit per IP** (mengembalikan `429 Too Many Requests` jika melebihi batas) serta batas global 60 request/menit.
- **Katalog & Kuis Publik**: Menampilkan spesies hiu dan kuis interaktif *Myth or Fact?*.
- **Koleksi Hiu Pribadi (CRUD Privat — Wajib Login)**:
  - **Create**: Menambahkan data hiu baru ke PostgreSQL.
  - **Read**: Menampilkan seluruh daftar hiu dan detail hiu berdasarkan ID.
  - **Update**: Mengubah data hiu yang tersimpan di database.
  - **Delete**: Menghapus data hiu dari database.
- **Query Lanjutan Prisma (Privat)**:
  - Statistik koleksi (`count`, `aggregate` ukuran min/max/rata-rata, dan `groupBy` habitat).
  - Filter & pencarian (`where` berdasarkan `habitat`, `isFavorite`, `minSize`, dan `search`).
- **AI Shark Field-Note Extractor (Pekan 12 — Human-in-the-Loop)**:
  - **Ekstraksi Catatan ke Draf (`POST /ai/extract-shark`)**: Mengubah catatan bebas pengguna tentang spesies hiu menjadi draf terstruktur (`name`, `habitat`, `size`, `food`, `uniqueFact`, `isFavorite`) melalui **Groq API** (`openai/gpt-oss-20b`).
  - **Keamanan & Normalisasi**: `GROQ_API_KEY` disimpan hanya di `backend/.env`, endpoint dilindungi `JwtAuthGuard` & `@Throttle` (10 req/mnt), input divalidasi `ExtractSharkDto`, dan output mentah LLM divalidasi ulang oleh `normalizeSharkDraft()` dengan fallback aman terhadap halusinasi maupun *prompt injection*.
  - **Human-in-the-Loop**: Hasil AI hanya mengisi form sebagai **draf sementara**; data tidak pernah disimpan otomatis ke database sebelum pengguna meninjau dan menekan tombol **Konfirmasi & Simpan ke Koleksi**.
  - Laporan lengkap arsitektur, trust boundary, pengujian kegagalan, dan analisis OWASP Top 10 for LLM tersedia di [`Docs/LAPORAN-PEKAN-12.md`](./Docs/LAPORAN-PEKAN-12.md).
- **Production Deployment & Hardening (Pekan 14 — Supabase + Render + Vercel)**:
  - Validasi *environment variable* terpusat & *fail-fast* (`src/config/env.config.ts`), dukungan `DIRECT_URL` Prisma untuk *connection pooling* Supabase PostgreSQL, endpoint `GET /health`, `trust proxy`, serta konfigurasi `render.yaml` & `frontend/vercel.json`.
  - Laporan audit konfigurasi, migrasi production, CORS lintas origin, dan panduan deployment lengkap tersedia di [`Docs/LAPORAN-PEKAN-14.md`](./Docs/LAPORAN-PEKAN-14.md).
- Validasi input menggunakan DTO (`ValidationPipe` dengan `whitelist: true` dan `forbidNonWhitelisted: true`) serta penanganan error HTTP (`400`, `401`, `404`, `409`, `429`, `502`, `503`).

## Mitigasi Ancaman Keamanan Web

### 1. Mitigasi SQL Injection
Aplikasi menggunakan **Prisma ORM** pada seluruh operasi database (`Users` dan `Sharks`). Prisma mengeksekusi query menggunakan **parameterized queries (prepared statements)** sehingga input dari pengguna selalu diperlakukan sebagai nilai parameter, bukan potongan sintaks SQL, dan tidak ada penggunaan raw query yang menginterpolasi string secara langsung (`$queryRawUnsafe`). Selain itu, seluruh payload masuk divalidasi terlebih dahulu menggunakan DTO `class-validator` melalui global `ValidationPipe`.

### 2. Mitigasi XSS (Cross-Site Scripting)
- **Frontend (React)**: Seluruh data teks dari backend (nama pengguna, nama hiu, habitat, dll.) dirender melalui ekspresi JSX standar yang secara otomatis melakukan *HTML escaping* dan tidak pernah menggunakan `dangerouslySetInnerHTML`.
- **Backend**: Validasi URL gambar menggunakan `@IsUrl({ protocols: ['http', 'https'], require_protocol: true })` untuk mencegah injeksi skema berbahaya seperti `javascript:`. Middleware `helmet()` juga menerapkan header `Content-Security-Policy` dan `X-Content-Type-Options: nosniff`.

### 3. Mitigasi CSRF (Cross-Site Request Forgery)
Aplikasi menerapkan autentikasi stateless menggunakan **JWT pada header `Authorization: Bearer <token>`**, bukan cookie sesi yang dikirim otomatis oleh browser. Karena browser tidak pernah melampirkan header kustom `Authorization` secara otomatis pada request lintas situs (*cross-site*), serangan CSRF tradisional tidak dapat memalsukan request terautentikasi. Kebijakan **CORS** di backend juga dibatasi hanya untuk origin frontend yang diizinkan (`FRONTEND_URL`, default `http://localhost:5173`).

## Struktur Project

```text
shark-attack-react/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   │   ├── 20261208133115_init/
│   │   │   └── 20261215133801_add_users/
│   │   └── schema.prisma
│   ├── scripts/
│   │   └── db.mjs
│   ├── src/
│   │   ├── ai/
│   │   │   ├── dto/
│   │   │   │   └── extract-shark.dto.ts
│   │   │   ├── ai.controller.ts
│   │   │   ├── ai.module.ts
│   │   │   ├── ai.service.ts
│   │   │   └── shark-draft.normalizer.ts
│   │   ├── auth/
│   │   │   ├── dto/
│   │   │   │   ├── login.dto.ts
│   │   │   │   └── register.dto.ts
│   │   │   ├── guards/
│   │   │   │   └── jwt-auth.guard.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.module.ts
│   │   │   └── auth.service.ts
│   │   ├── prisma/
│   │   │   ├── prisma.module.ts
│   │   │   └── prisma.service.ts
│   │   └── sharks/
│   │       ├── dto/
│   │       ├── entities/
│   │       ├── sharks-analytics.controller.ts
│   │       ├── sharks.controller.ts
│   │       ├── sharks.module.ts
│   │       └── sharks.service.ts
│   ├── .env.example
│   └── sharks.http
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── AuthPanel.jsx
│       │   ├── Collection.jsx
│       │   ├── Footer.jsx
│       │   ├── Navbar.jsx
│       │   ├── QuizCard.jsx
│       │   └── SharkCard.jsx
│       ├── api.js
│       ├── App.jsx
│       └── App.css
├── Docs/
│   └── screenshots/
└── README.md
```

## API Endpoints

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| POST | `/auth/register` | Publik (Rate Limit 5/mnt) | Registrasi akun baru dengan password hash `bcrypt` |
| POST | `/auth/login` | Publik (Rate Limit 5/mnt) | Login & menerbitkan JWT `access_token` |
| GET | `/auth/profile` | Privat (`Bearer <token>`) | Mengambil profil pengguna yang sedang login |
| GET | `/sharks` | Privat (`Bearer <token>`) | Menampilkan semua hiu dari PostgreSQL |
| GET | `/sharks/:id` | Privat (`Bearer <token>`) | Menampilkan hiu berdasarkan ID |
| POST | `/sharks` | Privat (`Bearer <token>`) | Menambahkan hiu baru ke PostgreSQL |
| PATCH | `/sharks/:id` | Privat (`Bearer <token>`) | Mengubah data hiu |
| DELETE | `/sharks/:id` | Privat (`Bearer <token>`) | Menghapus data hiu |
| GET | `/sharks/stats` | Privat (`Bearer <token>`) | Statistik koleksi (`count`, ukuran min/max/rata-rata, jumlah per habitat) |
| GET | `/sharks/filter` | Privat (`Bearer <token>`) | Filter data hiu (`?habitat=...&isFavorite=...&minSize=...&search=...`) |
| POST | `/ai/extract-shark` | Privat (`Bearer <token>`, 10/mnt) | Ekstraksi catatan bebas menjadi draf form hiu via Groq AI + `normalizeSharkDraft()` |

## Cara Menjalankan Project

### 1. Menyiapkan Database PostgreSQL & Prisma

1. Salin `backend/.env.example` menjadi `backend/.env` dan sesuaikan nilainya:
   ```env
   DATABASE_URL="postgresql://postgres:PASSWORD_ANDA@127.0.0.1:5433/shark_attack?schema=public"
   JWT_SECRET="ganti-dengan-secret-key-yang-panjang-dan-acak"
   JWT_EXPIRES_IN="1h"
   FRONTEND_URL="http://localhost:5173"
   PORT=3000
   GROQ_API_KEY="gsk_ganti_dengan_groq_api_key_anda"
   GROQ_MODEL="openai/gpt-oss-20b"
   ```
2. Install dependensi dan jalankan migrasi Prisma di folder `backend`:
   ```bash
   cd backend
   npm install
   npm run db:start
   npx prisma migrate dev
   ```

### 2. Menjalankan Backend

```bash
cd backend
npm run start:dev
```

*(Script `prestart:dev` otomatis memastikan server PostgreSQL lokal menyala terlebih dahulu.)*  
Backend berjalan di: `http://localhost:3000`

### 3. Menjalankan Frontend

Buka terminal baru:

```bash
cd frontend
npm install
npm run dev
```

Frontend berjalan di: `http://localhost:5173`

## Dokumentasi Pengujian & Screenshot

Seluruh screenshot tersimpan di folder [`Docs/screenshots/`](./Docs/screenshots/).

### 1. Database PostgreSQL & Tabel `sharks`
![Database PostgreSQL dan Tabel sharks](./Docs/screenshots/01-postgresql-database-tabel.png)

### 2. Model Prisma (`schema.prisma`) & Status Migrasi
![Prisma Schema dan Migrasi](./Docs/screenshots/02-prisma-schema-dan-migrasi.png)

### 3. `PrismaService` & Integrasi Service (Controller Tetap Utuh)
![PrismaService dan Controller](./Docs/screenshots/03-prisma-service-dan-controller.png)

### 4. Operasi CRUD & Persistensi Data Setelah Restart
![CRUD dan Persistensi](./Docs/screenshots/04-crud-dan-persistensi.png)

### 5. Query Lanjutan (`GET /sharks/stats` & `GET /sharks/filter`)
![Query Lanjutan Stats dan Filter](./Docs/screenshots/05-query-lanjutan-stats-filter.png)

### 6. Tampilan Desktop
![Tampilan Desktop Shark Attack](./Docs/screenshots/06-tampilan-desktop.png)

### 7. Tampilan Mobile
![Tampilan Mobile Shark Attack](./Docs/screenshots/07-tampilan-mobile.png)

---

**Project:** Shark Attack  
**Mata Kuliah:** Pengembangan dan Pemrograman Web (PPW)
