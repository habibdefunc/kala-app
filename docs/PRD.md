# Product Requirements Document (PRD) — Kala

**Nama Aplikasi:** Kala  
**Tagline:** *Ruang tenang untuk mencatat harimu.*  
**Tanggal:** 28 Desember 2026  
**Tech Stack:** Go Clean Architecture (Backend) & React Clean Architecture (Frontend)  

---

## 1. Ringkasan Eksekutif

**Kala** adalah aplikasi web buku catatan harian digital yang simpel, ringan, dan bebas. Alih-alih membebani pengguna dengan formulir keuangan yang rumit atau manajemen proyek yang kaku, Kala menyediakan satu halaman bersih per tanggal di mana pengguna bebas menulis apa saja — kegiatan hari ini, pengeluaran singkat (misalnya *"siang makan ayam bakar 50rb #makan"*), daftar centang ringan, hingga ide mendadak.

Untuk menjaga kebiasaan mencatat tetap menyenangkan dan konsisten, Kala dilengkapi fitur **Auto-save**, **Mood harian (opsional 1 klik)**, **Streak (hitungan hari berturut-turut)**, **Kalender mini**, **Pencarian cepat**, **Tagar otomatis (`#tag`)**, **Pin catatan penting**, serta **Mode Gelap (Dark Mode)** — dan tersinkronisasi antar perangkat (HP & laptop) melalui akun pengguna.

---

## 2. Masalah & Solusi

### Masalah
- Aplikasi pencatat harian atau keuangan sering terlalu banyak menu dan formulir, sehingga pengguna cepat malas membuka dan mencatat setiap hari.
- Mencatat di aplikasi chat atau catatan biasa di HP mudah tercecer, sulit dicari berdasarkan tanggal, dan tidak punya pemicu semangat untuk konsisten.

### Solusi Kala
- **Langsung tulis:** Buka web → langsung masuk ke halaman catatan **Hari Ini** → ketik → tersimpan otomatis.
- **Bebas format:** Tidak perlu memisahkan catatan kegiatan dan pengeluaran ke menu berbeda. Cukup tulis santai dalam satu halaman.
- **Mudah ditemukan lagi:** Cukup klik tanggal di kalender mini, ketik kata kunci di kotak cari, atau klik `#tag`.
- **Terasa hidup & menyemangati:** Badge *Streak* otomatis naik saat rajin mencatat, dan ikon *Mood* 1 klik membuat kalender bulanan terasa personal.

---

## 3. Goals, Non-Goals & Anti-Goals

### Goals (Target Utama)
- Pengalaman menulis yang instan (dari buka halaman sampai mengetik < 3 detik).
- Data tersinkronisasi aman antar perangkat (HP dan laptop) lewat sistem akun.
- Navigasi tanggal, pencarian kata kunci, filter `#tag`, dan penandaan catatan penting bekerja cepat dan akurat.
- Tampilan bersih, tenang, dan nyaman dipakai di malam hari (*Dark Mode*).

### Non-Goals (Bukan Cakupan Produk)
- **Bukan aplikasi akuntansi/keuangan formal:** Tidak ada formulir pemasukan/pengeluaran terpisah, tidak ada pisah dompet/rekening, tidak ada fitur budgeting, utang/piutang, atau kalkulasi saldo otomatis.
- **Bukan alat kolaborasi tim:** Catatan bersifat 100% pribadi per akun pengguna (tidak ada fitur *share*, komentar, atau edit bersama).

### Anti-Goals (Hal yang Harus Dihindari)
- Pop-up atau formulir panjang yang menghalangi pengguna saat baru membuka aplikasi.
- Kehilangan tulisan karena lupa menekan tombol "Simpan".
- Tampilan ramai yang penuh grafik atau tombol tidak perlu.

---

## 4. Fitur & Kebutuhan Fungsional

### 4.1 Autentikasi & Menu Profil
- **Daftar (Register):** Nama, email, dan password.
- **Masuk (Login) & Keluar (Logout):** Autentikasi berbasis token (Access Token + Refresh Token) agar aman dipakai di HP & laptop secara bersamaan.
- **Menu & Halaman Profil (`/profile`):**
  - **Info & Edit Profil:** Melihat email akun, mengubah nama tampilan, dan menambahkan bio/catatan singkat pribadi (opsional).
  - **Ringkasan Statistik:** Menampilkan total hari yang tercatat, *streak* aktif saat ini, dan *streak* terpanjang.
  - **Preferensi Aplikasi:** Mengatur pilihan tema (*Light/Dark Mode*), zona waktu (*timezone*), dan aktif/nonaktif notifikasi in-app.
  - **Keamanan Akun:** Fitur ganti password (`current_password` → `new_password`) dan tombol keluar (*Logout*).

### 4.2 Editor Catatan Harian
- **1 Halaman per Tanggal:** Setiap tanggal memiliki satu catatan harian (`YYYY-MM-DD`).
- **Penulisan Bebas:** Mendukung teks biasa, daftar poin (*bullet*), dan kotak centang (*checklist* yang bisa diklik langsung).
- **Auto-Save:** Menyimpan otomatis setelah pengguna berhenti mengetik ~600 ms, disertai indikator status (*"Menyimpan..."*, *"Tersimpan"*, atau *"Gagal menyimpan — coba lagi"*).
- **Ekstraksi Tagar Otomatis:** Kata dengan awalan `#` (contoh: `#makan`, `#kerja`, `#ide`) otomatis dikenali sebagai tag agar bisa diklik untuk menyaring catatan.

### 4.3 Mood & Streak
- **Mood Harian (Opsional):** 1 klik memilih perasaan hari ini (`happy`, `neutral`, `tired`, `stressed`, `sad`). Klik ulang ikon yang sama untuk menghapus mood.
- **Streak Otomatis:** Menghitung berapa hari berturut-turut pengguna memiliki catatan yang tidak kosong.
  - Jika hari ini belum menulis, *streak* tetap menampilkan hitungan sampai kemarin (belum hangus sebelum pergantian hari).
  - Jika kemarin tidak menulis, saat menulis hari ini *streak* mulai dari `1`.

### 4.4 Navigasi, Pencarian & Organisasi
- **Kalender Mini:** Menampilkan bulan aktif; tanggal yang berisi catatan diberi penanda titik atau ikon *mood* hari itu. Klik tanggal mana saja untuk membuka catatannya.
- **Pencarian Cepat:** Mencari kata kunci di seluruh catatan pengguna (misalnya *"50rb"*, *"ayam"*, *"dokter"*), menampilkan hasil terurut dari tanggal terbaru dengan cuplikan teks.
- **Filter Tagar:** Daftar tagar yang pernah dipakai pengguna; klik satu tagar untuk melihat semua tanggal yang memuat tagar tersebut.
- **Pin / Catatan Penting:** Tombol bintang/pin di tiap catatan untuk mengumpulkan hari-hari penting di satu daftar khusus.

### 4.5 Notifikasi In-App
- **Ikon Lonceng & Badge Unread:** Menampilkan jumlah notifikasi belum dibaca di header.
- **Jenis Notifikasi:**
  - **Pencapaian Streak (`streak_milestone`):** Apresiasi saat mencapai tonggak streak tertentu (misalnya 3, 7, 14, 30 hari berturut-turut).
  - **Pengingat Lembut (`daily_reminder`):** Pengingat di dalam aplikasi jika hari ini belum ada catatan.
  - **Sistem & Keamanan (`system`):** Pemberitahuan penting seperti perubahan password akun.
- **Aksi Notifikasi:** Melihat daftar notifikasi, menandai satu notifikasi sudah dibaca, menandai semua sudah dibaca (*Mark all as read*), menghapus notifikasi, dan menonaktifkan notifikasi dari menu Profil.

---

## 5. Alur Kerja Sistem (System Flow)

### 5.1 Alur Pengguna Utama

```mermaid
flowchart TD
    A["Buka Web Kala"] --> B{"Sudah Login?"}
    B -- "Belum" --> C["Halaman Login / Daftar"]
    C --> D["Masuk ke Catatan Hari Ini"]
    B -- "Sudah" --> D

    D --> E["Pengguna Beraktivitas"]
    E --> F["Ketik Catatan / Checklist / #tag"]
    E --> G["Pilih Mood (Opsional)"]
    E --> H["Klik Pin / Bintang"]
    E --> I["Pilih Tanggal di Kalender Mini"]
    E --> J["Cari Kata Kunci / Klik #tag"]

    F --> K["Debounce 600ms → Auto-Save API"]
    G --> K
    H --> K
    K --> L["Simpan DB, Ekstrak #tag, Hitung Streak"]
    L --> M["Update Status: Tersimpan & Badge Streak"]

    I --> N["Ambil Catatan Tanggal Terpilih"]
    J --> O["Tampilkan Daftar Hasil Filter"]
    O --> N
```

### 5.2 Alur Auto-Save (Frontend ↔ Backend)

```mermaid
sequenceDiagram
    actor User as Pengguna
    participant FE as React Frontend
    participant API as Go Backend API
    participant DB as Database

    User->>FE: Mengetik ("Siang makan ayam 50rb #makan")
    FE->>FE: Tampilkan status "Menyimpan..." & reset timer 600ms
    FE->>API: PUT /api/notes/2026-12-28 (content, mood, is_pinned)
    API->>API: Validasi input & ekstrak #tag dari content
    API->>DB: Upsert daily_notes & sinkronisasi tags
    API->>DB: Hitung current_streak pengguna
    DB-->>API: Data tersimpan + streak terbaru
    API-->>FE: 200 OK (note, tags, current_streak)
    FE->>User: Tampilkan "Tersimpan" & perbarui badge Streak
```

---

## 6. Kebutuhan Non-Fungsional

- **Kecepatan:** Respons API simpan dan baca catatan < 200 ms pada kondisi normal.
- **Keamanan:** Password di-hash menggunakan `bcrypt`/`argon2`, akses catatan divalidasi ketat berdasarkan `user_id` pemilik (mencegah IDOR), proteksi CORS & rate limiting pada endpoint auth.
- **Responsif:** Nyaman digunakan di layar desktop maupun browser HP (mobile-first untuk area menulis).
- **Zona Waktu:** Tanggal "Hari Ini" mengikuti timezone perangkat/pengguna agar pergantian hari tepat pukul 00:00 waktu setempat.
