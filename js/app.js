/**
 * BayarKita - Main SPA Controller
 * Mengelola navigasi SPA, tema, toast notification, dan interaksi seluruh view.
 */

const App = {
  state: null,
  currentView: "dashboard",
  currentBillCategory: "pln",
  currentSppStudent: null,
  pulsaState: {
    phone: "",
    providerId: "telkomsel",
    mode: "pulsa", // 'pulsa' | 'data'
    selectedPulsa: PULSA_NOMINALS[2], // Rp50.000 default
    selectedDataPkg: null,
  },
  expenseChart: null,

  init() {
    this.state = Storage.load();
    this.applyTheme(this.state.theme);
    this.bindGlobalEvents();
    this.bindBillEvents();
    this.bindSppEvents();
    this.bindPulsaEvents();
    this.bindHistoryEvents();
    this.renderFaq();
    this.refreshHeaderAndDashboard();
    this.navigate("dashboard");
  },

  /* ==================== THEME & NAVIGATION ==================== */
  applyTheme(theme) {
    const html = document.documentElement;
    const icon = document.getElementById("theme-icon");
    if (theme === "dark") {
      html.classList.add("dark");
      if (icon) icon.className = "fa-solid fa-sun text-lg";
    } else {
      html.classList.remove("dark");
      if (icon) icon.className = "fa-solid fa-moon text-lg";
    }
  },

  navigate(viewName) {
    this.currentView = viewName;
    document.querySelectorAll(".view-section").forEach((sec) => sec.classList.add("hidden"));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.remove("hidden");

    // Update desktop nav active state
    document.querySelectorAll(".nav-link").forEach((btn) => {
      const active = btn.dataset.nav === viewName;
      btn.className = active
        ? "nav-link px-3.5 py-2 rounded-xl text-sm font-semibold transition bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300"
        : "nav-link px-3.5 py-2 rounded-xl text-sm font-semibold transition text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800";
    });

    // Update mobile nav active state
    document.querySelectorAll(".mob-nav-link").forEach((btn) => {
      const active = btn.dataset.nav === viewName;
      btn.className = active
        ? "mob-nav-link flex flex-col items-center justify-center w-full py-1 text-xs font-bold text-indigo-600 dark:text-indigo-400"
        : "mob-nav-link flex flex-col items-center justify-center w-full py-1 text-xs font-semibold text-slate-500 dark:text-slate-400";
    });

    if (viewName === "history") {
      this.renderHistory();
    } else if (viewName === "pulsa") {
      this.renderPulsaProviders();
      this.renderPulsaProducts();
      this.updatePulsaPreview();
    } else if (viewName === "bills") {
      this.switchBillCategory(this.currentBillCategory);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  bindGlobalEvents() {
    // Nav clicks
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        this.navigate(el.dataset.nav);
      });
    });

    // Quick access bills from dashboard
    document.querySelectorAll("[data-quick-bill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.currentBillCategory = btn.dataset.quickBill;
        this.navigate("bills");
      });
    });

    // Theme toggle
    document.getElementById("btn-theme-toggle").addEventListener("click", () => {
      this.state.theme = this.state.theme === "dark" ? "light" : "dark";
      Storage.save(this.state);
      this.applyTheme(this.state.theme);
      if (this.currentView === "history") this.renderChart();
    });

    // Top-up simulasi
    document.getElementById("btn-topup-sim").addEventListener("click", () => {
      this.state.balance += 1000000;
      Storage.save(this.state);
      this.refreshHeaderAndDashboard();
      this.showToast("Saldo simulasi berhasil ditambah Rp1.000.000!", "success");
    });

    // Profile modal
    const profModal = document.getElementById("profile-modal");
    document.getElementById("btn-profile-modal").addEventListener("click", () => {
      document.getElementById("prof-name").value = this.state.userProfile.name;
      document.getElementById("prof-email").value = this.state.userProfile.email;
      document.getElementById("prof-nim").value = this.state.userProfile.defaultNim || "";
      profModal.classList.remove("hidden");
      profModal.classList.add("flex");
    });
    document.getElementById("prof-close-btn").addEventListener("click", () => {
      profModal.classList.add("hidden");
      profModal.classList.remove("flex");
    });
    document.getElementById("profile-form").addEventListener("submit", (e) => {
      e.preventDefault();
      this.state.userProfile.name = document.getElementById("prof-name").value.trim() || "Mahasiswa BayarKita";
      this.state.userProfile.email = document.getElementById("prof-email").value.trim() || "mahasiswa@bayarkita.id";
      this.state.userProfile.defaultNim = document.getElementById("prof-nim").value.trim();
      Storage.save(this.state);
      this.refreshHeaderAndDashboard();
      profModal.classList.add("hidden");
      profModal.classList.remove("flex");
      this.showToast("Profil berhasil diperbarui!", "success");
    });
    document.getElementById("prof-reset-btn").addEventListener("click", () => {
      this.state = Storage.reset();
      this.applyTheme(this.state.theme);
      this.refreshHeaderAndDashboard();
      profModal.classList.add("hidden");
      profModal.classList.remove("flex");
      this.showToast("Data demo telah direset ke kondisi awal.", "info");
      this.navigate("dashboard");
    });

    // FAQ modal
    const faqModal = document.getElementById("faq-modal");
    document.getElementById("btn-faq-modal").addEventListener("click", () => {
      faqModal.classList.remove("hidden");
      faqModal.classList.add("flex");
    });
    document.getElementById("faq-close-btn").addEventListener("click", () => {
      faqModal.classList.add("hidden");
      faqModal.classList.remove("flex");
    });

    // Escape key closes open modals
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        PaymentModal.close();
        profModal.classList.add("hidden");
        profModal.classList.remove("flex");
        faqModal.classList.add("hidden");
        faqModal.classList.remove("flex");
      }
    });
  },

  refreshHeaderAndDashboard() {
    const name = this.state.userProfile.name || "Mahasiswa";
    document.getElementById("header-username").textContent = name;
    document.getElementById("header-avatar").textContent = name.charAt(0).toUpperCase();
    document.getElementById("dash-balance").textContent = Utils.formatRupiah(this.state.balance);

    // Recent 3 transactions (table on desktop, list on mobile)
    const tbody = document.getElementById("dash-recent-tbody");
    const mobList = document.getElementById("dash-recent-mobile");
    const recent = this.state.transactions.slice(0, 3);

    if (recent.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="px-6 py-8 text-center text-xs text-slate-500 dark:text-zinc-400">Belum ada transaksi.</td></tr>`;
      mobList.innerHTML = `<p class="p-6 text-center text-xs text-slate-500 dark:text-zinc-400">Belum ada transaksi.</p>`;
      return;
    }

    tbody.innerHTML = recent.map((t) => this.renderTransactionRow(t)).join("");
    mobList.innerHTML = recent.map((t) => this.renderTransactionMobileCard(t)).join("");

    document.querySelectorAll("#view-dashboard [data-view-trx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const trx = this.state.transactions.find((x) => x.id === btn.dataset.viewTrx);
        if (trx) PaymentModal.openReceipt(trx);
      });
    });
  },

  renderTransactionRow(t) {
    return `
      <tr class="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
        <td class="pl-6 pr-4 py-3.5 whitespace-nowrap">
          <p class="font-mono text-xs tabular-nums text-slate-900 dark:text-white">${Utils.escapeHtml(t.id)}</p>
          <p class="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">${Utils.formatDate(t.date)}</p>
        </td>
        <td class="px-4 py-3.5">
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs bg-indigo-50 text-indigo-700 border border-indigo-200/60 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20 whitespace-nowrap">${Utils.escapeHtml(t.category)}</span>
            <span class="text-sm text-slate-800 dark:text-zinc-200 truncate max-w-[240px]">${Utils.escapeHtml(t.title)}</span>
          </div>
        </td>
        <td class="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-600 dark:text-zinc-400 whitespace-nowrap">${Utils.escapeHtml(t.target)}</td>
        <td class="px-4 py-3.5 text-xs text-slate-600 dark:text-zinc-300 whitespace-nowrap">${Utils.escapeHtml(t.method)}</td>
        <td class="px-4 py-3.5 text-right text-sm tabular-nums text-slate-900 dark:text-white whitespace-nowrap">${Utils.formatRupiah(t.total)}</td>
        <td class="pl-4 pr-6 py-3.5 text-right whitespace-nowrap">
          <button type="button" data-view-trx="${t.id}" class="h-8 px-2.5 rounded-md border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-zinc-200 text-xs transition">
            Lihat Struk
          </button>
        </td>
      </tr>`;
  },

  renderTransactionMobileCard(t) {
    return `
      <div class="p-4 space-y-2">
        <div class="flex justify-between items-start gap-2">
          <div>
            <span class="text-xs px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">${Utils.escapeHtml(t.category)}</span>
            <p class="text-sm text-slate-900 dark:text-white mt-1">${Utils.escapeHtml(t.title)}</p>
          </div>
          <p class="text-sm tabular-nums text-indigo-600 dark:text-indigo-400 shrink-0">${Utils.formatRupiah(t.total)}</p>
        </div>
        <div class="flex justify-between items-center text-xs text-slate-500">
          <span>${Utils.formatDate(t.date)} • ${Utils.escapeHtml(t.method)}</span>
          <button type="button" data-view-trx="${t.id}" class="text-indigo-600 dark:text-indigo-400">Lihat Struk</button>
        </div>
      </div>`;
  },

  /* ==================== VIEW 2: BAYAR TAGIHAN UMUM ==================== */
  bindBillEvents() {
    document.querySelectorAll(".bill-cat-tab").forEach((btn) => {
      btn.addEventListener("click", () => this.switchBillCategory(btn.dataset.billCat));
    });

    const input = document.getElementById("bill-input-id");
    input.addEventListener("input", () => {
      const err = Utils.validateBillInput(this.currentBillCategory, input.value);
      const errEl = document.getElementById("bill-input-error");
      if (input.value.trim() && err) {
        errEl.textContent = err;
        errEl.classList.remove("hidden");
      } else {
        errEl.classList.add("hidden");
      }
    });

    document.getElementById("bill-check-form").addEventListener("submit", (e) => {
      e.preventDefault();
      this.handleCheckBill();
    });
  },

  switchBillCategory(cat) {
    this.currentBillCategory = cat;
    document.querySelectorAll(".bill-cat-tab").forEach((btn) => {
      const active = btn.dataset.billCat === cat;
      btn.className = active
        ? "bill-cat-tab h-10 px-4 rounded-lg text-sm font-semibold flex items-center gap-2 transition bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
        : "bill-cat-tab h-10 px-4 rounded-lg text-sm font-semibold flex items-center gap-2 transition bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800";
    });

    const labels = {
      pln: { label: "Nomor Meter / ID Pelanggan PLN (8–12 digit)", ph: "Contoh: 123456789012" },
      pdam: { label: "Nomor Pelanggan PDAM (8–12 digit)", ph: "Contoh: 8001234567" },
      internet: { label: "ID Pelanggan Internet (8–12 digit)", ph: "Contoh: 142000991122" },
      seminar: { label: "Kode Referensi Seminar / Event (Alfanumerik)", ph: "Contoh: SEMNAS2026A" },
    };

    document.getElementById("bill-input-label").textContent = labels[cat].label;
    const input = document.getElementById("bill-input-id");
    input.placeholder = labels[cat].ph;
    input.value = "";
    document.getElementById("bill-input-error").classList.add("hidden");

    // Sample chips
    const samples = Object.keys(BILL_DATA[cat] || {});
    const chipsWrap = document.getElementById("bill-sample-chips");
    chipsWrap.innerHTML = samples
      .map(
        (id) =>
          `<button type="button" data-sample-bill="${id}" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-xs font-mono font-semibold text-indigo-700 dark:text-indigo-300 transition">${id}</button>`
      )
      .join("");

    chipsWrap.querySelectorAll("[data-sample-bill]").forEach((chip) => {
      chip.addEventListener("click", () => {
        input.value = chip.dataset.sampleBill;
        document.getElementById("bill-input-error").classList.add("hidden");
        this.handleCheckBill();
      });
    });

    document.getElementById("bill-result-container").innerHTML = `
      <div class="text-center space-y-2 max-w-sm">
        <div class="w-12 h-12 mx-auto rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center text-xl">
          <i class="fa-solid fa-file-invoice-dollar"></i>
        </div>
        <h3 class="font-bold text-slate-800 dark:text-slate-200">Detail Tagihan Akan Tampil di Sini</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400">Masukkan nomor pelanggan atau pilih ID simulasi, lalu klik <strong>Cek Tagihan</strong>.</p>
      </div>
    `;
  },

  handleCheckBill() {
    const input = document.getElementById("bill-input-id");
    const errEl = document.getElementById("bill-input-error");
    const val = input.value.trim();
    const err = Utils.validateBillInput(this.currentBillCategory, val);

    if (err) {
      errEl.textContent = err;
      errEl.classList.remove("hidden");
      return;
    }
    errEl.classList.add("hidden");

    const resultBox = document.getElementById("bill-result-container");
    resultBox.innerHTML = `
      <div class="w-full space-y-3 py-4">
        <div class="h-5 w-1/3 rounded skeleton"></div>
        <div class="h-4 w-2/3 rounded skeleton"></div>
        <div class="h-24 w-full rounded-xl skeleton"></div>
      </div>
    `;

    setTimeout(() => {
      const key = this.currentBillCategory === "seminar" ? val.toUpperCase() : val;
      const record = BILL_DATA[this.currentBillCategory]?.[key];

      if (!record) {
        resultBox.innerHTML = `
          <div class="text-center space-y-2 py-4">
            <div class="w-12 h-12 mx-auto rounded-full bg-rose-100 dark:bg-rose-900/30 text-rose-600 flex items-center justify-center text-xl">
              <i class="fa-solid fa-triangle-exclamation"></i>
            </div>
            <h3 class="font-bold text-slate-900 dark:text-white">Tagihan Tidak Ditemukan</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">ID <strong>${Utils.escapeHtml(val)}</strong> tidak terdaftar pada data simulasi. Silakan gunakan tombol ID simulasi di sebelah kiri.</p>
          </div>
        `;
        return;
      }

      const catNames = {
        pln: "Listrik PLN",
        pdam: "PDAM",
        internet: "Internet",
        seminar: "Seminar",
      };
      const total = record.amount + record.penalty + record.admin;

      resultBox.innerHTML = `
        <div class="w-full space-y-4">
          <div class="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <span class="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">${catNames[this.currentBillCategory]}</span>
              <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">${Utils.escapeHtml(record.name)}</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400">${Utils.escapeHtml(record.address)}</p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">Belum Lunas</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p class="text-xs text-slate-500 dark:text-slate-400">ID Pelanggan / Ref</p>
              <p class="font-mono font-bold text-slate-900 dark:text-white">${Utils.escapeHtml(record.id)}</p>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p class="text-xs text-slate-500 dark:text-slate-400">Periode / Jadwal</p>
              <p class="font-semibold text-slate-900 dark:text-white">${Utils.escapeHtml(record.period)}</p>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <p class="text-xs text-slate-500 dark:text-slate-400">Jatuh Tempo</p>
              <p class="font-semibold text-rose-600 dark:text-rose-400">${Utils.escapeHtml(record.dueDate)}</p>
            </div>
            ${
              record.tariff
                ? `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <p class="text-xs text-slate-500 dark:text-slate-400">Tarif / Daya</p>
                    <p class="font-semibold text-slate-900 dark:text-white">${Utils.escapeHtml(record.tariff)}</p>
                  </div>`
                : `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <p class="text-xs text-slate-500 dark:text-slate-400">Biaya Admin</p>
                    <p class="font-semibold text-slate-900 dark:text-white">${Utils.formatRupiah(record.admin)}</p>
                  </div>`
            }
          </div>

          <div class="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2 text-sm">
            <div class="flex justify-between">
              <span class="text-slate-500 dark:text-slate-400">Tagihan Pokok</span>
              <span class="font-semibold">${Utils.formatRupiah(record.amount)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500 dark:text-slate-400">Denda</span>
              <span class="font-semibold ${record.penalty > 0 ? "text-rose-600" : ""}">${Utils.formatRupiah(record.penalty)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500 dark:text-slate-400">Biaya Admin</span>
              <span class="font-semibold">${Utils.formatRupiah(record.admin)}</span>
            </div>
            <div class="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <span class="font-bold text-slate-900 dark:text-white">Total Tagihan</span>
              <span class="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">${Utils.formatRupiah(total)}</span>
            </div>
          </div>

          <button type="button" id="bill-pay-now-btn" class="w-full h-10 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg shadow-indigo-600/20 transition">
            Bayar Sekarang (${Utils.formatRupiah(total)})
          </button>
        </div>
      `;

      document.getElementById("bill-pay-now-btn").addEventListener("click", () => {
        PaymentModal.open({
          category: catNames[this.currentBillCategory],
          title: `Tagihan ${catNames[this.currentBillCategory]} - ${record.name}`,
          target: record.id,
          amount: record.amount,
          penalty: record.penalty,
          admin: record.admin,
          meta: { period: record.period },
        });
      });
    }, 550);
  },

  /* ==================== VIEW 3: BIAYA KULIAH / SPP ==================== */
  bindSppEvents() {
    const tabNim = document.getElementById("spp-tab-nim");
    const tabCode = document.getElementById("spp-tab-code");
    const modeNim = document.getElementById("spp-mode-nim");
    const modeCode = document.getElementById("spp-mode-code");

    tabNim.addEventListener("click", () => {
      tabNim.className = "h-9 px-4 rounded-lg text-xs sm:text-sm font-bold transition bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-sm";
      tabCode.className = "h-9 px-4 rounded-lg text-xs sm:text-sm font-bold transition text-slate-600 dark:text-slate-400";
      modeNim.classList.remove("hidden");
      modeCode.classList.add("hidden");
    });

    tabCode.addEventListener("click", () => {
      tabCode.className = "h-9 px-4 rounded-lg text-xs sm:text-sm font-bold transition bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-sm";
      tabNim.className = "h-9 px-4 rounded-lg text-xs sm:text-sm font-bold transition text-slate-600 dark:text-slate-400";
      modeCode.classList.remove("hidden");
      modeNim.classList.add("hidden");
    });

    document.querySelectorAll(".sample-nim-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("spp-nim-input").value = btn.dataset.sampleNim;
        document.getElementById("spp-nim-error").classList.add("hidden");
        this.lookupSppByNim();
      });
    });

    document.getElementById("spp-nim-form").addEventListener("submit", (e) => {
      e.preventDefault();
      this.lookupSppByNim();
    });

    document.querySelectorAll(".sample-code-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("spp-code-input").value = btn.dataset.sampleCode;
        document.getElementById("spp-code-error").classList.add("hidden");
        this.lookupSppByCode();
      });
    });

    document.getElementById("spp-code-form").addEventListener("submit", (e) => {
      e.preventDefault();
      this.lookupSppByCode();
    });
  },

  lookupSppByNim() {
    const nimInput = document.getElementById("spp-nim-input").value.trim();
    const errEl = document.getElementById("spp-nim-error");
    const err = Utils.validateNim(nimInput);
    if (err) {
      errEl.textContent = err;
      errEl.classList.remove("hidden");
      return;
    }
    errEl.classList.add("hidden");

    const student = SPP_DATA.students[nimInput];
    const resultWrap = document.getElementById("spp-nim-result");
    resultWrap.classList.remove("hidden");

    if (!student) {
      resultWrap.innerHTML = `
        <div class="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center">
          <p class="font-bold text-slate-900 dark:text-white">Data NIM ${Utils.escapeHtml(nimInput)} Tidak Ditemukan</p>
          <p class="text-xs text-slate-500 mt-1">Gunakan salah satu contoh NIM simulasi di atas.</p>
        </div>
      `;
      return;
    }

    this.currentSppStudent = student;
    this.renderSppInstallments(student);
  },

  renderSppInstallments(student) {
    const resultWrap = document.getElementById("spp-nim-result");
    const rowsHtml = student.installments
      .map((item) => {
        const isPaid = Storage.isSppItemPaid(this.state, item.id, item.status);
        return `
        <tr class="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
          <td class="pl-6 pr-3 py-3.5 text-center">
            <input type="checkbox" class="spp-item-cb w-4 h-4 accent-indigo-600 rounded cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
              data-id="${item.id}" data-amount="${item.amount}" data-desc="${Utils.escapeHtml(item.desc)}"
              ${isPaid ? "disabled" : ""} />
          </td>
          <td class="px-3 py-3.5 text-xs font-mono tabular-nums text-slate-400 dark:text-zinc-500">${String(item.no).padStart(2, "0")}</td>
          <td class="px-4 py-3.5 text-sm text-slate-800 dark:text-zinc-200">${Utils.escapeHtml(item.desc)}</td>
          <td class="px-4 py-3.5 text-sm tabular-nums text-slate-900 dark:text-white text-right whitespace-nowrap">${Utils.formatRupiah(item.amount)}</td>
          <td class="pl-4 pr-6 py-3.5 text-right whitespace-nowrap">
            ${
              isPaid
                ? `<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs bg-emerald-50 text-emerald-700 border border-emerald-200/70 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>Lunas</span>`
                : `<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs bg-amber-50 text-amber-700 border border-amber-200/70 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20"><span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>Belum Lunas</span>`
            }
          </td>
        </tr>`;
      })
      .join("");

    resultWrap.innerHTML = `
      <div class="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5 overflow-hidden">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p class="text-xs text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">${Utils.escapeHtml(student.faculty)} • ${Utils.escapeHtml(student.major)}</p>
            <h3 class="text-lg text-slate-900 dark:text-white mt-0.5">${Utils.escapeHtml(student.name)} <span class="font-mono text-sm text-slate-400 dark:text-zinc-500">(${student.nim})</span></h3>
          </div>
          <span class="text-xs px-2.5 py-1 rounded-md border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-slate-700 dark:text-zinc-300 self-start">
            Semester ${Utils.escapeHtml(student.semester)}
          </span>
        </div>

        <div class="-mx-6 overflow-x-auto border-y border-slate-200 dark:border-white/[0.08]">
          <table class="w-full text-left border-collapse">
            <thead class="bg-slate-50/80 dark:bg-white/[0.02] border-b border-slate-200 dark:border-white/[0.08] text-xs uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <tr>
                <th class="pl-6 pr-3 py-3 text-center w-12">Pilih</th>
                <th class="px-3 py-3 w-12">No</th>
                <th class="px-4 py-3">Deskripsi Tagihan</th>
                <th class="px-4 py-3 text-right">Jumlah</th>
                <th class="pl-4 pr-6 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-white/[0.06]">${rowsHtml}</tbody>
          </table>
        </div>

        <div class="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-white/[0.06] p-4 rounded-xl">
          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400">Total Dipilih (<span id="spp-selected-count">0</span> item)</p>
            <p id="spp-selected-total" class="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">Rp0</p>
          </div>
          <button type="button" id="spp-pay-selected-btn" disabled class="w-full sm:w-auto h-10 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition">
            Bayar Cicilan Terpilih
          </button>
        </div>
      </div>
    `;

    const checkboxes = resultWrap.querySelectorAll(".spp-item-cb");
    const updateTotal = () => {
      let total = 0;
      let count = 0;
      checkboxes.forEach((cb) => {
        if (cb.checked) {
          total += Number(cb.dataset.amount);
          count += 1;
        }
      });
      document.getElementById("spp-selected-count").textContent = count;
      document.getElementById("spp-selected-total").textContent = Utils.formatRupiah(total);
      document.getElementById("spp-pay-selected-btn").disabled = count === 0;
    };

    checkboxes.forEach((cb) => cb.addEventListener("change", updateTotal));

    document.getElementById("spp-pay-selected-btn").addEventListener("click", () => {
      const selectedIds = [];
      const selectedDescs = [];
      let subtotal = 0;
      checkboxes.forEach((cb) => {
        if (cb.checked) {
          selectedIds.push(cb.dataset.id);
          selectedDescs.push(cb.dataset.desc);
          subtotal += Number(cb.dataset.amount);
        }
      });

      PaymentModal.open(
        {
          category: "Biaya Kuliah / SPP",
          title: `${student.name} (${selectedIds.length} Tagihan)`,
          target: student.nim,
          amount: subtotal,
          penalty: 0,
          admin: 2500,
          sppItemIds: selectedIds,
          meta: { items: selectedDescs },
        },
        () => this.renderSppInstallments(student)
      );
    });
  },

  lookupSppByCode() {
    const code = document.getElementById("spp-code-input").value.trim();
    const errEl = document.getElementById("spp-code-error");
    if (!code) {
      errEl.textContent = "No. Tagihan wajib diisi.";
      errEl.classList.remove("hidden");
      return;
    }
    errEl.classList.add("hidden");

    const record = SPP_DATA.billCodes[code];
    const wrap = document.getElementById("spp-code-result");
    wrap.classList.remove("hidden");

    if (!record) {
      wrap.innerHTML = `
        <div class="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center">
          <p class="font-bold text-slate-900 dark:text-white">Kode Tagihan ${Utils.escapeHtml(code)} Tidak Ditemukan</p>
          <p class="text-xs text-slate-500 mt-1">Gunakan contoh kode tagihan seperti <code>986248962486438</code>.</p>
        </div>
      `;
      return;
    }

    const isPaid = Storage.isBillCodePaid(this.state, record.code, record.status);
    const total = record.amount + record.admin;

    wrap.innerHTML = `
      <div class="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p class="text-xs font-mono text-slate-500">Kode Tagihan: <strong>${Utils.escapeHtml(record.code)}</strong></p>
            <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">${Utils.escapeHtml(record.desc)} — ${Utils.escapeHtml(record.studentName)}</h3>
          </div>
          ${
            isPaid
              ? `<span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">Lunas</span>`
              : `<span class="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">Belum Lunas</span>`
          }
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div><p class="text-xs text-slate-500">NIM</p><p class="font-mono font-bold">${Utils.escapeHtml(record.nim)}</p></div>
          <div><p class="text-xs text-slate-500">Semester</p><p class="font-bold">${Utils.escapeHtml(record.semester)}</p></div>
          <div><p class="text-xs text-slate-500">Jatuh Tempo</p><p class="font-semibold">${Utils.escapeHtml(record.dueDate)}</p></div>
          <div><p class="text-xs text-slate-500 dark:text-slate-400">Nominal</p><p class="font-extrabold text-indigo-600 dark:text-indigo-400">${Utils.formatRupiah(record.amount)}</p></div>
        </div>
        ${
          !isPaid
            ? `<button type="button" id="spp-code-pay-btn" class="w-full sm:w-auto h-10 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition">
                Bayar Tagihan (${Utils.formatRupiah(total)})
              </button>`
            : `<p class="text-xs font-semibold text-emerald-600 dark:text-emerald-400"><i class="fa-solid fa-circle-check mr-1"></i>Tagihan ini sudah lunas.</p>`
        }
      </div>
    `;

    const payBtn = document.getElementById("spp-code-pay-btn");
    if (payBtn) {
      payBtn.addEventListener("click", () => {
        PaymentModal.open(
          {
            category: "Biaya Kuliah / SPP",
            title: `${record.desc} (Sem ${record.semester})`,
            target: record.code,
            amount: record.amount,
            penalty: 0,
            admin: record.admin,
            sppBillCodes: [record.code],
          },
          () => this.lookupSppByCode()
        );
      });
    }
  },

  /* ==================== VIEW 4: PULSA & PAKET DATA ==================== */
  bindPulsaEvents() {
    const phoneInput = document.getElementById("pulsa-phone-input");
    phoneInput.addEventListener("input", () => {
      this.pulsaState.phone = phoneInput.value.trim();
      const detected = Utils.detectProvider(this.pulsaState.phone);
      const badge = document.getElementById("pulsa-detected-badge");

      if (detected) {
        this.pulsaState.providerId = detected.id;
        badge.textContent = detected.name;
        badge.className = `text-xs font-bold px-2.5 py-0.5 rounded-full ${detected.badgeClass}`;
        badge.classList.remove("hidden");
        this.renderPulsaProviders();
        this.renderPulsaProducts();
      } else {
        badge.classList.add("hidden");
      }

      const err = Utils.validatePhone(this.pulsaState.phone);
      const errEl = document.getElementById("pulsa-phone-error");
      if (this.pulsaState.phone && err) {
        errEl.textContent = err;
        errEl.classList.remove("hidden");
      } else {
        errEl.classList.add("hidden");
      }
      this.updatePulsaPreview();
    });

    document.getElementById("tab-mode-pulsa").addEventListener("click", () => {
      this.pulsaState.mode = "pulsa";
      document.getElementById("tab-mode-pulsa").className = "pb-3 text-sm font-bold border-b-2 border-indigo-600 text-indigo-600 dark:text-indigo-400 transition";
      document.getElementById("tab-mode-data").className = "pb-3 text-sm font-bold border-b-2 border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 transition";
      document.getElementById("pulsa-nominal-panel").classList.remove("hidden");
      document.getElementById("pulsa-data-panel").classList.add("hidden");
      this.updatePulsaPreview();
    });

    document.getElementById("tab-mode-data").addEventListener("click", () => {
      this.pulsaState.mode = "data";
      document.getElementById("tab-mode-data").className = "pb-3 text-sm font-bold border-b-2 border-indigo-600 text-indigo-600 dark:text-indigo-400 transition";
      document.getElementById("tab-mode-pulsa").className = "pb-3 text-sm font-bold border-b-2 border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 transition";
      document.getElementById("pulsa-data-panel").classList.remove("hidden");
      document.getElementById("pulsa-nominal-panel").classList.add("hidden");
      this.renderPulsaProducts();
      this.updatePulsaPreview();
    });

    document.getElementById("pulsa-custom-apply").addEventListener("click", () => {
      const val = Number(document.getElementById("pulsa-custom-input").value);
      if (isNaN(val) || val < 10000 || val > 1000000) {
        this.showToast("Nominal custom harus antara Rp10.000 s/d Rp1.000.000", "error");
        return;
      }
      this.pulsaState.selectedPulsa = {
        value: val,
        price: val + 1500,
        label: Utils.formatRupiah(val),
      };
      this.renderPulsaProducts();
      this.updatePulsaPreview();
      this.showToast(`Nominal custom ${Utils.formatRupiah(val)} dipilih.`, "info");
    });

    document.getElementById("pulsa-pay-btn").addEventListener("click", () => {
      const err = Utils.validatePhone(this.pulsaState.phone);
      if (err) {
        const errEl = document.getElementById("pulsa-phone-error");
        errEl.textContent = err;
        errEl.classList.remove("hidden");
        document.getElementById("pulsa-phone-input").focus();
        return;
      }

      const provider = PROVIDERS.find((p) => p.id === this.pulsaState.providerId) || PROVIDERS[0];
      if (this.pulsaState.mode === "pulsa") {
        const item = this.pulsaState.selectedPulsa;
        PaymentModal.open({
          category: "Pulsa",
          title: `Pulsa ${provider.name} ${item.label}`,
          target: this.pulsaState.phone,
          amount: item.price,
          penalty: 0,
          admin: 0,
        });
      } else {
        const pkg = this.pulsaState.selectedDataPkg || provider.dataPackages[0];
        PaymentModal.open({
          category: "Paket Data",
          title: `${provider.name} - ${pkg.name}`,
          target: this.pulsaState.phone,
          amount: pkg.price,
          penalty: 0,
          admin: 0,
        });
      }
    });
  },

  renderPulsaProviders() {
    const grid = document.getElementById("pulsa-provider-grid");
    grid.innerHTML = PROVIDERS.map((p) => {
      const active = p.id === this.pulsaState.providerId;
      return `
      <button type="button" data-provider-id="${p.id}" class="p-2.5 rounded-xl border text-center transition ${
        active
          ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 ring-2 ring-indigo-500/30"
          : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
      }">
        <div class="w-8 h-8 mx-auto rounded-lg ${p.color} text-white font-extrabold text-xs flex items-center justify-center mb-1">${p.short}</div>
        <p class="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">${p.name}</p>
      </button>`;
    }).join("");

    grid.querySelectorAll("[data-provider-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.pulsaState.providerId = btn.dataset.providerId;
        this.pulsaState.selectedDataPkg = null;
        this.renderPulsaProviders();
        this.renderPulsaProducts();
        this.updatePulsaPreview();
      });
    });
  },

  renderPulsaProducts() {
    // Pulsa Grid
    const nomGrid = document.getElementById("pulsa-nominal-grid");
    nomGrid.innerHTML = PULSA_NOMINALS.map((n) => {
      const active = this.pulsaState.selectedPulsa?.value === n.value;
      return `
      <button type="button" data-pulsa-val="${n.value}" class="p-3.5 rounded-xl border text-left transition ${
        active
          ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30"
          : "border-slate-200 dark:border-slate-700 hover:border-indigo-400"
      }">
        <p class="text-sm font-extrabold text-slate-900 dark:text-white">${n.label}</p>
        <p class="text-xs text-indigo-600 dark:text-indigo-400 font-semibold mt-0.5">Harga ${Utils.formatRupiah(n.price)}</p>
      </button>`;
    }).join("");

    nomGrid.querySelectorAll("[data-pulsa-val]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = Number(btn.dataset.pulsaVal);
        this.pulsaState.selectedPulsa = PULSA_NOMINALS.find((x) => x.value === val);
        this.renderPulsaProducts();
        this.updatePulsaPreview();
      });
    });

    // Paket Data List
    const provider = PROVIDERS.find((p) => p.id === this.pulsaState.providerId) || PROVIDERS[0];
    if (!this.pulsaState.selectedDataPkg) {
      this.pulsaState.selectedDataPkg = provider.dataPackages[0];
    }
    const dataPanel = document.getElementById("pulsa-data-panel");
    dataPanel.innerHTML = provider.dataPackages
      .map((pkg) => {
        const active = this.pulsaState.selectedDataPkg?.id === pkg.id;
        return `
        <button type="button" data-pkg-id="${pkg.id}" class="w-full p-4 rounded-xl border text-left flex items-center justify-between gap-4 transition ${
          active
            ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30"
            : "border-slate-200 dark:border-slate-700 hover:border-indigo-400"
        }">
          <div>
            <p class="text-sm font-bold text-slate-900 dark:text-white">${Utils.escapeHtml(pkg.name)}</p>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${Utils.escapeHtml(pkg.detail)}</p>
          </div>
          <span class="text-sm font-extrabold text-indigo-600 dark:text-indigo-400 shrink-0">${Utils.formatRupiah(pkg.price)}</span>
        </button>`;
      })
      .join("");

    dataPanel.querySelectorAll("[data-pkg-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.pulsaState.selectedDataPkg = provider.dataPackages.find((x) => x.id === btn.dataset.pkgId);
        this.renderPulsaProducts();
        this.updatePulsaPreview();
      });
    });
  },

  updatePulsaPreview() {
    const provider = PROVIDERS.find((p) => p.id === this.pulsaState.providerId) || PROVIDERS[0];
    document.getElementById("prev-phone").textContent = this.pulsaState.phone || "-";
    document.getElementById("prev-provider").textContent = provider.name;

    if (this.pulsaState.mode === "pulsa") {
      const item = this.pulsaState.selectedPulsa;
      document.getElementById("prev-product").textContent = item ? `Pulsa ${item.label}` : "-";
      document.getElementById("prev-price").textContent = item ? Utils.formatRupiah(item.price) : "Rp0";
    } else {
      const pkg = this.pulsaState.selectedDataPkg || provider.dataPackages[0];
      document.getElementById("prev-product").textContent = pkg ? pkg.name : "-";
      document.getElementById("prev-price").textContent = pkg ? Utils.formatRupiah(pkg.price) : "Rp0";
    }
  },

  /* ==================== VIEW 5: RIWAYAT TRANSAKSI ==================== */
  bindHistoryEvents() {
    document.getElementById("hist-search").addEventListener("input", () => this.renderHistory());
    document.getElementById("hist-filter-cat").addEventListener("change", () => this.renderHistory());
  },

  renderHistory() {
    const q = (document.getElementById("hist-search").value || "").toLowerCase();
    const cat = document.getElementById("hist-filter-cat").value;

    const filtered = this.state.transactions.filter((t) => {
      const matchCat = cat === "all" || t.category === cat;
      const matchQuery =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.target.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });

    const totalSpent = this.state.transactions.reduce((acc, t) => acc + (t.total || 0), 0);
    document.getElementById("hist-total-count").textContent = this.state.transactions.length;
    document.getElementById("hist-total-spent").textContent = Utils.formatRupiah(totalSpent);

    const tbody = document.getElementById("hist-table-body");
    const mobList = document.getElementById("hist-mobile-list");

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="px-6 py-8 text-center text-xs text-slate-500 dark:text-zinc-400">Tidak ada transaksi yang cocok.</td></tr>`;
      mobList.innerHTML = `<p class="p-6 text-center text-xs text-slate-500 dark:text-zinc-400">Tidak ada transaksi yang cocok.</p>`;
    } else {
      tbody.innerHTML = filtered.map((t) => this.renderTransactionRow(t)).join("");
      mobList.innerHTML = filtered.map((t) => this.renderTransactionMobileCard(t)).join("");

      document.querySelectorAll("#view-history [data-view-trx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const trx = this.state.transactions.find((x) => x.id === btn.dataset.viewTrx);
          if (trx) PaymentModal.openReceipt(trx);
        });
      });
    }

    this.renderChart();
  },

  renderChart() {
    const canvas = document.getElementById("expense-chart");
    if (!canvas || typeof Chart === "undefined") return;

    const grouped = {};
    this.state.transactions.forEach((t) => {
      grouped[t.category] = (grouped[t.category] || 0) + (t.total || 0);
    });

    const labels = Object.keys(grouped);
    const values = Object.values(grouped);
    const isDark = this.state.theme === "dark";

    if (this.expenseChart) {
      this.expenseChart.destroy();
    }

    this.expenseChart = new Chart(canvas, {
      type: "bar",
      data: {
        labels: labels.length ? labels : ["Belum Ada Data"],
        datasets: [
          {
            label: "Total Pengeluaran (Rp)",
            data: values.length ? values : [0],
            backgroundColor: ["#4f46e5", "#0284c7", "#f59e0b", "#8b5cf6", "#e11d48", "#10b981"],
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            ticks: { color: isDark ? "#cbd5e1" : "#475569", font: { size: 11 } },
            grid: { display: false },
          },
          y: {
            ticks: {
              color: isDark ? "#cbd5e1" : "#475569",
              font: { size: 11 },
              callback: (v) => "Rp" + (v / 1000).toLocaleString("id-ID") + "k",
            },
            grid: { color: isDark ? "rgba(51,65,85,0.4)" : "rgba(226,232,240,0.8)" },
          },
        },
      },
    });
  },

  /* ==================== FAQ & TOAST ==================== */
  renderFaq() {
    const wrap = document.getElementById("faq-list");
    wrap.innerHTML = FAQ_ITEMS.map(
      (item, idx) => `
      <details class="group rounded-xl border border-slate-200 dark:border-slate-700 p-3.5" ${idx === 0 ? "open" : ""}>
        <summary class="font-bold text-sm text-slate-900 dark:text-white cursor-pointer list-none flex justify-between items-center">
          <span>${Utils.escapeHtml(item.q)}</span>
          <i class="fa-solid fa-chevron-down text-xs text-slate-400 group-open:rotate-180 transition"></i>
        </summary>
        <p class="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">${Utils.escapeHtml(item.a)}</p>
      </details>`
    ).join("");
  },

  showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const styles = {
      success: "bg-emerald-600 text-white",
      error: "bg-rose-600 text-white",
      info: "bg-slate-800 dark:bg-slate-700 text-white",
    };
    const icons = {
      success: "fa-circle-check",
      error: "fa-circle-exclamation",
      info: "fa-circle-info",
    };

    const toast = document.createElement("div");
    toast.className = `toast-enter pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-xs font-semibold ${styles[type] || styles.info}`;
    toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info} text-sm"></i><span>${Utils.escapeHtml(message)}</span>`;

    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      toast.style.transition = "all 0.2s ease";
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  },
};

document.addEventListener("DOMContentLoaded", () => App.init());
