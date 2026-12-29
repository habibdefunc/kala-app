# Desain Aplikasi (UI/UX Design Spec) — Kala

**Nama Aplikasi:** Kala  
**Arah Visual:** Editorial Neo-Brutalist di atas kertas hangat (*warm paper*), tegas, taktil, namun tetap nyaman untuk menulis harian.  
**Dokumen Terkait:** [PRD.md](./PRD.md) · [MVP.md](./MVP.md) · [SCHEMA.md](./SCHEMA.md)  

---

## 1. Filosofi Desain

**Kala** menggabungkan rasa buku catatan kertas cetak dengan karakter **Neo-Brutalist** yang tegas dalam satu tema tunggal (*single signature theme*):
- **Bukan putih polos:** Latar utama memakai *warm paper* (`#EDE9DF`) agar mata tidak silau saat membaca dan menulis lama.
- **Geometri tegas & taktil:** Garis tepi solid `2px`, sudut tajam (`3px` sampai `4px`), dan *hard offset shadow* (`2px` sampai `4px`) pada kartu utama serta tombol aktif yang memendek saat ditekan.
- **Identitas warna Kala (Go Blue):** Menggunakan aksen *Gopher Blue* (`#007391`) dengan highlight *Go Cyan* (`#00ADD8`) untuk penanda streak dan tanggal hari ini.

---

## 2. Sistem Warna (Color Palette)

### Tema Tunggal (*Warm Paper + Go Blue Neo-Brutalist*)
| Peran | Hex | Penggunaan |
|-------|-----|------------|
| Background Utama (`--kala-bg`) | `#EDE9DF` | Latar halaman utama (warm newsprint paper) |
| Surface (`--kala-surface`) | `#E2DDD0` | Toolbar editor, chip tagar, hover sekunder |
| Elevated Card (`--kala-elevated`) | `#F8F6F0` | Kartu catatan, kalender, form, dialog |
| Border & Shadow (`--kala-border`) | `#181614` | Garis tepi solid `2px` dan *hard offset shadow* |
| Teks Utama (`--kala-text`) | `#181614` | Judul tanggal & isi catatan |
| Teks Sekunder (`--kala-text-muted`) | `#524B42` | Label metadata, petunjuk, tanggal non-aktif |
| Aksen Utama (`--kala-accent`) | `#007391` | Tombol utama, tanggal terpilih, fokus input (*Go deep blue*) |
| Aksen Lembut (`--kala-accent-soft`) | `#CDEFF7` | Latar tab aktif, mood terpilih, notifikasi belum dibaca |
| Highlight (`--kala-highlight`) | `#00ADD8` | Badge streak dan penanda hari ini (*Go cyan*, teks `#10161A`) |

### Warna Indikator Mood
| Mood | Ikon | Warna Aksen |
|------|------|-------------|
| `happy` (Senang) | Smile | `#16794B` |
| `neutral` (Biasa) | Meh | `#524B42` |
| `tired` (Capek) | BatteryLow | `#4752B0` |
| `stressed` (Stres) | Flame | `#B8421B` |
| `sad` (Sedih) | CloudRain | `#245F8F` |

---

## 3. Tipografi & Jarak

- **Font Judul & UI:** `Plus Jakarta Sans` (bobot `400` sampai `800`) untuk keterbacaan tinggi dan judul editorial yang kuat.
- **Font Metadata & Tagar:** `IBM Plex Mono` (`500`, `600`) untuk label bagian, tanggal kalender, hitungan streak, `#tag`, dan petunjuk shortcut.
- **Lebar Area Menulis Optimal:** Maksimal `700px` di tengah layar desktop (*centered reading column*) supaya baris teks nyaman dibaca.

---

## 4. Wireframe / Tata Letak Layar

### 4.1 Tampilan Desktop (`>= 1024px`)

```text
+-----------------------------------------------------------------------------+
|  Kala                     [ 🔍 Cari catatan... (Ctrl+K) ] [🔔2] [🌙] [👤]   |
+---------------------------+-------------------------------------------------+
|                           |                                                 |
|  🔥 5 hari berturut-turut |   Senin, 28 Desember 2026             [⭐ Pin]  |
|  Terpanjang: 12 hari      |   Mood: [😄] [🙂] [😴] [😤] [😔]                |
|                           |   ────────────────────────────────────────────  |
|  <   Desember 2026   >    |                                                 |
|  S  S  R  K  J  S  M      |   • Pagi beres-beres dan lanjut ngoding         |
|        1  2  3  4  5      |   • Siang makan ayam bakar 50rb #makan          |
|  6  7  8  9 10 11 12      |   • Sore nongkrong sama teman #sosial           |
| 13 14 15 16 17 18 19      |                                                 |
| 20 21 22 23 24 25 26      |   [x] Beli galon                                |
| 27 [28•] 29 30 31         |   [ ] Rapihin meja kerja                        |
|                           |                                                 |
|  ───────────────────────  |                                                 |
|  📌 Pintasan              |                                                 |
|  • Hari Ini               |                                                 |
|  • ⭐ Catatan Penting (3) |                                                 |
|                           |                                                 |
|  🏷️ Tagar                 |                                                 |
|  #makan (12)  #kerja (8)  |                                                 |
|  #ide (5)     #sosial (3) |                                                 |
|                           |                        ✓ Tersimpan otomatis     |
+---------------------------+-------------------------------------------------+
```

### 4.2 Tampilan Mobile (`< 768px`)

```text
+------------------------------------+
| [☰]  Kala     [🔍] [🔥5] [🔔2] [🌙] |
+------------------------------------+
|  <   Senin, 28 Des 2026   >  [⭐]  |
|  Mood: [😄] [🙂] [😴] [😤] [😔]    |
+------------------------------------+
|                                    |
|  • Pagi beres-beres dan kerja      |
|  • Siang makan ayam 50rb #makan    |
|                                    |
|  [x] Beli galon                    |
|  [ ] Rapihin meja kerja            |
|                                    |
|                                    |
|                                    |
+------------------------------------+
| [• Daftar] [☑ Ceklis] [#]   ✓ Save |
+------------------------------------+
```

**Catatan Mobile:**
- Navigasi tanggal cepat memakai panah `<` (kemarin) dan `>` (besok), atau klik tombol `[☰]` untuk membuka **Drawer** berisi Kalender Mini, Streak detail, Catatan Penting, dan daftar Tagar.
- Toolbar mini di bagian bawah memudahkan pengguna HP menambahkan bullet, checklist, atau `#` tanpa repot mencari simbol di keyboard.

---

### 4.3 Halaman Profil (`/profile`)

Diakses melalui klik ikon `[👤]` di pojok kanan atas (Desktop) atau menu **Profil** di dalam Drawer `[☰]` (Mobile).

```text
+-------------------------------------------------------------------+
|  ← Kembali ke Catatan                                   [🌙]      |
+-------------------------------------------------------------------+
|                                                                   |
|    ( H )   Habib                                                  |
|            habib@example.com                                      |
|            Bergabung sejak Desember 2026                          |
|                                                                   |
|  +-----------------+  +-----------------+  +-----------------+    |
|  | 📝 Total Catatan |  | 🔥 Streak Aktif |  | 🏆 Terpanjang   |    |
|  |     42 hari     |  |     5 hari      |  |     12 hari     |    |
|  +-----------------+  +-----------------+  +-----------------+    |
|                                                                   |
|  ── Profil ─────────────────────────────────────────────────────  |
|  Nama          [ Habib                                        ]   |
|  Bio Singkat   [ Catat hal kecil setiap hari.                 ]   |
|                                                 [ Simpan Profil ] |
|                                                                   |
|  ── Preferensi ─────────────────────────────────────────────────  |
|  Tema            ( ) Terang   (•) Gelap                           |
|  Zona Waktu      [ Asia/Jakarta (WIB)                     ▼ ]     |
|  Notif In-App    [✓] Aktifkan notifikasi di dalam aplikasi        |
|                                                                   |
|  ── Keamanan ───────────────────────────────────────────────────  |
|  Password Lama [ ••••••••                                     ]   |
|  Password Baru [ ••••••••                                     ]   |
|                                               [ Ganti Password ]  |
|                                                                   |
|                                                     [ Keluar 🚪 ] |
+-------------------------------------------------------------------+
```

### 4.4 Panel Notifikasi In-App (Dropdown Desktop / Drawer Mobile)

Muncul saat pengguna mengklik ikon lonceng `[🔔]` di header.

```text
+----------------------------------------------------+
|  Notifikasi                [ Tandai semua dibaca ] |
+----------------------------------------------------+
|  ● 🔥 Streak 7 hari berturut-turut!                |
|    Mantap! Kamu konsisten mencatat seminggu penuh. |
|    2 menit lalu                              [ × ] |
|  ────────────────────────────────────────────────  |
|  ● ✍️ Pengingat hari ini                           |
|    Belum ada catatan hari ini. Tulis sebentar yuk! |
|    3 jam lalu                                [ × ] |
|  ────────────────────────────────────────────────  |
|    🔒 Password diperbarui                          |
|    Password akunmu berhasil diubah.                |
|    Kemarin                                   [ × ] |
+----------------------------------------------------+
```

*(Titik aksen `●` menandakan notifikasi belum dibaca; klik kartu notifikasi langsung menandainya sudah dibaca dan mengarahkan ke `action_url` jika tersedia.)*

---

## 5. Daftar Halaman (Screens)

1. **Halaman Login (`/login`)** — Form email & password yang ringkas di tengah layar dengan logo & tagline **Kala**.
2. **Halaman Daftar (`/register`)** — Form nama, email, dan password.
3. **Halaman Utama / Ruang Catatan (`/`)** — Langsung memuat catatan hari ini (`today`), bisa berpindah ke `/date/:YYYY-MM-DD`.
4. **Halaman Profil (`/profile`)** — Menu kelola akun (edit nama & bio), ringkasan statistik pribadi, pengaturan tema, zona waktu & notifikasi in-app, ganti password, dan tombol keluar (*logout*).
5. **Panel Notifikasi In-App** — Dropdown/panel dari ikon `[🔔]` untuk melihat notifikasi streak, pengingat harian lembut, dan info sistem.
6. **Panel / Modal Hasil Pencarian & Filter** — Muncul saat pengguna mengetik di kotak pencarian, mengklik `#tag`, atau membuka *Catatan Penting*. Menampilkan daftar kartu ringkas berisi: Tanggal, ikon Mood, cuplikan 2 baris catatan (dengan highlight kata kunci), dan klik langsung membuka catatan tersebut.

---

## 6. Detail Interaksi & Micro-UX

- **Indikator Auto-Save:**
  - Saat mengetik: `Menyimpan...` (teks abu-abu halus).
  - Setelah tersimpan: `✓ Tersimpan` (hilang perlahan atau tetap tenang di pojok kanan bawah).
  - Jika offline / gagal: `Gagal menyimpan` + tombol `Coba lagi` (teks tetap aman di memori lokal sementara).
- **Interaksi Mood:**
  - Ikon mood yang belum dipilih tampil transparan/redup; saat dipilih menjadi penuh warna dengan latar pil lembut.
- **Shortcut Keyboard (Desktop):**
  - `Ctrl + K` / `Cmd + K`: Fokus ke kotak pencarian cepat.
  - `Alt + ←` / `Alt + →`: Pindah ke hari sebelumnya / berikutnya.
- **Empty State (Tanggal Kosong):**
  - Menampilkan placeholder hangat di area editor, misalnya: *"Ada cerita apa hari ini? Tulis bebas aja..."* — tanpa tombol "Buat Catatan Baru" yang memperlambat aksi.
