/**
 * BayarKita - Utility & Validation Helpers
 */

const Utils = {
  /** Format angka ke Rupiah Indonesia */
  formatRupiah(amount) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  },

  /** Format ISO date string ke tanggal lokal Indonesia */
  formatDate(isoString) {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  },

  /** Generate ID Transaksi unik */
  generateTrxId() {
    const now = new Date();
    const ymd =
      now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, "0") +
      String(now.getDate()).padStart(2, "0");
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `TRX-${ymd}-${rand}`;
  },

  /** Generate nomor Virtual Account simulasi */
  generateVA(bankCode, target) {
    const suffix = String(target || "12345678")
      .replace(/\D/g, "")
      .slice(-8)
      .padStart(8, "0");
    return `${bankCode}${suffix}`;
  },

  /** Generate kode bayar Teller/Kasir simulasi */
  generateTellerCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "BK-";
    for (let i = 0; i < 10; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  },

  /** Validasi input nomor pelanggan umum */
  validateBillInput(category, value) {
    const trimmed = value.trim();
    if (!trimmed) {
      return "Nomor pelanggan / referensi wajib diisi.";
    }
    if (category === "seminar") {
      if (!/^[A-Za-z0-9]{6,15}$/.test(trimmed)) {
        return "Kode Seminar harus 6–15 karakter alfanumerik (tanpa spasi/simbol).";
      }
      return null;
    }
    if (!/^\d{8,12}$/.test(trimmed)) {
      return "Nomor pelanggan harus berupa 8–12 digit angka.";
    }
    return null;
  },

  /** Validasi NIM (12 digit angka) */
  validateNim(nim) {
    const trimmed = nim.trim();
    if (!trimmed) return "NIM wajib diisi.";
    if (!/^\d{12}$/.test(trimmed)) {
      return "Format NIM tidak valid. Masukkan tepat 12 digit angka (contoh: 202310001001).";
    }
    return null;
  },

  /** Validasi Nomor HP Indonesia (10-13 digit, mulai 08) */
  validatePhone(phone) {
    const trimmed = phone.trim();
    if (!trimmed) return "Nomor HP wajib diisi.";
    if (!/^08\d{8,11}$/.test(trimmed)) {
      return "Nomor HP harus diawali '08' dan terdiri dari 10–13 digit angka.";
    }
    return null;
  },

  /** Deteksi provider otomatis dari 4 digit prefix */
  detectProvider(phone) {
    const prefix = phone.trim().slice(0, 4);
    if (prefix.length < 4) return null;
    return PROVIDERS.find((p) => p.prefixes.includes(prefix)) || null;
  },

  /** Escape HTML untuk mencegah XSS saat render template literal */
  escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  },
};
