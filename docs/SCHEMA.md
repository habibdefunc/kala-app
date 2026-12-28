# Database Schema Design — Kala

**Nama Aplikasi:** Kala  
**Target Database:** PostgreSQL (utama) / MySQL 8+ (kompatibel)  
**ORM / Migrasi:** GORM & `golang-migrate` (sesuai `golang-clean-architecture`)  
**Dokumen Terkait:** [PRD.md](./PRD.md) · [MVP.md](./MVP.md) · [DESIGN.md](./DESIGN.md)  

---

## 1. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ refresh_tokens : "memiliki"
    users ||--o{ daily_notes : "menulis"
    users ||--o{ tags : "memiliki"
    users ||--o{ notifications : "menerima"
    daily_notes ||--o{ daily_note_tags : "ditandai"
    tags ||--o{ daily_note_tags : "terpasang_pada"

    users {
        uuid id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar bio
        varchar theme_preference
        varchar timezone
        boolean in_app_notifications_enabled
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    refresh_tokens {
        uuid id PK
        uuid user_id FK
        varchar token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }

    daily_notes {
        uuid id PK
        uuid user_id FK
        date note_date
        text content
        varchar mood
        boolean is_pinned
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    tags {
        uuid id PK
        uuid user_id FK
        varchar name
        timestamptz created_at
    }

    daily_note_tags {
        uuid daily_note_id PK, FK
        uuid tag_id PK, FK
    }

    notifications {
        uuid id PK
        uuid user_id FK
        varchar type
        varchar title
        varchar message
        varchar action_url
        boolean is_read
        timestamptz read_at
        timestamptz created_at
    }
```

---

## 2. Penjelasan Tabel

### 2.1 `users`
Menyimpan data akun, profil singkat, dan preferensi personal pengguna.
- `bio`: Catatan/bio singkat opsional yang tampil di halaman Profil (maksimal 160 karakter).
- `theme_preference`: `'light'` atau `'dark'` (default `'light'`).
- `timezone`: IANA timezone string, misal `'Asia/Jakarta'` (default `'Asia/Jakarta'`), dipakai backend agar batas pergantian tanggal & perhitungan *Streak* sesuai waktu lokal pengguna.
- `in_app_notifications_enabled`: Menentukan apakah pengguna ingin menerima notifikasi in-app (`true`/`false`, default `true`).

### 2.2 `refresh_tokens`
Menyimpan refresh token dalam bentuk hash (`SHA-256`) agar pengguna bisa login bersamaan di HP dan laptop, serta mendukung pencabutan sesi (*revoke*) saat logout.

### 2.3 `daily_notes`
Tabel inti tempat seluruh catatan harian disimpan.
- **Aturan Unik:** Satu pengguna hanya memiliki **maksimal 1 baris per tanggal** (`UNIQUE (user_id, note_date)`). Ini membuat operasi simpan otomatis (*auto-save*) sangat bersih menggunakan pola `UPSERT` (`INSERT ... ON CONFLICT DO UPDATE`).
- `mood`: Boleh `NULL` (opsional). Nilai yang diizinkan: `'happy'`, `'neutral'`, `'tired'`, `'stressed'`, `'sad'`.
- `is_pinned`: Penanda catatan penting (`true`/`false`).

### 2.4 `tags` & `daily_note_tags`
Menyimpan tagar yang otomatis diekstrak dari isi catatan (misal `#makan` → disimpan huruf kecil `'makan'`).
- Dipisah ke tabel relasi (*pivot*) agar query filter berdasarkan tagar dan daftar jumlah tagar (`#makan (12)`) sangat cepat meski catatan sudah ribuan baris.
- **Aturan Unik:** `UNIQUE (user_id, name)` pada `tags` supaya tagar milik pengguna tidak terduplikasi.

### 2.5 `notifications`
Menyimpan daftar notifikasi in-app untuk tiap pengguna.
- `type`: Jenis notifikasi (`'streak_milestone'`, `'daily_reminder'`, atau `'system'`).
- `action_url`: Path internal frontend opsional (misal `'/date/2026-12-28'` atau `'/profile'`) saat notifikasi diklik.
- `is_read` & `read_at`: Status baca notifikasi untuk menghitung badge *unread* di ikon lonceng.

---

## 3. DDL SQL (PostgreSQL)

```sql
-- Ekstensi UUID (jika belum aktif di PostgreSQL < 13; PG 13+ punya gen_random_uuid() bawaan)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Tabel Users
CREATE TABLE users (
    id                           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                         VARCHAR(100) NOT NULL,
    email                        VARCHAR(255) NOT NULL,
    password_hash                VARCHAR(255) NOT NULL,
    bio                          VARCHAR(160) NULL,
    theme_preference             VARCHAR(10)  NOT NULL DEFAULT 'light' CHECK (theme_preference IN ('light', 'dark')),
    timezone                     VARCHAR(64)  NOT NULL DEFAULT 'Asia/Jakarta',
    in_app_notifications_enabled BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at                   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at                   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    deleted_at                   TIMESTAMPTZ  NULL
);

CREATE UNIQUE INDEX uq_users_email_active ON users (LOWER(email)) WHERE deleted_at IS NULL;

-- 2. Tabel Refresh Tokens
CREATE TABLE refresh_tokens (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ  NOT NULL,
    revoked_at TIMESTAMPTZ  NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens (user_id);

-- 3. Tabel Daily Notes
CREATE TABLE daily_notes (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    note_date  DATE        NOT NULL,
    content    TEXT        NOT NULL DEFAULT '',
    mood       VARCHAR(20) NULL CHECK (mood IN ('happy', 'neutral', 'tired', 'stressed', 'sad')),
    is_pinned  BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ NULL,
    CONSTRAINT uq_daily_notes_user_date UNIQUE (user_id, note_date)
);

-- Indeks untuk kalender bulanan & streak (urut tanggal terbaru)
CREATE INDEX idx_daily_notes_user_date_desc ON daily_notes (user_id, note_date DESC) WHERE deleted_at IS NULL;

-- Indeks parsial untuk pintasan Catatan Penting (Pin)
CREATE INDEX idx_daily_notes_user_pinned ON daily_notes (user_id, note_date DESC) WHERE is_pinned = TRUE AND deleted_at IS NULL;

-- Indeks Full-Text Search (PostgreSQL) untuk pencarian cepat kata kunci
CREATE INDEX idx_daily_notes_content_fts ON daily_notes USING GIN (to_tsvector('simple', content));

-- 4. Tabel Tags
CREATE TABLE tags (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name       VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_tags_user_name UNIQUE (user_id, name)
);

-- 5. Tabel Pivot Daily Note Tags
CREATE TABLE daily_note_tags (
    daily_note_id UUID NOT NULL REFERENCES daily_notes(id) ON DELETE CASCADE,
    tag_id        UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (daily_note_id, tag_id)
);

CREATE INDEX idx_daily_note_tags_tag_id ON daily_note_tags (tag_id);

-- 6. Tabel Notifications (In-App)
CREATE TABLE notifications (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type       VARCHAR(32)  NOT NULL CHECK (type IN ('streak_milestone', 'daily_reminder', 'system')),
    title      VARCHAR(120) NOT NULL,
    message    VARCHAR(500) NOT NULL,
    action_url VARCHAR(255) NULL,
    is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
    read_at    TIMESTAMPTZ  NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_created ON notifications (user_id, created_at DESC);
CREATE INDEX idx_notifications_user_unread ON notifications (user_id, is_read) WHERE is_read = FALSE;
```

> **Catatan jika memakai MySQL 8+:**
> - Ganti tipe `UUID` menjadi `CHAR(36)` (generate UUID di layer Go Service).
> - Ganti `TIMESTAMPTZ` menjadi `DATETIME(3)` (simpan dalam UTC).
> - Ganti indeks GIN Full-Text menjadi `FULLTEXT INDEX idx_daily_notes_content_fts (content)`.
> - Hilangkan klausa `WHERE ...` pada indeks parsial (MySQL tidak mendukung partial index; gunakan composite index standar `(user_id, is_pinned, note_date DESC)`).

---

## 4. Logika Query Penting

### 4.1 Upsert Catatan Harian + Sinkronisasi Tag (Dalam 1 Transaksi)
Saat `PUT /api/notes/:date` dipanggil oleh *auto-save*:
1. Mulai transaksi DB (`tx.Begin()`).
2. `UPSERT` baris pada `daily_notes` berdasarkan `(user_id, note_date)`.
3. Ekstrak semua tagar unik dari `content` dengan regex sederhana `#[a-zA-Z0-9_-]+` (ubah ke huruf kecil, buang `#`).
4. Pastikan semua tagar tersebut ada di tabel `tags` (`INSERT ... ON CONFLICT DO NOTHING`).
5. Hapus relasi lama di `daily_note_tags` untuk `daily_note_id` tersebut, lalu masukkan relasi tag terbaru.
6. Commit transaksi.

### 4.2 Perhitungan Streak
- Ambil daftar `note_date` milik `user_id` yang memiliki isi tidak kosong (`TRIM(content) <> ''`) dan `deleted_at IS NULL`, urutkan `note_date DESC`.
- Tentukan tanggal hari ini (`today`) berdasarkan `users.timezone`.
- Cek tanggal paling baru:
  - Jika bukan `today` dan bukan `today - 1 hari`, maka `current_streak = 0`.
  - Jika `today` atau `today - 1 hari`, hitung mundur selama selisih antar tanggal berurutan tepat `1 hari`.
- Untuk *longest streak*, cukup iterasi daftar tanggal yang sama untuk mencari rentetan berurutan terpanjang.
