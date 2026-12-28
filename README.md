# Kala

*Ruang tenang untuk mencatat harimu.* — Aplikasi web buku catatan harian digital yang simpel, bebas format, dan sinkron antar perangkat.

## Fitur Utama

- **Catatan Harian Bebas** — Satu halaman bersih per tanggal (teks, poin, checklist) dengan *auto-save*.
- **Mood & Streak** — Pilihan mood harian 1 klik dan hitungan konsistensi mencatat berturut-turut.
- **Kalender, Pencarian & Tagar** — Navigasi lewat kalender mini, pencarian kata kunci cepat, filter `#tag`, dan pin catatan penting.
- **Menu Profil & Notifikasi In-App** — Kelola akun, tema *Light/Dark Mode*, zona waktu, serta notifikasi pencapaian streak dan pengingat lembut.

## Struktur Project

```text
kala-app/
├── backend/    # REST API — Go Clean Architecture (Fiber, GORM, PostgreSQL)
├── frontend/   # Web App  — React Clean Architecture (TS, Vite, Tailwind CSS)
└── docs/       # Dokumentasi produk, desain, dan skema database
```

## Dokumentasi

- [PRD & Alur Sistem](docs/PRD.md)
- [MVP Plan](docs/MVP.md)
- [Desain UI/UX](docs/DESIGN.md)
- [Skema Database](docs/SCHEMA.md)
- [API Contract](backend/api/API-CONTRACT.md) · [OpenAPI Spec](backend/api/api-spec.json)

## Quick Start

### Backend
```powershell
cd backend
Copy-Item .env.example .env
# Sesuaikan koneksi PostgreSQL di .env, lalu jalankan migrasi
migrate -database "postgres://<user>:<password>@127.0.0.1:5433/kala_db?sslmode=disable" -path db/migrations up
go run ./cmd/web/main.go
```

### Frontend
```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

## Lisensi

Lihat masing-masing file `LICENSE` pada direktori `backend/` dan `frontend/`.
