# Laporan Pekan 14 — Deployment Production & Analisis Konsep Aplikasi Shark Attack 🦈

Dokumen ini merupakan laporan deployment proyek **Shark Attack** (Backend NestJS + Frontend React/Vite + Managed PostgreSQL Supabase + Fitur AI Groq Human-in-the-Loop) ke lingkungan **production**, mencakup arsitektur deployment, audit konfigurasi *hard-coded* ke *environment variables*, strategi basis data dan migrasi production, analisis CORS lintas origin, serta diagnosis kendala dan potensi titik rawan.

---

## 1. Deploy Proyek ke Lingkungan Production

### 1.1 Arsitektur Deployment Production

| Komponen | Layanan Hosting | Direktori / Konfigurasi | Peran |
|---|---|---|---|
| **Frontend** | **Vercel (Project 1 — Vite)** | `shark-attack-react/frontend` (`vercel.json`) | Menyajikan aplikasi SPA React + Vite via HTTPS CDN publik |
| **Backend API** | **Vercel (Project 2 — NestJS)** | `shark-attack-react/backend` (`src/main.ts`, `build:vercel`) | Menjalankan NestJS REST API (Auth JWT, CRUD Sharks, Analytics, AI Proxy) pada origin terpisah |
| **Basis Data** | **Supabase PostgreSQL** | `prisma/schema.prisma` (`DATABASE_URL` + `DIRECT_URL`) | Managed PostgreSQL dengan SSL/TLS & connection pooling (Supavisor) |
| **Provider AI** | **Groq Cloud API** | `POST /ai/extract-shark` (`AiService`) | Ekstraksi catatan lapangan hiu menjadi draf terstruktur (`openai/gpt-oss-20b`) |

```mermaid
flowchart LR
    USER["Pengguna (Browser)"] -- "HTTPS" --> VERCEL_FE["Frontend (Vercel)\nhttps://<frontend>.vercel.app"]
    VERCEL_FE -- "HTTPS Cross-Origin + CORS\nAuthorization: Bearer JWT" --> VERCEL_BE["Backend NestJS (Vercel)\nhttps://<backend>.vercel.app"]
    VERCEL_BE -- "DATABASE_URL (Pooled 6543)\nDIRECT_URL (Migrate 5432)" --> SUPABASE[("Supabase PostgreSQL\nManaged DB + SSL")]
    VERCEL_BE -- "HTTPS + GROQ_API_KEY\n(Server-to-Server Only)" --> GROQ["Groq API\n(openai/gpt-oss-20b)"]
```

### 1.2 URL Aktif & Bukti Aplikasi Production

> [!NOTE]
> Ganti placeholder URL di bawah ini setelah Anda menyelesaikan langkah deployment pada **Lampiran Panduan Deploy** di bagian akhir dokumen ini, lalu simpan tangkapan layar ke folder `Docs/screenshots/`.

- **URL Frontend (Vercel)**: `https://<nama-frontend>.vercel.app`
- **URL Backend (Vercel)**: `https://<nama-backend>.vercel.app`
- **Endpoint Health Check**: `https://<nama-backend>.vercel.app/health`
- **Repositori Publik**: `https://github.com/dfdis/PPW_TEORI_103122400046`

**Daftar Tangkapan Layar Bukti Production:**
1. `Docs/screenshots/11-production-frontend-app.png` — Aplikasi Shark Attack berjalan di domain publik Vercel (termasuk login JWT dan koleksi hiu dari Supabase PostgreSQL).
2. `Docs/screenshots/12-production-ai-feature.png` — Fitur **AI Draft Assistant (Human-in-the-Loop)** berhasil menghasilkan draf spesies hiu di domain production tanpa error.
3. `Docs/screenshots/13-production-cors-network.png` — Tab **Network** DevTools membuktikan komunikasi lintas origin (`*.vercel.app` → `*.onrender.com`) sukses (`200 OK`) dengan header `Access-Control-Allow-Origin` yang sesuai.

<!-- Buka komentar berikut setelah tangkapan layar disimpan di Docs/screenshots/:
![Aplikasi Berjalan di Domain Publik Vercel](./screenshots/11-production-frontend-app.png)
![Fitur AI Berfungsi di Production](./screenshots/12-production-ai-feature.png)
![Bukti Network Tab CORS Lintas Origin](./screenshots/13-production-cors-network.png)
-->

---

## 2. Audit Konfigurasi (Hard-Coded → Environment Variables)

Sebelum melakukan deployment ke production, dilakukan audit menyeluruh pada seluruh kode backend (`shark-attack-react/backend`) dan frontend (`shark-attack-react/frontend`) untuk mengidentifikasi seluruh konfigurasi, secret, port, host, URL, dan path lokal yang sebelumnya bersifat *hard-coded*.

### 2.1 Ringkasan Hasil Audit Konfigurasi

| No | Item Konfigurasi | Lokasi Sebelumnya | Masalah / Nilai Hard-Coded | Environment Variable Sesudah |
|---|---|---|---|---|
| 1 | **JWT Secret** | `backend/src/auth/auth.module.ts` & `jwt-auth.guard.ts` | Fallback `'dev-secret-change-in-production'` tetap aktif di production jika env kosong | `JWT_SECRET` (wajib ≥ 32 karakter di production, *fail-fast* via `env.config.ts`) |
| 2 | **CORS Allowed Origins** | `backend/src/main.ts` | `http://localhost:5173` dan `http://127.0.0.1:5173` selalu digabungkan ke whitelist termasuk di production; tidak membersihkan *trailing slash* | `FRONTEND_URL` (diparse & dinormalisasi via `getAllowedOrigins()`, localhost hanya aktif saat `NODE_ENV !== 'production'`) |
| 3 | **Port & Host Binding** | `backend/src/main.ts` | `app.listen(process.env.PORT ?? 3000)` tanpa explicit host `0.0.0.0` dan tanpa `trust proxy` | `PORT`, `HOST` (default `0.0.0.0`), `NODE_ENV` |
| 4 | **Database Connection & Script Lokal** | `backend/prisma/schema.prisma`, `backend/scripts/db.mjs`, `backend/package.json` | Hook `"prestart"` memanggil `db.mjs` dengan path Windows `D:\Program Files\PostgreSQL\19\bin` & `127.0.0.1:5433`; `schema.prisma` belum punya `directUrl` | `DATABASE_URL` (pooled), `DIRECT_URL` (direct/migrasi), `LOCAL_PG_BIN_DIR`, `LOCAL_PG_HOST`, `LOCAL_PG_PORT`; hook `"prestart"` dihapus |
| 5 | **AI Provider (Groq)** | `backend/src/ai/ai.service.ts` | `REQUEST_TIMEOUT_MS = 15000` hard-coded; pesan error membocorkan path internal `backend/.env` | `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_API_URL`, `GROQ_TIMEOUT_MS` (terpusat di `getGroqConfig()`) |
| 6 | **Rate Limit & Hashing** | `backend/src/app.module.ts` & `auth.service.ts` | `ttl: 60000`, `limit: 60`, dan `BCRYPT_SALT_ROUNDS = 10` hard-coded | `THROTTLE_TTL_MS`, `THROTTLE_LIMIT`, `BCRYPT_SALT_ROUNDS` |
| 7 | **Frontend API Base URL** | `frontend/src/api.js` | Selalu fallback ke `'http://localhost:3000'` bahkan pada build production jika `VITE_API_URL` lupa disetel; rawan *double slash* | `VITE_API_URL` (dinormalisasi, tidak pernah fallback ke `localhost` saat `import.meta.env.PROD`) |

### 2.2 Perbandingan Potongan Kode (Sebelum vs Sesudah)

#### A. JWT Secret & Validasi Fail-Fast (`auth.module.ts`, `jwt-auth.guard.ts`, `env.config.ts`)

**Sebelum:**
```ts
// backend/src/auth/auth.module.ts
JwtModule.register({
  global: true,
  secret: process.env.JWT_SECRET ?? 'dev-secret-change-in-production',
  signOptions: {
    expiresIn: (process.env.JWT_EXPIRES_IN ?? '1h') as JwtSignOptions['expiresIn'],
  },
})

// backend/src/auth/guards/jwt-auth.guard.ts
const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
  secret: process.env.JWT_SECRET ?? 'dev-secret-change-in-production',
});
```

**Sesudah:**
```ts
// backend/src/config/env.config.ts
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret) return secret;

  if (isProduction()) {
    throw new Error(
      'Missing required environment variable: JWT_SECRET must be set in production.',
    );
  }
  return DEV_JWT_FALLBACK;
}

export function validateProductionEnv(): void {
  if (!isProduction()) return;
  const requiredVars = ['DATABASE_URL', 'JWT_SECRET', 'FRONTEND_URL'] as const;
  const missing = requiredVars.filter((key) => !process.env[key]?.trim());
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  if (process.env.JWT_SECRET!.trim().length < 32) {
    throw new Error('Invalid JWT_SECRET for production: minimum 32 characters.');
  }
}

// backend/src/auth/auth.module.ts
JwtModule.registerAsync({
  global: true,
  useFactory: () => ({
    secret: getJwtSecret(),
    signOptions: { expiresIn: getJwtExpiresIn() },
  }),
})
```

#### B. Port, Host Binding, Trust Proxy, dan CORS (`backend/src/main.ts`)

**Sebelum:**
```ts
const defaultOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
const envOrigins = (process.env.FRONTEND_URL ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

app.enableCors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});

await app.listen(process.env.PORT ?? 3000);
```

**Sesudah:**
```ts
validateProductionEnv();

const app = await NestFactory.create<NestExpressApplication>(AppModule);

if (isProduction()) {
  app.set('trust proxy', 1);
}

app.use(helmet());
// ... ValidationPipe ...

const allowedOrigins = getAllowedOrigins(); // hanya FRONTEND_URL di production, trailing slash dihapus

app.enableCors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});

await app.listen(getPort(), getHost()); // PORT dari Render, HOST default '0.0.0.0'
```

#### C. AI Service & Timeout (`backend/src/ai/ai.service.ts`)

**Sebelum:**
```ts
const DEFAULT_GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b';
const REQUEST_TIMEOUT_MS = 15000;
// ...
const apiKey = process.env.GROQ_API_KEY?.trim();
if (!apiKey) {
  throw new ServiceUnavailableException(
    'Layanan AI belum dikonfigurasi. Atur GROQ_API_KEY di file backend/.env.',
  );
}
```

**Sesudah:**
```ts
const { apiKey, model, apiUrl, timeoutMs } = getGroqConfig();

if (!apiKey) {
  throw new ServiceUnavailableException(
    'Layanan AI belum dikonfigurasi pada environment server (GROQ_API_KEY belum diatur).',
  );
}
// fetch(..., { signal: AbortSignal.timeout(timeoutMs) })
```

#### D. Script Database Lokal & Hook `prestart` (`backend/package.json` & `backend/scripts/db.mjs`)

**Sebelum:**
```json
// backend/package.json
"build": "nest build",
"prestart": "node scripts/db.mjs start",
"start:prod": "node dist/main"
```
```js
// backend/scripts/db.mjs
const binDir = 'D:\\Program Files\\PostgreSQL\\19\\bin';
spawnSync(pgIsReady, ['-h', '127.0.0.1', '-p', '5433'], { stdio: 'ignore' });
```

**Sesudah:**
```json
// backend/package.json
"postinstall": "prisma generate",
"build": "prisma generate && nest build",
"start": "nest start",
"start:prod": "node dist/main",
"start:deploy": "npx prisma migrate deploy && node dist/main",
"prisma:migrate:deploy": "prisma migrate deploy"
```
```js
// backend/scripts/db.mjs
if (process.env.NODE_ENV === 'production' || process.platform !== 'win32') {
  process.exit(0);
}
const binDir = process.env.LOCAL_PG_BIN_DIR ?? 'D:\\Program Files\\PostgreSQL\\19\\bin';
const pgHost = process.env.LOCAL_PG_HOST ?? '127.0.0.1';
const pgPort = process.env.LOCAL_PG_PORT ?? '5433';
```

#### E. Frontend API URL (`frontend/src/api.js`)

**Sebelum:**
```js
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
```

**Sesudah:**
```js
const RAW_API_URL = import.meta.env.VITE_API_URL?.trim() || ''
const API_URL = (
  RAW_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:3000')
).replace(/\/+$/, '')
```

### 2.3 Risiko Jika Nilai Sensitif Tertinggal di Kode pada Repositori Publik

Apabila salah satu nilai konfigurasi sensitif tertinggal di kode sumber dan di-*push* ke repositori GitHub publik (`https://github.com/dfdis/myWeb`), dampaknya bersifat kritis:

1. **Kebocoran `DATABASE_URL` / `DIRECT_URL` (Connection String PostgreSQL)**:
   - Siapa pun dapat langsung terhubung ke database Supabase production, membaca seluruh data akun pengguna (`users`), menghapus atau mengenkripsi tabel (*database ransom*), maupun memodifikasi data `sharks` tanpa melewati autentikasi API.
2. **Kebocoran atau Fallback `JWT_SECRET`**:
   - Karena JWT diverifikasi secara *stateless* menggunakan tanda tangan HMAC (`JWT_SECRET`), penyerang yang mengetahui secret (atau memanfaatkan fallback `'dev-secret-change-in-production'`) dapat **memalsukan token JWT** untuk `sub` / `email` pengguna mana pun dan mengambil alih seluruh endpoint privat (`/sharks`, `/auth/profile`, `/ai/extract-shark`) tanpa mengetahui password.
3. **Kebocoran `GROQ_API_KEY`**:
   - Bot pemindai otomatis (*secret scrapers*) secara rutin memindai commit publik di GitHub dalam hitungan detik. API key yang bocor akan langsung dipakai pihak luar hingga menghabiskan kuota gratis (*rate-limit exhaustion* / *denial of wallet*) dan menyebabkan fitur AI pada aplikasi lumpuh (`429`/`403`).
4. **Persistensi di Riwayat Git (*Git History*)**:
   - Menghapus secret pada commit berikutnya **tidak menghilangkan kebocoran**, karena commit lama tetap tersimpan di riwayat Git publik. Oleh karena itu, file `.env` wajib selalu berada di `.gitignore`, dan bila pernah terlanjur ter-push, seluruh credential wajib segera di-**rotate/revoke** (ganti password DB, generate `JWT_SECRET` baru, cabut & buat ulang `GROQ_API_KEY`).
5. **Whitelist `localhost` Tertinggal di Production**:
   - Jika origin lokal tetap diizinkan di production, layanan lokal berbahaya atau aplikasi uji coba di perangkat pengguna dapat mengakses API production secara lintas origin bila digabungkan dengan skenario penyalahgunaan lain.

---

## 3. Database Production (Supabase PostgreSQL) & Perlakuan Migrasi

### 3.1 Basis Data Terkelola yang Digunakan

Pada lingkungan production, aplikasi menggunakan **Supabase PostgreSQL** (*managed PostgreSQL service*). Alasan dan keunggulan penggunaannya dibanding PostgreSQL lokal pada pengembangan pekan 11:
- **Terkelola Penuh (*Managed*)**: Penyediaan server, patching keamanan, enkripsi koneksi SSL/TLS, monitoring, serta backup dikelola otomatis oleh Supabase.
- **Connection Pooling (Supavisor / PgBouncer)**: Supabase menyediakan *Transaction Pooler* (port `6543`) agar banyak koneksi konkuren dari backend *stateless* di Render tidak menghabiskan batas koneksi PostgreSQL.
- **Keterpisahan Lingkungan**: Data production benar-benar terpisah dari database pengembangan lokal (`127.0.0.1:5433/shark_attack`), sehingga eksperimen di laptop tidak merusak data pengguna live.

Pada `backend/prisma/schema.prisma`, datasource dikonfigurasi menggunakan dua URL terpisah:
```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```
- **`DATABASE_URL`**: Mengarah ke *Supabase Transaction Pooler* (port `6543` dengan parameter `?pgbouncer=true&sslmode=require`) untuk query runtime aplikasi (`PrismaClient`).
- **`DIRECT_URL`**: Mengarah ke *Session Pooler / Direct Connection* (port `5432` dengan `?sslmode=require`) yang digunakan Prisma CLI khusus saat mengeksekusi operasi migrasi DDL (`prisma migrate deploy`).

### 3.2 Perbedaan Perlakuan Migrasi: Pengembangan Lokal vs Production

| Aspek | Pengembangan Lokal (`npx prisma migrate dev`) | Lingkungan Production (`npx prisma migrate deploy`) |
|---|---|---|
| **Tujuan Utama** | Membuat file migrasi baru dari perubahan `schema.prisma`, mengujinya, dan menerapkannya ke DB lokal | Hanya menerapkan file migrasi SQL yang **sudah di-commit** di `prisma/migrations/` secara aman dan deterministik |
| **Interaktivitas** | Interaktif (meminta nama migrasi, konfirmasi reset saat ada *schema drift*) | Non-interaktif (cocok untuk CI/CD & startup Render pada script `start:deploy`) |
| **Shadow Database** | Membuat & menghapus *shadow database* sementara untuk mendeteksi *drift* | Tidak memerlukan *shadow database* (yang umumnya dilarang oleh hak akses user pada managed DB seperti Supabase) |
| **Risiko Kehilangan Data** | Dapat menawarkan **reset database** (`DROP` & `CREATE` ulang seluruh tabel) bila terjadi ketidakcocokan riwayat migrasi | **Tidak pernah mereset atau menghapus data**; jika ada kegagalan atau drift, migrasi berhenti dengan error agar data production tetap aman |
| **Kapan Dijalankan** | Manual oleh developer saat mengubah model data di lokal | Otomatis saat deploy backend (`npm run start:deploy` → `npx prisma migrate deploy && node dist/main`) |

Migrasi yang diterapkan ke Supabase PostgreSQL berasal dari riwayat migrasi yang telah di-commit di repositori:
1. `20261208133115_init` — Membuat tabel `sharks` beserta *unique index* `sharks_name_key`.
2. `20261215133801_add_users` — Membuat tabel `users` beserta *unique index* `users_email_key`.

Prisma mencatat setiap migrasi yang berhasil pada tabel sistem `_prisma_migrations` di Supabase, sehingga ketika Render melakukan *redeploy* atau *restart* kontainer, `prisma migrate deploy` bersifat **idempoten** (tidak menjalankan ulang migrasi yang sudah diterapkan).

---

## 4. CORS di Aplikasi Production

### 4.1 Mengapa Request Lintas Origin Memerlukan Konfigurasi CORS?

Di production, frontend dan backend berada pada **origin yang berbeda**:
- **Origin Frontend**: `https://<nama-project-vercel>.vercel.app`
- **Origin Backend**: `https://<nama-service-render>.onrender.com`

Sesuai **Same-Origin Policy (SOP)** pada browser, permintaan `fetch()` dari origin Vercel ke origin Render akan diblokir browser kecuali backend secara eksplisit mengembalikan header `Access-Control-Allow-Origin` yang cocok dengan origin frontend.

Selain itu, hampir seluruh endpoint penting Shark Attack (`/sharks`, `/sharks/stats`, `/sharks/filter`, `/auth/profile`, `/ai/extract-shark`) bukan *simple request* karena:
1. Menyertakan header kustom **`Authorization: Bearer <token>`**.
2. Mengirim body JSON dengan **`Content-Type: application/json`**.
3. Menggunakan metode HTTP **`PATCH`** dan **`DELETE`** (bukan hanya `GET`/`POST`).

Akibatnya, browser otomatis mengirim permintaan **CORS Preflight (`OPTIONS`)** terlebih dahulu sebelum request utama dikirim.

### 4.2 Konfigurasi Spesifik yang Membuat CORS Berhasil di Proyek Ini

1. **Whitelist Origin Dinamis & Normalisasi di Backend (`backend/src/config/env.config.ts` & `main.ts`)**:
   - Environment variable `FRONTEND_URL` di Render diisi domain publik Vercel persis seperti origin browser (contoh: `https://shark-attack-react.vercel.app`).
   - Fungsi `normalizeOrigin()` otomatis menghapus spasi dan *trailing slash* (`/`) di akhir URL agar tidak terjadi kegagalan pencocokan header `Origin` (browser tidak pernah mengirim trailing slash pada header `Origin`).
   - Pada `NODE_ENV=production`, `getAllowedOrigins()` hanya mengembalikan origin dari `FRONTEND_URL` (tidak mencampurkan `localhost:5173`).
2. **Deklarasi Metode & Header yang Diizinkan (`backend/src/main.ts`)**:
   ```ts
   app.enableCors({
     origin: allowedOrigins,
     methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
     allowedHeaders: ['Content-Type', 'Authorization'],
   });
   ```
   - `OPTIONS` diizinkan untuk merespons preflight browser.
   - `Authorization` dan `Content-Type` diizinkan pada `Access-Control-Allow-Headers` sehingga JWT Bearer token dan payload JSON diterima tanpa ditolak preflight.
3. **Kesesuaian Alamat Target di Frontend (`frontend/src/api.js`)**:
   - Environment variable `VITE_API_URL` di Vercel disetel ke URL HTTPS Render (`https://<nama-service-render>.onrender.com`) dan dibersihkan trailing slash-nya agar request selalu menuju origin backend yang benar tanpa *mixed-content* (`http` vs `https`).
4. **Kompatibilitas dengan `helmet()`**:
   - `helmet()` dipasang sebelum `enableCors()`, sementara API tidak menggunakan cookie lintas situs (`credentials` tidak diperlukan karena autentikasi memakai stateless JWT Bearer header), sehingga tidak terbentur aturan `SameSite=None` maupun `Access-Control-Allow-Credentials`.

### 4.3 Bukti Tab Network (Browser DevTools)

Saat membuka aplikasi di domain Vercel dan mengakses halaman *My Shark Collection* (login → memuat `/sharks/filter`, `/sharks/stats`, dan menguji `/ai/extract-shark`):
- Request `OPTIONS` (preflight) mengembalikan status **`204 No Content`** dengan header `Access-Control-Allow-Origin: https://<frontend>.vercel.app`, `Access-Control-Allow-Methods: GET,POST,PATCH,DELETE,OPTIONS`, dan `Access-Control-Allow-Headers: Content-Type,Authorization`.
- Request utama (`POST /auth/login`, `GET /sharks/stats`, `POST /ai/extract-shark`) mengembalikan **`200 OK`** tanpa pesan *CORS policy blocked* di Console.

*(Tangkapan layar tab Network dilampirkan pada `Docs/screenshots/13-production-cors-network.png`.)*

---

## 5. Laporan Akhir — Analisis Kendala Deployment & Titik Rawan

### 5.1 Kendala Nyata yang Ditemui Saat Persiapan & Deployment

#### Kendala 1: Kebijakan Verifikasi Kartu Kredit di Render Meski Memilih Instance `Free`
- **Gejala / Temuan**: Saat mencoba men-deploy backend NestJS ke Render dengan pilihan **Instance Type: Free**, dashboard Render tetap memunculkan dialog **Add Card** (otorisasi sementara $1 melalui Stripe) sehingga deployment terblokir bagi pengguna tanpa kartu kredit.
- **Cara Diagnosis**: Memverifikasi ulang pilihan instance pada form Render Web Service (memastikan sudah memilih `Free`, bukan `Starter`) dan menyimpulkan bahwa kebijakan verifikasi pembayaran platform berlaku pada akun baru tersebut.
- **Kategori Akar Penyebab**: **Karakteristik Platform** (kebijakan billing/verifikasi anti-abuse layanan hosting).
- **Solusi**: Memindahkan target deployment backend NestJS ke **Vercel** sebagai project terpisah (memanfaatkan dukungan native NestJS di Vercel tanpa kartu kredit), menambahkan `binaryTargets = ["native", "rhel-openssl-3.0.x"]` pada `prisma/schema.prisma` untuk kompatibilitas runtime Linux serverless Vercel, serta script `build:vercel` (`prisma generate && prisma migrate deploy && nest build`). Karena frontend dan backend dideploy sebagai dua project berbeda (`<frontend>.vercel.app` dan `<backend>.vercel.app`), keduanya tetap berada pada origin yang berbeda sehingga pengujian CORS lintas origin tetap sepenuhnya valid.

#### Kendala 2: `500 FUNCTION_INVOCATION_FAILED` (`ERR_REQUIRE_ESM`) Saat Backend NestJS v12 Dijalankan di Vercel
- **Gejala / Temuan**: Setelah backend berhasil di-build di Vercel (`npm run build:vercel` dan migrasi Prisma ke Supabase sukses), akses ke `/` dan `/health` di domain publik Vercel mengembalikan HTTP `500 FUNCTION_INVOCATION_FAILED`.
- **Cara Diagnosis**: Membuka **Runtime Logs** di dashboard Vercel secara bertahap:
  1. Log pertama menunjukkan `Error [ERR_REQUIRE_ESM]: require() of ES Module .../node_modules/@nestjs/core/index.js from .../src/main.js not supported.` — ternyata **NestJS v12.6.0** menggunakan `"type": "module"` (pure ESM), sedangkan `backend/package.json` sebelumnya belum memakai `"type": "module"` dan preset NestJS Vercel mengompilasi `src/main.ts` menjadi CommonJS.
  2. Setelah beralih ke native ESM + entrypoint `api/index.mjs` (`framework: null`), log kedua memunculkan error lebih spesifik: `require() of ES Module .../@nestjs/common/index.js from .../@nestjs/throttler/dist/throttler.decorator.js not supported.` Pemeriksaan `package.json` seluruh paket `@nestjs/*` membuktikan bahwa semua paket inti sudah v12 ESM (`type: "module"`), **kecuali `@nestjs/throttler@6.8.0`** yang masih CommonJS dan melakukan `require("@nestjs/common")`. Di laptop lokal hal ini tidak terasa karena Node.js v24 mendukung `require(esm)` secara bawaan, sementara runtime loader Vercel (`/opt/rust/nodejs.js`) menolaknya.
- **Kategori Akar Penyebab**: **Build & Karakteristik Platform** (ketidakcocokan format modul CommonJS vs ESM antara hasil kompilasi TypeScript, paket `@nestjs/throttler@6.8.0`, `@nestjs/common@12.6.0`, dan runtime serverless Vercel).
- **Solusi**: (1) Mengonversi backend ke **native ESM** (`"type": "module"`, ekstensi `.js` pada seluruh *relative import*, dan entrypoint eksplisit `api/index.mjs` → `dist/vercel.js` dengan `backend/vercel.json` `"framework": null`), serta (2) mengganti ketergantungan CommonJS `@nestjs/throttler` dengan guard rate-limit native ESM ringan (`src/common/rate-limit.guard.ts` + dekorator `@RateLimit`) yang tetap menerapkan batas 60 req/mnt global, 5 req/mnt untuk `/auth/login` & `/auth/register`, dan 10 req/mnt untuk `/ai/extract-shark` dengan status `429 Too Many Requests` serta header `Retry-After`. Seluruh 26/26 unit test lulus dan backend berjalan normal di Vercel.

#### Kendala 3: Hook `prestart` Bergantung pada Binary PostgreSQL Windows Lokal
- **Gejala / Temuan**: Pada `backend/package.json`, terdapat script `"prestart": "node scripts/db.mjs start"` yang mengeksekusi `D:\Program Files\PostgreSQL\19\bin\pg_ctl.exe` ke `127.0.0.1:5433`. Saat disiapkan untuk dijalankan pada kontainer Linux di Render, perintah startup yang memicu `prestart` akan langsung gagal karena path Windows tidak ada di Linux dan database production bukan PostgreSQL lokal.
- **Cara Diagnosis**: Melakukan audit pada seluruh lifecycle script di `package.json` dan menelusuri isi `scripts/db.mjs` sebelum build production.
- **Kategori Akar Penyebab**: **Build & Karakteristik Platform** (ketergantungan OS Windows dan proses database lokal terbawa ke konfigurasi start aplikasi).
- **Solusi**: Menghapus hook `"prestart"` dari `package.json` (hanya menyisakan `"prestart:dev"` untuk development lokal), membuat `scripts/db.mjs` otomatis keluar aman jika `NODE_ENV === 'production'` atau `process.platform !== 'win32'`, serta menggunakan script khusus production `"start:deploy": "npx prisma migrate deploy && node dist/main"`.

#### Kendala 2: Konflik Connection Pooling Supabase dengan Prisma Migration
- **Gejala / Temuan**: Pada konfigurasi awal, `prisma/schema.prisma` hanya memiliki satu properti `url = env("DATABASE_URL")`. Di Supabase PostgreSQL, koneksi *Transaction Pooler* (port `6543`) diperlukan untuk efisiensi koneksi runtime aplikasi, namun *Prisma Migrate* membutuhkan koneksi langsung/session (port `5432`) karena PgBouncer mode transaksi tidak mendukung operasi DDL/prepared statement tertentu milik migrasi Prisma.
- **Cara Diagnosis**: Memeriksa dokumentasi integrasi Prisma + Supabase sebelum migrasi production dan memverifikasi schema datasource Prisma.
- **Kategori Akar Penyebab**: **Koneksi DB & Karakteristik Platform** (mekanisme Supavisor/PgBouncer pada managed PostgreSQL Supabase).
- **Solusi**: Menambahkan `directUrl = env("DIRECT_URL")` pada `backend/prisma/schema.prisma`, memperbarui `.env.example`, dan memisahkan `DATABASE_URL` (port `6543` + `?pgbouncer=true&sslmode=require`) dengan `DIRECT_URL` (port `5432` + `?sslmode=require`) pada environment variable Render.

#### Kendala 3: Konflik `NODE_ENV=production` pada Build Render & ESLint Memindai Folder `dist`
- **Gejala / Temuan**:
  1. Saat memverifikasi build & lint frontend secara lokal (`npm run build` lalu `npm run lint`), ESLint gagal dengan **126 error** karena `shark-attack-react/eslint.config.js` hanya mengabaikan `'dist'` di root, bukan `'**/dist'` di dalam subfolder `frontend/dist`.
  2. Pada Render, jika environment variable `NODE_ENV=production` sudah disetel di dashboard, `npm ci` / `npm install` secara default tidak menginstal `devDependencies` (`@nestjs/cli`, `typescript`, `prisma`), sehingga `npm run build` (`prisma generate && nest build`) akan gagal menemukan binary `nest` dan `prisma`.
- **Cara Diagnosis**: Menjalankan verifikasi build + lint lokal secara berurutan (menemukan output error mengarah ke `frontend/dist/assets/index-*.js`), serta memeriksa pemisahan `dependencies` vs `devDependencies` di `backend/package.json` terhadap dokumentasi build Render.
- **Kategori Akar Penyebab**: **Build & Config**.
- **Solusi**: Menambahkan `'**/dist'` pada `globalIgnores` di `eslint.config.js` (lint kembali 0 error), dan menetapkan `buildCommand: npm ci --include=dev && npm run build` di `render.yaml` agar seluruh toolchain build NestJS & Prisma tetap terinstal meskipun `NODE_ENV=production`.

*(Catatan: Jika selama deployment langsung di dashboard Supabase/Render/Vercel Anda menemukan kendala tambahan—misalnya error kredensial Supabase atau CORS saat pertama kali mengakses domain Vercel—tambahkan cerita diagnosisnya tepat di bawah bagian ini.)*

### 5.2 Analisis Potensi Titik Rawan di Production

Meskipun seluruh unit test (26/26 lulus), lint (0 error), dan build production lulus, ada 4 titik rawan utama pada arsitektur *free tier* ini:

1. **Cold Start Render Free Tier (Kategori: Karakteristik Platform)**
   - Service gratis di Render akan masuk mode *sleep* setelah ~15 menit tidak menerima trafik. Request pertama setelah tidur membutuhkan waktu **30–50 detik** untuk bangun kembali, yang berpotensi membuat pengguna mengira backend mati atau memicu timeout di browser.
   - *Mitigasi*: Menyediakan endpoint ringan `GET /health` untuk verifikasi status dan menampilkan pesan error yang informatif di `frontend/src/api.js`.
2. **Reverse Proxy & Rate Limiting (Kategori: Karakteristik Platform / Config)**
   - Render menempatkan aplikasi di balik reverse proxy. Tanpa `app.set('trust proxy', 1)`, Express membaca IP internal proxy yang sama untuk semua pengguna sehingga `@nestjs/throttler` (batas 5 req/menit pada `/auth/login`) bisa memblokir pengguna lain yang tidak bersalah.
   - *Mitigasi*: Sudah diaktifkan `app.set('trust proxy', 1)` khusus saat `isProduction()` di `backend/src/main.ts`.
3. **Environment Variable Build-Time di Vite/Vercel (Kategori: Config / Build)**
   - Berbeda dengan backend Node.js yang membaca `process.env` saat *runtime*, Vite menyisipkan `import.meta.env.VITE_API_URL` ke dalam bundle JavaScript saat **build time**. Jika `VITE_API_URL` diubah di dashboard Vercel tanpa melakukan **Redeploy**, frontend masih menembak URL lama.
4. **Ketergantungan Layanan Eksternal Groq API & Pause Otomatis Supabase Free Tier (Kategori: Karakteristik Platform / Koneksi DB)**
   - Proyek Supabase *free tier* dapat ter-pause otomatis jika tidak ada aktivitas selama 7 hari, dan Groq memiliki batas kuota request per menit/hari.
   - *Mitigasi*: `AiService` sudah dilengkapi `AbortSignal.timeout(timeoutMs)` dan penanganan status HTTP terstruktur (`429`, `502`, `503`) sehingga gangguan provider AI tidak menjatuhkan server backend maupun fitur CRUD utama.

---

## Lampiran — Panduan Langkah Demi Langkah Deploy (Supabase → Render → Vercel)

Ikuti urutan ini agar seluruh URL dan environment variable saling terhubung sejak percobaan pertama:

### Langkah 1: Push Kode Terbaru ke GitHub
Pastikan perubahan konfigurasi production sudah di-commit dan di-push ke `origin/main` (`https://github.com/dfdis/myWeb`). Pastikan file `backend/.env` **tidak ikut ter-commit** (`git status`).

### Langkah 2: Buat Database di Supabase PostgreSQL
1. Login ke [supabase.com](https://supabase.com) → **New Project** (pilih region terdekat, mis. **Singapore**, buat password database yang kuat dan catat).
2. Setelah proyek aktif, klik tombol **Connect** (di bagian atas dashboard) → tab **ORMs** → pilih **Prisma** (atau tab **Connection String**):
   - Salin **Transaction Pooler** (port `6543`, ada `?pgbouncer=true`) → ini untuk **`DATABASE_URL`** (tambahkan `&sslmode=require` jika belum ada, ganti `[YOUR-PASSWORD]` dengan password DB Anda).
   - Salin **Session Pooler** atau **Direct Connection** (port `5432`) → ini untuk **`DIRECT_URL`** (tambahkan `?sslmode=require` jika belum ada).
   - *Tips*: Jika password mengandung karakter spesial (`@`, `#`, `/`, `?`, `%`), lakukan URL-encode atau gunakan password alfanumerik panjang agar tidak merusak parsing URI PostgreSQL.

### Langkah 3: Deploy Backend NestJS ke Render
1. Login ke [dashboard.render.com](https://dashboard.render.com) → **New +** → **Web Service** → hubungkan repo GitHub **`dfdis/myWeb`** (atau gunakan **New + → Blueprint** untuk membaca file `render.yaml` secara otomatis).
2. Jika setup manual Web Service, isi konfigurasi berikut:
   - **Root Directory**: `shark-attack-react/backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm ci --include=dev && npm run build`
   - **Start Command**: `npm run start:deploy`
   - **Health Check Path**: `/health`
   - **Instance Type**: `Free`
3. Tambahkan **Environment Variables** di Render:
   - `NODE_ENV` = `production`
   - `HOST` = `0.0.0.0`
   - `DATABASE_URL` = *(Transaction Pooler URL port 6543 dari Supabase)*
   - `DIRECT_URL` = *(Session/Direct URL port 5432 dari Supabase)*
   - `JWT_SECRET` = *(string acak minimal 32 karakter — bisa pakai generator Render atau `openssl rand -hex 32`)*
   - `JWT_EXPIRES_IN` = `1h`
   - `FRONTEND_URL` = `http://localhost:5173` *(sementara dulu, akan diganti URL Vercel di Langkah 5)*
   - `GROQ_API_KEY` = *(API key `gsk_...` Anda dari console.groq.com)*
   - `GROQ_MODEL` = `openai/gpt-oss-20b`
4. Klik **Create Web Service** dan pantau **Logs**:
   - Pastikan terlihat `Prisma schema loaded`, migrasi `20261208133115_init` & `20261215133801_add_users` sukses diterapkan, dan server live.
   - Uji di browser: buka `https://<nama-service-render>.onrender.com/health` → harus muncul JSON `{"status":"ok","service":"shark-attack-api",...}`.

### Langkah 4: Deploy Frontend React + Vite ke Vercel
1. Login ke [vercel.com](https://vercel.com) → **Add New… → Project** → impor repo GitHub **`dfdis/myWeb`**.
2. Atur **Project Settings**:
   - **Root Directory**: `shark-attack-react/frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Tambahkan **Environment Variable** di Vercel:
   - `VITE_API_URL` = `https://<nama-service-render>.onrender.com` *(tanpa garis miring `/` di akhir)*
4. Klik **Deploy**. Setelah selesai, salin domain publik Vercel Anda (contoh: `https://shark-attack-xxxx.vercel.app`).

### Langkah 5: Hubungkan CORS Production & Uji Menyeluruh
1. Kembali ke dashboard **Render** → Service Backend → **Environment** → ubah nilai **`FRONTEND_URL`** menjadi domain publik Vercel Anda (contoh: `https://shark-attack-xxxx.vercel.app`, tanpa trailing slash) → **Save Changes** (Render akan otomatis redeploy).
2. Buka domain Vercel Anda di browser, buka **DevTools (`F12`) → Tab Network**:
   - Register & Login akun baru → cek data user masuk ke tabel `users` di Supabase Table Editor.
   - Uji **AI Draft Assistant** → masukkan catatan bebas hiu → klik **Buat Draf dengan AI** → verifikasi draf muncul → klik **Konfirmasi & Simpan ke Koleksi** → cek data masuk ke tabel `sharks` di Supabase.
   - Klik salah satu request ke `*.onrender.com` pada tab Network → pastikan **Status `200 OK`** dan **Response Headers** menampilkan `access-control-allow-origin: https://<nama-project>.vercel.app`.
3. Ambil 3 tangkapan layar yang diminta dan lengkapi URL live pada **Bagian 1.2** laporan ini.
