/**
 * BayarKita - LocalStorage State Management
 * Mengelola persistensi saldo simulasi, riwayat transaksi, status cicilan SPP,
 * profil user (fake login), dan preferensi tema (dark/light).
 */

const STORAGE_KEY = "bayarkita_state_v1";

const DEFAULT_STATE = {
  balance: 10000000,
  theme: "light",
  userProfile: {
    name: "Mahasiswa BayarKita",
    email: "mahasiswa@bayarkita.id",
    defaultNim: "202310001001",
    isLoggedIn: true,
  },
  paidSppIds: [],
  paidBillCodes: [],
  transactions: [
    {
      id: "TRX-20261215-8821",
      date: "2026-12-15T10:24:00.000Z",
      category: "Pulsa",
      title: "Pulsa Telkomsel Rp50.000",
      target: "081234567890",
      amount: 51000,
      admin: 0,
      total: 51000,
      method: "QRIS",
      status: "Berhasil",
      meta: { provider: "Telkomsel", nominal: 50000 },
    },
    {
      id: "TRX-20261212-4190",
      date: "2026-12-12T14:10:00.000Z",
      category: "Listrik PLN",
      title: "Tagihan PLN - Budi Santoso",
      target: "123456789012",
      amount: 245000,
      admin: 2500,
      total: 247500,
      method: "Virtual Account (BCA)",
      status: "Berhasil",
      meta: { period: "November 2026" },
    },
  ],
};

const Storage = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.save(DEFAULT_STATE);
        return structuredClone(DEFAULT_STATE);
      }
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        userProfile: {
          ...DEFAULT_STATE.userProfile,
          ...(parsed.userProfile || {}),
        },
      };
    } catch (err) {
      console.error("Gagal membaca localStorage:", err);
      return structuredClone(DEFAULT_STATE);
    }
  },

  save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error("Gagal menyimpan ke localStorage:", err);
    }
  },

  reset() {
    const fresh = structuredClone(DEFAULT_STATE);
    this.save(fresh);
    return fresh;
  },

  addTransaction(state, trx) {
    state.transactions.unshift(trx);
    this.save(state);
  },

  markSppPaid(state, itemIds = [], billCodes = []) {
    itemIds.forEach((id) => {
      if (!state.paidSppIds.includes(id)) {
        state.paidSppIds.push(id);
      }
    });
    billCodes.forEach((code) => {
      if (!state.paidBillCodes.includes(code)) {
        state.paidBillCodes.push(code);
      }
    });
    this.save(state);
  },

  isSppItemPaid(state, itemId, defaultStatus) {
    if (defaultStatus === "paid") return true;
    return state.paidSppIds.includes(itemId);
  },

  isBillCodePaid(state, code, defaultStatus) {
    if (defaultStatus === "paid") return true;
    return state.paidBillCodes.includes(code);
  },
};
