# Golang Clean Architecture Template

Template starter project backend Golang menggunakan pola **Clean Architecture** dengan pemisahan layer yang tegas, siap pakai untuk **MySQL** maupun **PostgreSQL**, menggunakan `log/slog`, propagasi `context.Context`, dan *interface* untuk *decoupling* antar layer.

## Architecture

![Golang Clean Architecture](golang_clean_architecture.png)

### Alur Arsitektur (1–11)

- **Config (`internal/config`)** — Menginisialisasi dan merangkai seluruh dependensi saat startup: `Viper`, `log/slog`, `GORM`, `validator/v10`, dan `Fiber`.
1. **Upstream Service → Delivery** — Request masuk ke layer **Delivery** (`internal/delivery/http` atau `internal/delivery/messaging`).
2. **Delivery → Model** — Delivery membaca request dan memetakannya ke struct **Model (DTO)** (`internal/model`).
3. **Delivery → Use Case** — Delivery memanggil **Use Case** (`internal/usecase`) dengan membawa `context.Context` dan **Model**.
4. **Use Case → Entity** — Use Case memvalidasi request, menjalankan *business logic*, lalu mengolah **Entity** (`internal/entity`).
5. **Use Case → Repository** — Use Case memanggil **Repository** (`internal/repository`) melalui *interface* (mendukung transaksi DB).
6. **Repository → Entity** — Repository menggunakan struct **Entity** sebagai representasi tabel database.
7. **Repository → Database** — Repository mengeksekusi query ke database (**MySQL** / **PostgreSQL**) dengan `WithContext(ctx)`.
8. **Use Case → Model** — Use Case mengonversi hasil **Entity** kembali ke **Model** lewat `internal/model/converter`.
9. **Use Case → Gateway *(Opsional)*** — Use Case memanggil **Gateway** (`internal/gateway`) melalui *interface* untuk komunikasi keluar.
10. **Gateway → Model *(Opsional)*** — Gateway menggunakan **Model** sebagai payload event/request keluar.
11. **Gateway → Downstream Service *(Opsional)*** — Gateway mengirim pesan/request ke **Downstream Service** (Kafka, RabbitMQ, Redis, atau API pihak ketiga).

---

## Tech Stack

| Komponen | Teknologi |
| :--- | :--- |
| **Language** | Go |
| **HTTP Framework** | [Fiber v2](https://github.com/gofiber/fiber) |
| **Database & ORM** | [GORM](https://gorm.io/) — MySQL & PostgreSQL |
| **Logger** | `log/slog` (Go Standard Library) |
| **Configuration** | [Viper](https://github.com/spf13/viper) |
| **Validation** | [go-playground/validator v10](https://github.com/go-playground/validator) |
| **Migration** | [golang-migrate](https://github.com/golang-migrate/migrate) |
| **API Spec** | OpenAPI 3.0 (`api/api-spec.json`) |
| **Testing** | [testify](https://github.com/stretchr/testify) + `httptest` |

---

## Folder Structure

```text
golang-clean-architecture/
├── api/                          # Spesifikasi OpenAPI 3.0 (api-spec.json)
├── cmd/
│   ├── web/main.go               # Entry point HTTP server
│   └── worker/main.go            # Entry point worker (opsional)
├── db/migrations/                # File SQL migrasi database
├── internal/
│   ├── config/                   # Bootstrap & wiring dependensi
│   ├── delivery/
│   │   ├── http/                 # Controllers, middleware, dan routes
│   │   └── messaging/            # Messaging consumer (opsional)
│   ├── entity/                   # Domain entity / tabel DB
│   ├── gateway/                  # Outbound adapter (opsional)
│   ├── model/                    # Request/Response/Event DTO & converter
│   ├── repository/               # Data access layer
│   └── usecase/                  # Business logic, validasi, transaksi, interfaces
├── test/                         # Full integration tests
├── .env                          # Environment lokal (ignored)
├── .env.example                  # Template variabel environment
├── .gitignore
├── golang_clean_architecture.png
├── go.mod
└── README.md
```

---

## Getting Started

### 1. Clone Template & Rename Module

```bash
git clone https://github.com/habibdefunc/golang-clean-architecture.git nama-project-baru
cd nama-project-baru
```

Ganti nama module di `go.mod` dan import path sesuai nama project baru Anda, lalu jalankan:

```bash
go mod tidy
```

### 2. Konfigurasi Environment (`.env`)

```bash
# macOS / Linux / Git Bash
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Lalu isi variabel `APP_NAME`, `APP_PORT`, dan koneksi database (`mysql` atau `postgres`) di `.env` sesuai environment lokal Anda.

### 3. Database Migration

```bash
# Buat file migrasi baru
migrate create -ext sql -dir db/migrations nama_migrasi

# Jalankan migrasi (MySQL)
migrate -database "mysql://<user>:<password>@tcp(<host>:<port>)/<db_name>" -path db/migrations up

# Jalankan migrasi (PostgreSQL)
migrate -database "postgres://<user>:<password>@<host>:<port>/<db_name>?sslmode=disable" -path db/migrations up
```

### 4. Jalankan Server

```bash
# HTTP Server
go run ./cmd/web/main.go

# Background Worker (opsional, set WORKER_ENABLED=true di .env)
go run ./cmd/worker/main.go
```

Buka **`http://localhost:3000`** atau **`http://localhost:3000/health`** untuk mengecek status server:

```json
{
  "data": {
    "status": "ok",
    "message": "Server is running and API connected successfully",
    "app": "golang-clean-architecture",
    "database": "connected"
  }
}
```

### 5. Jalankan Test

```bash
# Semua test
go test -v ./...

# Khusus folder test/
go test -v ./test/...

# Test per file atau fungsi tertentu
go test -v ./test/init.go ./test/health_test.go
go test -v ./test/... -run TestHealthEndpoint
```

---

## Cara Mengembangkan Fitur Baru

1. Buat migrasi tabel baru di `db/migrations/`.
2. Tambah Entity di `internal/entity/`.
3. Tambah Request/Response DTO di `internal/model/` dan konversinya di `internal/model/converter/`.
4. Tambah Repository di `internal/repository/`.
5. Tambah Gateway di `internal/gateway/` *(opsional)*.
6. Tambah Use Case & interface di `internal/usecase/`.
7. Tambah Controller di `internal/delivery/http/`, daftarkan route di `internal/delivery/http/route/route.go`, dan update `api/api-spec.json`.
8. Wiring semua dependensi di `internal/config/app.go`.
9. Tambah integration test di `test/`.
