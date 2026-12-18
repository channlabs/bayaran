/**
 * BayarKita - Unified Payment Flow & Receipt Module
 * Menangani pemilihan 3 metode pembayaran (VA, QRIS + timer 5 menit, Teller),
 * loading state, penyimpanan transaksi, cetak struk (window.print), & export PDF (jsPDF).
 */

const PaymentModal = {
  currentPayload: null,
  selectedMethod: "va", // 'va' | 'qris' | 'teller'
  selectedBankId: "bca",
  qrisTimerInterval: null,
  qrisSecondsLeft: 300,
  onSuccessCallback: null,

  /** Buka modal pembayaran dengan payload tagihan */
  open(payload, onSuccess) {
    this.currentPayload = payload;
    this.selectedMethod = "va";
    this.selectedBankId = "bca";
    this.onSuccessCallback = onSuccess || null;
    this.clearQrisTimer();

    const modal = document.getElementById("payment-modal");
    const content = document.getElementById("payment-modal-body");
    if (!modal || !content) return;

    this.renderPaymentStep();
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.classList.add("overflow-hidden");
  },

  /** Buka langsung modal struk dari Riwayat Transaksi */
  openReceipt(trx) {
    this.clearQrisTimer();
    const modal = document.getElementById("payment-modal");
    if (!modal) return;
    this.renderReceiptStep(trx);
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.classList.add("overflow-hidden");
  },

  close() {
    this.clearQrisTimer();
    const modal = document.getElementById("payment-modal");
    if (!modal) return;
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.body.classList.remove("overflow-hidden");
  },

  clearQrisTimer() {
    if (this.qrisTimerInterval) {
      clearInterval(this.qrisTimerInterval);
      this.qrisTimerInterval = null;
    }
  },

  renderPaymentStep() {
    const p = this.currentPayload;
    const content = document.getElementById("payment-modal-body");
    const total = (p.amount || 0) + (p.penalty || 0) + (p.admin || 0);

    content.innerHTML = `
      <div class="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700">
        <div>
          <span class="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Konfirmasi Pembayaran</span>
          <h3 class="text-lg font-bold text-slate-900 dark:text-white">${Utils.escapeHtml(p.title)}</h3>
        </div>
        <button type="button" id="pm-close-btn" aria-label="Tutup modal" class="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800">
          <i class="fa-solid fa-xmark text-lg"></i>
        </button>
      </div>

      <!-- Ringkasan Tagihan -->
      <div class="mt-4 bg-slate-50 dark:bg-slate-800/70 rounded-xl p-4 border border-slate-200 dark:border-slate-700 space-y-2 text-sm">
        <div class="flex justify-between">
          <span class="text-slate-500 dark:text-slate-400">Kategori</span>
          <span class="font-medium text-slate-800 dark:text-slate-200">${Utils.escapeHtml(p.category)}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-slate-500 dark:text-slate-400">No. Pelanggan / Tujuan</span>
          <span class="font-mono font-semibold text-slate-800 dark:text-slate-200">${Utils.escapeHtml(p.target)}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-slate-500 dark:text-slate-400">Nominal Tagihan</span>
          <span class="text-slate-800 dark:text-slate-200">${Utils.formatRupiah(p.amount)}</span>
        </div>
        ${
          p.penalty > 0
            ? `<div class="flex justify-between text-rose-600 dark:text-rose-400">
                <span>Denda Keterlambatan</span>
                <span>${Utils.formatRupiah(p.penalty)}</span>
              </div>`
            : ""
        }
        <div class="flex justify-between">
          <span class="text-slate-500 dark:text-slate-400">Biaya Admin</span>
          <span class="text-slate-800 dark:text-slate-200">${Utils.formatRupiah(p.admin || 0)}</span>
        </div>
        <div class="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <span class="font-semibold text-slate-900 dark:text-white">Total Pembayaran</span>
          <span class="text-lg font-bold text-indigo-600 dark:text-indigo-400">${Utils.formatRupiah(total)}</span>
        </div>
      </div>

      <!-- Pilihan 3 Metode Pembayaran -->
      <div class="mt-5">
        <label class="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2.5">Pilih Metode Pembayaran</label>
        <div class="grid grid-cols-3 gap-2" role="tablist">
          <button type="button" data-method="va" class="pm-method-btn flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition ${
            this.selectedMethod === "va"
              ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300"
              : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          }">
            <i class="fa-solid fa-building-columns text-base mb-1"></i>
            <span>Virtual Account</span>
          </button>
          <button type="button" data-method="qris" class="pm-method-btn flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition ${
            this.selectedMethod === "qris"
              ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300"
              : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          }">
            <i class="fa-solid fa-qrcode text-base mb-1"></i>
            <span>QRIS</span>
          </button>
          <button type="button" data-method="teller" class="pm-method-btn flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition ${
            this.selectedMethod === "teller"
              ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300"
              : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          }">
            <i class="fa-solid fa-store text-base mb-1"></i>
            <span>Teller / Kasir</span>
          </button>
        </div>
      </div>

      <!-- Detail Metode Pembayaran -->
      <div id="pm-method-detail" class="mt-4"></div>

      <!-- Tombol Eksekusi -->
      <div class="mt-6 flex gap-3">
        <button type="button" id="pm-cancel-btn" class="w-1/3 h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition">
          Batal
        </button>
        <button type="button" id="pm-pay-btn" class="w-2/3 h-10 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 transition">
          <i class="fa-solid fa-shield-check"></i>
          <span>Bayar Sekarang</span>
        </button>
      </div>
    `;

    document.getElementById("pm-close-btn").addEventListener("click", () => this.close());
    document.getElementById("pm-cancel-btn").addEventListener("click", () => this.close());

    content.querySelectorAll(".pm-method-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.selectedMethod = btn.dataset.method;
        this.clearQrisTimer();
        this.renderPaymentStep();
      });
    });

    this.renderMethodDetail(total);

    document.getElementById("pm-pay-btn").addEventListener("click", () => {
      this.processPayment(total);
    });
  },

  renderMethodDetail(total) {
    const container = document.getElementById("pm-method-detail");
    const p = this.currentPayload;

    if (this.selectedMethod === "va") {
      const bank = VA_BANKS.find((b) => b.id === this.selectedBankId) || VA_BANKS[0];
      const vaNumber = Utils.generateVA(bank.code, p.target);

      container.innerHTML = `
        <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-3">
          <div>
            <label for="pm-bank-select" class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Pilih Bank Virtual Account</label>
            <select id="pm-bank-select" class="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-800 dark:text-slate-100">
              ${VA_BANKS.map(
                (b) => `<option value="${b.id}" ${b.id === this.selectedBankId ? "selected" : ""}>${b.name}</option>`
              ).join("")}
            </select>
          </div>
          <div class="flex items-center justify-between bg-slate-50 dark:bg-slate-800 p-3 rounded-lg">
            <div>
              <p class="text-xs text-slate-500 dark:text-slate-400">Nomor Virtual Account</p>
              <p class="font-mono text-base font-bold tracking-wider text-slate-900 dark:text-white">${vaNumber}</p>
            </div>
            <button type="button" id="pm-copy-va" class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-100 text-indigo-700 hover:bg-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-300 transition">
              <i class="fa-regular fa-copy mr-1"></i>Salin
            </button>
          </div>
          <ol class="text-xs text-slate-500 dark:text-slate-400 list-decimal list-inside space-y-1">
            <li>Buka aplikasi Mobile Banking / ATM ${bank.name.split(" ")[0]}.</li>
            <li>Pilih menu <strong>Transfer &gt; Virtual Account</strong>.</li>
            <li>Masukkan nomor VA di atas dan pastikan nominal ${Utils.formatRupiah(total)} sesuai.</li>
          </ol>
        </div>
      `;

      document.getElementById("pm-bank-select").addEventListener("change", (e) => {
        this.selectedBankId = e.target.value;
        this.renderMethodDetail(total);
      });

      document.getElementById("pm-copy-va").addEventListener("click", () => {
        navigator.clipboard?.writeText(vaNumber);
        App.showToast(`Nomor VA ${vaNumber} berhasil disalin!`, "info");
      });
    } else if (this.selectedMethod === "qris") {
      this.qrisSecondsLeft = 300;
      container.innerHTML = `
        <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col items-center text-center space-y-3">
          <div class="flex items-center justify-between w-full text-xs">
            <span class="font-bold text-slate-700 dark:text-slate-200">QRIS Nasional (Simulasi)</span>
            <span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 font-mono font-semibold">
              <i class="fa-regular fa-clock mr-1"></i><span id="qris-timer">05:00</span>
            </span>
          </div>
          <div id="qris-canvas-wrap" class="p-3 bg-white rounded-xl border border-slate-200 shadow-sm"></div>
          <p class="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
            Scan QR Code di atas menggunakan aplikasi e-Wallet (Dana, GoPay, OVO, ShopeePay) atau Mobile Banking, lalu klik <strong>Bayar Sekarang</strong>.
          </p>
        </div>
      `;

      const qrWrap = document.getElementById("qris-canvas-wrap");
      if (typeof QRCode !== "undefined") {
        new QRCode(qrWrap, {
          text: `BAYARKITA|${p.category}|${p.target}|${total}|${Date.now()}`,
          width: 148,
          height: 148,
          colorDark: "#0f172a",
          colorLight: "#ffffff",
        });
      } else {
        qrWrap.innerHTML = `<div class="w-36 h-36 flex items-center justify-center bg-slate-100 text-slate-500 text-xs rounded">QRIS Simulasi</div>`;
      }

      this.qrisTimerInterval = setInterval(() => {
        this.qrisSecondsLeft -= 1;
        const timerEl = document.getElementById("qris-timer");
        if (!timerEl) {
          this.clearQrisTimer();
          return;
        }
        if (this.qrisSecondsLeft <= 0) {
          this.clearQrisTimer();
          timerEl.textContent = "Kedaluwarsa";
          return;
        }
        const m = String(Math.floor(this.qrisSecondsLeft / 60)).padStart(2, "0");
        const s = String(this.qrisSecondsLeft % 60).padStart(2, "0");
        timerEl.textContent = `${m}:${s}`;
      }, 1000);
    } else if (this.selectedMethod === "teller") {
      const tellerCode = Utils.generateTellerCode();
      container.innerHTML = `
        <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-3">
          <div class="flex items-center justify-between bg-slate-50 dark:bg-slate-800 p-3 rounded-lg">
            <div>
              <p class="text-xs text-slate-500 dark:text-slate-400">Kode Pembayaran Kasir / Teller</p>
              <p class="font-mono text-base font-bold tracking-wider text-slate-900 dark:text-white">${tellerCode}</p>
            </div>
            <button type="button" id="pm-copy-teller" class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-100 text-indigo-700 hover:bg-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-300 transition">
              <i class="fa-regular fa-copy mr-1"></i>Salin
            </button>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Lokasi Mitra Pembayaran:</p>
            <ul class="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
              ${TELLER_LOCATIONS.map(
                (loc) =>
                  `<li class="flex items-start gap-2"><i class="fa-solid fa-location-dot text-indigo-600 mt-0.5"></i><span><strong class="text-slate-700 dark:text-slate-200">${loc.name}</strong> — ${loc.address}</span></li>`
              ).join("")}
            </ul>
          </div>
        </div>
      `;

      document.getElementById("pm-copy-teller").addEventListener("click", () => {
        navigator.clipboard?.writeText(tellerCode);
        App.showToast(`Kode pembayaran ${tellerCode} disalin!`, "info");
      });
    }
  },

  processPayment(total) {
    const payBtn = document.getElementById("pm-pay-btn");
    const cancelBtn = document.getElementById("pm-cancel-btn");
    if (!payBtn) return;

    payBtn.disabled = true;
    cancelBtn.disabled = true;
    payBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i><span>Memproses pembayaran...</span>`;

    setTimeout(() => {
      this.clearQrisTimer();

      const p = this.currentPayload;
      let methodLabel = "QRIS";
      if (this.selectedMethod === "va") {
        const bank = VA_BANKS.find((b) => b.id === this.selectedBankId) || VA_BANKS[0];
        methodLabel = `Virtual Account (${bank.name.split(" ")[0]})`;
      } else if (this.selectedMethod === "teller") {
        methodLabel = "Teller / Kasir Mitra";
      }

      const trx = {
        id: Utils.generateTrxId(),
        date: new Date().toISOString(),
        category: p.category,
        title: p.title,
        target: p.target,
        amount: (p.amount || 0) + (p.penalty || 0),
        admin: p.admin || 0,
        total: total,
        method: methodLabel,
        status: "Berhasil",
        meta: p.meta || {},
      };

      // Update state & localStorage
      if (App.state.balance >= total) {
        App.state.balance -= total;
      }
      Storage.addTransaction(App.state, trx);

      if (p.sppItemIds && p.sppItemIds.length > 0) {
        Storage.markSppPaid(App.state, p.sppItemIds, []);
      }
      if (p.sppBillCodes && p.sppBillCodes.length > 0) {
        Storage.markSppPaid(App.state, [], p.sppBillCodes);
      }

      App.showToast("Pembayaran berhasil diproses!", "success");
      this.renderReceiptStep(trx);

      if (typeof this.onSuccessCallback === "function") {
        this.onSuccessCallback(trx);
      }
      App.refreshHeaderAndDashboard();
    }, 950);
  },

  renderReceiptStep(trx) {
    const content = document.getElementById("payment-modal-body");
    content.innerHTML = `
      <div id="receipt-printable" class="space-y-4">
        <div class="text-center space-y-1.5">
          <div class="w-12 h-12 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-2xl no-print">
            <i class="fa-solid fa-circle-check"></i>
          </div>
          <p class="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">BayarKita • Bukti Pembayaran</p>
          <h3 class="text-xl font-extrabold text-slate-900 dark:text-white">Transaksi Berhasil</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400">${Utils.formatDate(trx.date)}</p>
        </div>

        <div class="receipt-divider my-3"></div>

        <div class="space-y-2.5 text-sm">
          <div class="flex justify-between">
            <span class="text-slate-500 dark:text-slate-400">ID Transaksi</span>
            <span class="font-mono font-semibold text-slate-900 dark:text-white">${Utils.escapeHtml(trx.id)}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500 dark:text-slate-400">Layanan</span>
            <span class="font-medium text-slate-800 dark:text-slate-200">${Utils.escapeHtml(trx.category)}</span>
          </div>
          <div class="flex justify-between gap-4">
            <span class="text-slate-500 dark:text-slate-400 shrink-0">Keterangan</span>
            <span class="font-medium text-right text-slate-800 dark:text-slate-200">${Utils.escapeHtml(trx.title)}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500 dark:text-slate-400">No. Tujuan / ID</span>
            <span class="font-mono text-slate-800 dark:text-slate-200">${Utils.escapeHtml(trx.target)}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500 dark:text-slate-400">Metode Bayar</span>
            <span class="text-slate-800 dark:text-slate-200">${Utils.escapeHtml(trx.method)}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500 dark:text-slate-400">Nominal</span>
            <span class="text-slate-800 dark:text-slate-200">${Utils.formatRupiah(trx.amount)}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500 dark:text-slate-400">Biaya Admin</span>
            <span class="text-slate-800 dark:text-slate-200">${Utils.formatRupiah(trx.admin)}</span>
          </div>
        </div>

        <div class="receipt-divider my-3"></div>

        <div class="flex justify-between items-center">
          <span class="font-bold text-slate-900 dark:text-white">Total Dibayar</span>
          <span class="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">${Utils.formatRupiah(trx.total)}</span>
        </div>

        <p class="text-xs text-center text-slate-400 pt-2">
          Struk ini adalah bukti transaksi simulasi resmi dari aplikasi BayarKita.
        </p>
      </div>

      <div class="mt-6 grid grid-cols-3 gap-2 no-print">
        <button type="button" id="rcpt-print-btn" class="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 transition">
          <i class="fa-solid fa-print"></i><span>Cetak</span>
        </button>
        <button type="button" id="rcpt-pdf-btn" class="h-9 px-3 rounded-lg bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition">
          <i class="fa-solid fa-file-pdf"></i><span>Unduh PDF</span>
        </button>
        <button type="button" id="rcpt-done-btn" class="h-9 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition">
          <i class="fa-solid fa-check"></i><span>Selesai</span>
        </button>
      </div>
    `;

    document.getElementById("rcpt-print-btn").addEventListener("click", () => {
      window.print();
    });

    document.getElementById("rcpt-pdf-btn").addEventListener("click", () => {
      this.downloadPdf(trx);
    });

    document.getElementById("rcpt-done-btn").addEventListener("click", () => {
      this.close();
    });
  },

  downloadPdf(trx) {
    if (typeof window.jspdf === "undefined" || !window.jspdf.jsPDF) {
      App.showToast("Library jsPDF belum termuat. Gunakan tombol Cetak untuk simpan PDF.", "error");
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a5" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(15, 118, 110);
    doc.text("BayarKita", 14, 18);

    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("BUKTI PEMBAYARAN RESMI (SIMULASI)", 14, 26);

    doc.setDrawColor(203, 213, 225);
    doc.line(14, 30, 134, 30);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const rows = [
      ["ID Transaksi", trx.id],
      ["Tanggal", Utils.formatDate(trx.date)],
      ["Layanan", trx.category],
      ["Keterangan", trx.title],
      ["No. Tujuan / ID", trx.target],
      ["Metode Bayar", trx.method],
      ["Nominal", Utils.formatRupiah(trx.amount)],
      ["Biaya Admin", Utils.formatRupiah(trx.admin)],
      ["Status", trx.status],
    ];

    let y = 38;
    rows.forEach(([label, val]) => {
      doc.setTextColor(100, 116, 139);
      doc.text(label, 14, y);
      doc.setTextColor(15, 23, 42);
      const wrapped = doc.splitTextToSize(String(val), 75);
      doc.text(wrapped, 60, y);
      y += wrapped.length * 6 + 2;
    });

    doc.line(14, y, 134, y);
    y += 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Total Dibayar", 14, y);
    doc.setTextColor(15, 118, 110);
    doc.text(Utils.formatRupiah(trx.total), 60, y);

    doc.save(`Struk-${trx.id}.pdf`);
    App.showToast("Struk PDF berhasil diunduh!", "success");
  },
};
