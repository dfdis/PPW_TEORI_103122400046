# Shark Attack 🦈

Aplikasi web fullstack bertema kelautan untuk mengenal berbagai spesies hiu, mengikuti kuis mitos/fakta, serta mengelola koleksi hiu pribadi secara permanen. Project ini dikembangkan secara bertahap untuk memenuhi tugas mata kuliah **Pengembangan dan Pemrograman Web (PPW)** dari HTML, CSS, JavaScript, React, NestJS REST API, hingga integrasi basis data **PostgreSQL + Prisma ORM**.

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
- `class-validator` & `class-transformer`

## Fitur Aplikasi

- Menampilkan katalog informasi berbagai spesies hiu.
- Kuis interaktif *Myth or Fact?*.
- Mengelola koleksi hiu pribadi (**CRUD**):
  - **Create**: Menambahkan data hiu baru dan menyimpannya permanen ke PostgreSQL.
  - **Read**: Menampilkan seluruh daftar hiu dan detail hiu berdasarkan ID.
  - **Update**: Mengubah data hiu yang tersimpan di database.
  - **Delete**: Menghapus data hiu dari database.
- **Query Lanjutan Prisma**:
  - Statistik koleksi (`count`, `aggregate` ukuran min/max/rata-rata, dan `groupBy` habitat).
  - Filter & pencarian (`where` berdasarkan `habitat`, `isFavorite`, `minSize`, dan `search`).
- Validasi input menggunakan DTO (`ValidationPipe`) dan penanganan error HTTP (`400`, `404`, `409`).

## Struktur Project

```text
shark-attack-react/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   │   └── 20261208133115_init/
│   │   │       └── migration.sql
│   │   └── schema.prisma
│   ├── scripts/
│   │   └── db.mjs
│   ├── src/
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
│       ├── App.jsx
│       └── App.css
├── Docs/
│   └── screenshots/
└── README.md
```

## API Endpoints

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/sharks` | Menampilkan semua hiu dari PostgreSQL |
| GET | `/sharks/:id` | Menampilkan hiu berdasarkan ID |
| POST | `/sharks` | Menambahkan hiu baru ke PostgreSQL |
| PATCH | `/sharks/:id` | Mengubah data hiu |
| DELETE | `/sharks/:id` | Menghapus data hiu |
| GET | `/sharks/stats` | Statistik koleksi (`count`, ukuran min/max/rata-rata, jumlah per habitat) |
| GET | `/sharks/filter` | Filter data hiu (`?habitat=...&isFavorite=...&minSize=...&search=...`) |

## Cara Menjalankan Project

### 1. Menyiapkan Database PostgreSQL & Prisma

1. Salin `backend/.env.example` menjadi `backend/.env` dan sesuaikan kredensial PostgreSQL Anda:
   ```env
   DATABASE_URL="postgresql://postgres:PASSWORD_ANDA@127.0.0.1:5433/shark_attack?schema=public"
   ```
2. Install dependensi dan jalankan migrasi awal Prisma di folder `backend`:
   ```bash
   cd backend
   npm install
   npm run db:start
   npx prisma migrate dev --name init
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
