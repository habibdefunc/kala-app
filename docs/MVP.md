# Minimum Viable Product (MVP) Plan — Kala

**Nama Aplikasi:** Kala  
**Dokumen Terkait:** [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md) · [SCHEMA.md](./SCHEMA.md)  
**Tech Stack:** Go Clean Architecture (Backend) & React Clean Architecture (Frontend)  

---

## 1. Prinsip MVP Kala

Tujuan **MVP** adalah menghasilkan aplikasi yang **langsung enak dipakai setiap hari** tanpa fitur berlebihan. Setiap fitur di MVP harus mendukung kebiasaan inti: **buka → tulis → tersimpan otomatis → mudah dicari lagi**.

---

## 2. Prioritas Fitur (P0 / P1 / P2)

### P0 — Wajib Ada di MVP (Core Experience)
Tanpa fitur ini, produk belum bisa dipakai dengan nyaman sehari-hari.

| Area | Fitur | Detail Implementasi MVP |
|------|-------|-------------------------|
| **Auth** | Register, Login, Logout, Refresh Token | Autentikasi JWT (Access + Refresh Token) agar bisa sinkron di HP & laptop. |
| **Profile** | Menu & Halaman Profil | Lihat & edit nama/bio, ringkasan statistik catatan & streak, atur tema/timezone, ganti password, dan logout. |
| **Editor** | Catatan Harian per Tanggal | Buka langsung hari ini (`YYYY-MM-DD`), dukung teks bebas, bullet list, dan checklist (`[ ]` / `[x]`). |
| **Editor** | Auto-Save | Debounce ~600 ms ke `PUT /api/notes/:date` dengan indikator status (*Menyimpan...* / *Tersimpan*). |
| **Navigasi** | Kalender Mini | Navigasi per bulan, penanda tanggal yang terisi, klik tanggal langsung muat catatan. |
| **Mood** | Mood Harian (Opsional) | 5 pilihan mood 1 klik (`happy`, `neutral`, `tired`, `stressed`, `sad`), tampil di kalender mini. |
| **Streak** | Streak Harian | Hitung otomatis hari berturut-turut catatan terisi, tampil di sidebar/header (`🔥 N hari`). |
| **Tema** | Light & Dark Mode | Toggle tema terang/gelap, tersimpan di preferensi pengguna/browser. |

### P1 — Pelengkap Kenyamanan (Quick Wins)
Sangat dianjurkan masuk sebelum rilis penuh karena nilainya tinggi namun kompleksitasnya rendah.

| Area | Fitur | Detail Implementasi |
|------|-------|---------------------|
| **Pencarian** | Pencarian Cepat (Search) | Cari kata kunci di isi catatan (`GET /api/notes?q=...`) dan langsung lompat ke tanggalnya. |
| **Tagar** | Tagar Otomatis (`#tag`) | Ekstrak `#tag` saat simpan, tampilkan daftar tagar di sidebar, klik untuk filter catatan. |
| **Organisasi** | Pin / Catatan Penting | Toggle bintang/pin pada catatan + daftar pintasan *Catatan Penting*. |
| **Notifikasi** | Notifikasi In-App | Panel lonceng notifikasi (pencapaian streak, pengingat harian lembut, info sistem), badge *unread*, tandai dibaca / semua dibaca, hapus, dan toggle aktif/nonaktif di Profil. |

### P2 — Pengembangan Selanjutnya (Post-MVP)
Disimpan untuk iterasi berikutnya setelah MVP rutin dipakai.

- **Ekspor Data:** Unduh seluruh catatan ke format `.md` (Markdown) atau `.json`.
- **Ringkasan Bulanan:** Kartu statistik ringan (total hari tercatat & mood terbanyak bulan ini).
- **Lampiran Gambar:** Unggah foto momen atau foto struk ke catatan harian.
- **PWA (Progressive Web App):** Bisa di-"Add to Home Screen" di HP biar terasa seperti aplikasi native.
- **Pencarian Lanjutan:** Filter gabungan (rentang tanggal + mood + tagar).

---

## 3. Rencana Milestone Pengerjaan

### Fase 1 — Fondasi, Autentikasi & Profil
- **Backend (Go):** Setup database & migrasi tabel `users` dan `refresh_tokens`; buat endpoint Register, Login, Refresh, Logout, Get Profile, Update Profile/Preferences, dan Change Password.
- **Frontend (React):** Setup routing, Auth guard, halaman Login, Register, dan Menu/Halaman Profile (`/profile`), serta interceptor Axios untuk auto-refresh token.
- **Target selesai:** Pengguna bisa daftar, masuk, mengelola profil & ganti password, dan sesi bertahan saat halaman di-refresh.

### Fase 2 — Inti Catatan Harian (Editor + Auto-Save + Mood + Streak)
- **Backend (Go):** Migrasi tabel `daily_notes`, `tags`, `daily_note_tags`; buat endpoint:
  - `GET /api/notes/:date` (ambil catatan tanggal tertentu)
  - `PUT /api/notes/:date` (upsert catatan + ekstrak `#tag`)
  - `GET /api/notes/calendar?month=YYYY-MM` (ringkasan tanggal terisi & mood sebulan)
  - `GET /api/notes/streak` (hitungan streak saat ini)
- **Frontend (React):** Layout utama (Sidebar Kalender + Area Editor), Auto-save dengan debounce, checklist interaktif, tombol Mood 1 klik, badge Streak, dan Dark Mode.
- **Target selesai:** Aplikasi sudah bisa dipakai mencatat setiap hari dengan nyaman di desktop dan HP.

### Fase 3 — Pencarian, Tagar, Pin & Notifikasi In-App (P1)
- **Backend (Go):** Endpoint `GET /api/notes?q=&tag=&pinned=true`, `GET /api/tags`, migrasi tabel `notifications`, serta endpoint notifikasi in-app (`GET /api/notifications`, `unread-count`, `read`, `read-all`, `delete`) dan pemicu notifikasi otomatis saat streak milestone / ganti password.
- **Frontend (React):** Kotak pencarian cepat, daftar tagar di sidebar, tombol Pin/Bintang, tampilan hasil filter, serta ikon lonceng + dropdown/panel Notifikasi In-App.
- **Target selesai:** Catatan lama mudah dicari dalam hitungan detik dan pengguna mendapat umpan balik notifikasi in-app yang rapi.

### Fase 4 — Polishing, Audit & Rilis
- Uji responsivitas di layar HP & desktop, cek performa *auto-save* saat koneksi lambat, uji edge case *streak* (lintas bulan/tahun & zona waktu).
- Audit kode backend & frontend, jalankan tes otomatis, lalu siap deploy.

---

## 4. Ringkasan Endpoint API (Acuan MVP)

| Method | Endpoint | Fungsi |
|--------|----------|--------|
| `POST` | `/api/auth/register` | Daftar akun baru |
| `POST` | `/api/auth/login` | Masuk & dapatkan token |
| `POST` | `/api/auth/refresh` | Perbarui access token |
| `POST` | `/api/auth/logout` | Keluar & cabut refresh token |
| `GET` | `/api/me` | Profil, preferensi, & ringkasan statistik pengguna |
| `PATCH` | `/api/me` | Ubah nama tampilan & bio singkat |
| `PATCH` | `/api/me/preferences` | Ubah tema (`light`/`dark`) & `timezone` |
| `PUT` | `/api/me/password` | Ganti password akun |
| `GET` | `/api/notes/:date` | Ambil catatan untuk tanggal `YYYY-MM-DD` |
| `PUT` | `/api/notes/:date` | Simpan/ubah catatan (upsert), mood, pin, & ekstrak tag |
| `GET` | `/api/notes/calendar` | Daftar tanggal terisi + mood untuk 1 bulan (`?month=YYYY-MM`) |
| `GET` | `/api/notes/streak` | Ambil streak aktif & streak terpanjang |
| `GET` | `/api/notes` | Cari & filter catatan (`?q=&tag=&pinned=true&page=1`) |
| `GET` | `/api/tags` | Daftar semua tagar milik pengguna beserta jumlah catatannya |
| `GET` | `/api/notifications` | Daftar notifikasi in-app (mendukung `?unread_only=true&page=1&size=20`) |
| `GET` | `/api/notifications/unread-count` | Jumlah notifikasi belum dibaca untuk badge lonceng |
| `PATCH` | `/api/notifications/:id/read` | Tandai satu notifikasi sudah dibaca |
| `PATCH` | `/api/notifications/read-all` | Tandai semua notifikasi sudah dibaca |
| `DELETE` | `/api/notifications/:id` | Hapus satu notifikasi |
