# API Contract — Kala

Dokumen ini adalah kontrak API resmi yang diikuti oleh **Backend (`go-clean-architecture`)** dan **Frontend (`react-clean-architecture`)**.  
Spesifikasi OpenAPI 3.0.3 (untuk Swagger/Postman) tersedia di [api-spec.json](./api-spec.json).

---

## 1. Konvensi Umum

- **Base URL (Lokal):** `http://localhost:3000`
- **Prefix Endpoint:** `/api/...` *(tanpa URL versioning)*
- **Content-Type:** `application/json`
- **Autentikasi:** `Authorization: Bearer <access_token>` (wajib untuk semua endpoint selain Health & Auth publik).
- **Format Tanggal:** `YYYY-MM-DD` (misal `2026-12-28`) dan timestamp ISO-8601 UTC (`2026-12-28T07:20:00Z`).

### Format Response Standar (`model.WebResponse[T]`)

**Sukses (Single Object / Boolean):**
```json
{
  "data": { ... }
}
```

**Sukses (List dengan Paginasi):**
```json
{
  "data": [ ... ],
  "paging": {
    "page": 1,
    "size": 20,
    "total_item": 45,
    "total_page": 3
  }
}
```

**Error:**
```json
{
  "errors": "Pesan error yang jelas"
}
```

### Kode Status HTTP
| Kode | Arti |
|------|------|
| `200` | Sukses (GET / PUT / PATCH / DELETE / Login / Refresh) |
| `201` | Berhasil dibuat (Register) |
| `400` | Input tidak valid (validasi field / format tanggal salah) |
| `401` | Token tidak ada, tidak valid, kedaluwarsa, atau email/password salah |
| `404` | Data tidak ditemukan |
| `409` | Konflik data (contoh: email sudah terdaftar) |
| `500` | Kesalahan internal server |

---

## 2. Daftar Endpoint

### 2.1 Health
| Method | Path | Auth | Keterangan |
|--------|------|------|------------|
| `GET` | `/` | Tidak | Status server & koneksi API |
| `GET` | `/health` | Tidak | Health check server & database |

---

### 2.2 Autentikasi (`/api/auth`)

#### `POST /api/auth/register`
Mendaftarkan akun baru.
- **Request Body:**
```json
{
  "name": "Habib",
  "email": "habib@example.com",
  "password": "rahasia123",
  "timezone": "Asia/Jakarta"
}
```
- **Response (`201 Created`):**
```json
{
  "data": {
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Habib",
      "email": "habib@example.com",
      "bio": null,
      "theme_preference": "light",
      "timezone": "Asia/Jakarta",
      "in_app_notifications_enabled": true,
      "created_at": "2026-12-28T07:00:00Z"
    },
    "access_token": "eyJhbGciOiJIUzI1NiIs...",
    "refresh_token": "d9b2d63d-a233-4123-847a-7c3...",
    "expires_in": 900
  }
}
```

#### `POST /api/auth/login`
Masuk dengan email & password.
- **Request Body:**
```json
{
  "email": "habib@example.com",
  "password": "rahasia123"
}
```
- **Response (`200 OK`):** Sama dengan response `register`.

#### `POST /api/auth/refresh`
Memperbarui `access_token` menggunakan `refresh_token` (rotasi refresh token dianjurkan).
- **Request Body:**
```json
{
  "refresh_token": "d9b2d63d-a233-4123-847a-7c3..."
}
```
- **Response (`200 OK`):**
```json
{
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIs...",
    "refresh_token": "8f14e45f-ceea-467a-819e-...",
    "expires_in": 900
  }
}
```

#### `POST /api/auth/logout` *(Auth)*
Mencabut `refresh_token` sesi saat ini.
- **Request Body:** `{ "refresh_token": "..." }`
- **Response (`200 OK`):** `{ "data": true }`

---

### 2.3 Menu Profil, Preferensi & Keamanan (`/api/me`) *(Auth)*

#### `GET /api/me`
Mengambil profil, preferensi, dan ringkasan statistik pribadi untuk halaman **Profile**.
- **Response (`200 OK`):**
```json
{
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Habib",
    "email": "habib@example.com",
    "bio": "Catat hal kecil setiap hari.",
    "theme_preference": "dark",
    "timezone": "Asia/Jakarta",
    "in_app_notifications_enabled": true,
    "created_at": "2026-12-28T07:00:00Z",
    "stats": {
      "total_notes": 42,
      "current_streak": 5,
      "longest_streak": 12
    }
  }
}
```

#### `PATCH /api/me`
Mengubah informasi profil dasar (`name` dan/atau `bio`).
- **Request Body:**
```json
{
  "name": "Habib",
  "bio": "Catat hal kecil setiap hari."
}
```
- **Response (`200 OK`):** Mengembalikan objek `UserResponse` terbaru.

#### `PATCH /api/me/preferences`
Mengubah tema (`light` / `dark`), `timezone`, atau status notifikasi in-app (`in_app_notifications_enabled`) — semua field opsional.
- **Request Body:**
```json
{
  "theme_preference": "dark",
  "timezone": "Asia/Jakarta",
  "in_app_notifications_enabled": true
}
```
- **Response (`200 OK`):** Mengembalikan objek `UserResponse` terbaru.

#### `PUT /api/me/password`
Mengganti password akun. Backend memverifikasi `current_password`, memperbarui hash password, dan mencabut *refresh token* sesi lain demi keamanan.
- **Request Body:**
```json
{
  "current_password": "rahasia123",
  "new_password": "rahasiaBaru456"
}
```
- **Response (`200 OK`):** `{ "data": true }`

---

### 2.4 Catatan Harian (`/api/notes`) *(Auth)*

#### `GET /api/notes/:date`
Mengambil catatan harian untuk tanggal `YYYY-MM-DD`.
> **Aturan Penting:** Jika tanggal tersebut belum pernah ditulis, backend tetap mengembalikan **`200 OK`** dengan `exists: false`, `content: ""`, `mood: null`, `is_pinned: false`, `tags: []` agar editor frontend bisa langsung terbuka tanpa error `404`.

- **Response (`200 OK`):**
```json
{
  "data": {
    "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "exists": true,
    "note_date": "2026-12-28",
    "content": "• Pagi beres-beres\n• Siang makan ayam bakar 50rb #makan\n[x] Beli galon",
    "mood": "happy",
    "is_pinned": false,
    "tags": ["makan"],
    "created_at": "2026-12-28T07:15:00Z",
    "updated_at": "2026-12-28T07:20:00Z"
  }
}
```

#### `PUT /api/notes/:date`
Menyimpan / memperbarui catatan harian (*upsert* untuk fitur **auto-save**). Backend otomatis mengekstrak `#tag` dari `content` dan mengembalikan data `streak` terbaru.
- **Request Body:**
```json
{
  "content": "• Siang makan ayam bakar 50rb #makan\n[ ] Rapihin meja kerja",
  "mood": "happy",
  "is_pinned": true
}
```
  - `mood` boleh `null` atau salah satu dari: `happy`, `neutral`, `tired`, `stressed`, `sad`.
- **Response (`200 OK`):**
```json
{
  "data": {
    "note": {
      "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "exists": true,
      "note_date": "2026-12-28",
      "content": "• Siang makan ayam bakar 50rb #makan\n[ ] Rapihin meja kerja",
      "mood": "happy",
      "is_pinned": true,
      "tags": ["makan"],
      "created_at": "2026-12-28T07:15:00Z",
      "updated_at": "2026-12-28T07:25:00Z"
    },
    "streak": {
      "current_streak": 5,
      "longest_streak": 12,
      "last_active_date": "2026-12-28",
      "is_active_today": true
    }
  }
}
```

#### `DELETE /api/notes/:date`
Menghapus catatan pada tanggal tertentu (*soft delete*).
- **Response (`200 OK`):** `{ "data": true }`

#### `GET /api/notes/calendar?month=YYYY-MM`
Mengambil ringkasan tanggal yang memiliki catatan pada bulan tertentu untuk **Kalender Mini**.
- **Query Params:** `month` (wajib, format `YYYY-MM`, misal `2026-12`).
- **Response (`200 OK`):**
```json
{
  "data": [
    {
      "note_date": "2026-12-27",
      "has_content": true,
      "mood": "neutral",
      "is_pinned": false
    },
    {
      "note_date": "2026-12-28",
      "has_content": true,
      "mood": "happy",
      "is_pinned": true
    }
  ]
}
```

#### `GET /api/notes/streak`
Mengambil statistik *streak* menulis pengguna.
- **Response (`200 OK`):**
```json
{
  "data": {
    "current_streak": 5,
    "longest_streak": 12,
    "last_active_date": "2026-12-28",
    "is_active_today": true
  }
}
```

#### `GET /api/notes`
Mencari dan menyaring catatan harian (diurutkan `note_date DESC`).
- **Query Params (semua opsional):**
  - `q`: Kata kunci pencarian (contoh: `50rb`, `ayam`)
  - `tag`: Nama tagar tanpa `#` (contoh: `makan`)
  - `pinned`: `true` / `false`
  - `mood`: `happy` | `neutral` | `tired` | `stressed` | `sad`
  - `page`: Nomor halaman (default `1`)
  - `size`: Jumlah item per halaman (default `20`, max `50`)
- **Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "note_date": "2026-12-28",
      "snippet": "Siang makan ayam bakar 50rb #makan",
      "mood": "happy",
      "is_pinned": true,
      "tags": ["makan"],
      "updated_at": "2026-12-28T07:25:00Z"
    }
  ],
  "paging": {
    "page": 1,
    "size": 20,
    "total_item": 1,
    "total_page": 1
  }
}
```

---

### 2.5 Tagar (`/api/tags`) *(Auth)*

#### `GET /api/tags`
Mengambil daftar semua tagar milik pengguna beserta jumlah catatan yang memakainya (urut `note_count DESC`, lalu `name ASC`).
- **Response (`200 OK`):**
```json
{
  "data": [
    { "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6", "name": "makan", "note_count": 12 },
    { "id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d", "name": "kerja", "note_count": 8 }
  ]
}
```

---

### 2.6 Notifikasi In-App (`/api/notifications`) *(Auth)*

Jenis notifikasi (`type`) yang didukung: `streak_milestone`, `daily_reminder`, `system`.

#### `GET /api/notifications`
Mengambil daftar notifikasi in-app milik pengguna (urut `created_at DESC`).
- **Query Params (opsional):**
  - `unread_only`: `true` / `false` (default `false`)
  - `page`: Nomor halaman (default `1`)
  - `size`: Jumlah item per halaman (default `20`, max `50`)
- **Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": "a1b2c3d4-e5f6-4789-abcd-1234567890ef",
      "type": "streak_milestone",
      "title": "Streak 7 hari berturut-turut!",
      "message": "Mantap! Kamu konsisten mencatat seminggu penuh di Kala.",
      "action_url": "/date/2026-12-28",
      "is_read": false,
      "read_at": null,
      "created_at": "2026-12-28T07:25:00Z"
    }
  ],
  "paging": {
    "page": 1,
    "size": 20,
    "total_item": 1,
    "total_page": 1
  }
}
```

#### `GET /api/notifications/unread-count`
Mengambil jumlah notifikasi yang belum dibaca untuk badge pada ikon lonceng `[🔔]`.
- **Response (`200 OK`):**
```json
{
  "data": {
    "unread_count": 2
  }
}
```

#### `PATCH /api/notifications/:id/read`
Menandai satu notifikasi sebagai sudah dibaca.
- **Response (`200 OK`):** Mengembalikan objek `NotificationResponse` terbaru (`is_read: true`, `read_at` terisi).

#### `PATCH /api/notifications/read-all`
Menandai seluruh notifikasi belum dibaca milik pengguna sebagai sudah dibaca.
- **Response (`200 OK`):**
```json
{
  "data": {
    "updated_count": 2
  }
}
```

#### `DELETE /api/notifications/:id`
Menghapus satu notifikasi milik pengguna.
- **Response (`200 OK`):** `{ "data": true }`

---

## 3. Catatan Kontrak untuk Frontend & Backend

1. **Auto-Save Debounce:** Frontend menunda pemanggilan `PUT /api/notes/:date` sekitar `600 ms` setelah ketikan terakhir. Backend menangani endpoint ini secara *idempotent* (`UPSERT` per `user_id` + `note_date`).
2. **Ekstraksi Tagar:** Dilakukan di Backend dengan regex `#[a-zA-Z0-9_-]+` (disimpan huruf kecil tanpa `#`). Frontend cukup menampilkan array `tags` dari response.
3. **Auto-Refresh Token:** Saat Frontend menerima `401 Unauthorized` karena `access_token` kedaluwarsa, interceptor Axios otomatis memanggil `POST /api/auth/refresh` lalu mengulang request sebelumnya.
4. **Isolasi Data (Anti-IDOR):** Backend wajib mengambil `user_id` **hanya dari JWT claims** (bukan dari body/query) untuk semua query `daily_notes`, `tags`, dan `notifications`.
5. **Pemicu Notifikasi In-App:** Backend membuat notifikasi secara otomatis hanya jika `users.in_app_notifications_enabled = true` (kecuali notifikasi keamanan `system` seperti ganti password yang tetap dicatat).
