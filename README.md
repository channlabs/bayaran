# Bayaran — Aplikasi Web Pembayaran Tagihan Multi-Layanan & Pengisian Pulsa

**Bayaran** adalah aplikasi web frontend (*client-side*) yang mensimulasikan proses pembayaran berbagai tagihan rutin masyarakat Indonesia, cicilan biaya kuliah (SPP), serta pengisian pulsa dan paket data. Seluruh data dan riwayat transaksi disimpan secara lokal di browser menggunakan `localStorage` tanpa memerlukan backend server.

---

## Screenshot Aplikasi

### Tampilan Desktop
![Tampilan Desktop Bayaran](assets/screenshot-desktop.png)

### Tampilan Mobile
![Tampilan Mobile Bayaran](assets/screenshot-mobile.png)

---

## Fitur yang Diimplementasikan

### 1. Halaman / Section Utama (SPA Navigation)
- **Dashboard / Beranda**: Ringkasan saldo simulasi (+ tombol *Top Up Simulasi*), *quick access* kategori layanan, promo banner, dan 3 transaksi terakhir.
- **Bayar Tagihan Umum**: Pembayaran Listrik (PLN), PDAM, Internet, dan Seminar/Event dengan validasi input, *skeleton loading*, detail tagihan (pokok, denda, admin, jatuh tempo), dan tombol *helper* ID simulasi.
- **Biaya Kuliah / SPP (Fitur Unggulan)**:
  - **Cari via NIM (12 digit)**: Menampilkan daftar cicilan semester (6–7 item) lengkap dengan status `Lunas`/`Belum Lunas` dan *checkbox* multi-pilih dengan kalkulasi total otomatis.
  - **Cari via No. Tagihan**: Mendukung pengecekan kode tagihan spesifik (contoh: `986248962486438` untuk Tagihan UTS Semester 20252).
  - Status tagihan otomatis berubah menjadi **Lunas** dan tersimpan di `localStorage` setelah dibayar.
- **Isi Pulsa & Paket Data**:
  - 6 Operator (Telkomsel, XL Axiata, Indosat Ooredoo, Tri, Smartfren, Axis) dengan **deteksi operator otomatis** berdasarkan prefix nomor HP (`08xx`).
  - Pilihan nominal pulsa (`Rp10.000` – `Rp200.000` + nominal *custom*) dan paket data populer per operator.
  - Preview detail pembelian sebelum membayar.
- **Riwayat Transaksi**: Tabel (desktop) & card list (mobile) dari `localStorage`, filter kategori, pencarian teks, grafik statistik pengeluaran (`Chart.js`), serta tombol **Lihat Struk**.

### 2. Alur Pembayaran & Fitur Pendukung
- **3 Metode Pembayaran Wajib**:
  1. **Virtual Account** (BCA, BNI, Mandiri, BRI) dengan nomor VA simulasi + tombol salin.
  2. **QRIS** dengan QR Code dinamis (`QRCode.js`) + *countdown timer* 5 menit.
  3. **Bayar di Teller / Kasir** dengan kode pembayaran unik + daftar lokasi mitra.
- **Bukti Pembayaran / Struk**: Modal konfirmasi dengan dukungan **Cetak Struk** (`window.print()` + `@media print`) dan **Unduh PDF** (`jsPDF`).
- **Fitur Tambahan**: Dark/Light Mode toggle, Modal Profil Pengguna (simulasi & *Reset Data Demo*), Modal Bantuan/FAQ, serta *Toast Notification*.

---

## Cara Menjalankan Aplikasi

Aplikasi ini menggunakan HTML5, CSS3/Tailwind CDN, dan Vanilla JavaScript tanpa proses *build*.

1. **Buka Langsung di Browser**:
   - Buka file `index.html` langsung di browser modern (Chrome, Edge, Firefox) dengan klik ganda atau *drag-and-drop*.
2. **Menggunakan Live Server (Opsional / Disarankan)**:
   - Buka folder proyek di VS Code, klik kanan pada `index.html`, lalu pilih **Open with Live Server**.
   - Atau jalankan server lokal Python:
     ```bash
     python -m http.server 8080
     ```
     Lalu buka `http://localhost:8080` di browser.

> **Catatan**: Koneksi internet diperlukan saat pertama kali memuat library CDN (Tailwind CSS, Font Awesome, QRCode.js, jsPDF, Chart.js).

---

## Daftar ID & NIM Simulasi untuk Pengujian

| Layanan | ID / Kode Simulasi |
| :--- | :--- |
| **Listrik PLN** | `123456789012`, `512345678901`, `523456789012`, `534567890123`, `545678901234` |
| **PDAM** | `8001234567`, `8002345678`, `8003456789` |
| **Internet** | `142000991122`, `152000882233`, `162000773344` |
| **Seminar / Event** | `SEMNAS2026A`, `TECHFEST01`, `WORKSHOP99` |
| **NIM (SPP)** | `202310001001`, `202310001002`, `202410002005` |
| **No. Tagihan SPP** | `986248962486438`, `986248962486501`, `986248962486999` |
| **Pulsa / Paket Data** | Nomor HP Indonesia 10–13 digit awalan `08` (misal `081234567890` untuk Telkomsel, `081712345678` untuk XL) |
