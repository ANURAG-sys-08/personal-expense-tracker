const STORAGE_KEY = "rupeeflow_transactions_v1";

const CATEGORIES = {
  income: ["Salary", "Freelance", "Business", "Other Income"],
  expense: [
    "Food",
    "Shopping",
    "Travel",
    "Bills",
    "Entertainment",
    "Healthcare",
    "Other Expenses",
  ],
};

// App State
let transactions = [];
let activeSection = "dashboard";

const filters = {
  search: "",
  type: "all",
  category: "all",
  sort: "newest",
};

// DOM References
const dom = {
  sidebar: document.getElementById("sidebar"),
  sidebarOverlay: document.getElementById("sidebarOverlay"),
  menuBtn: document.getElementById("menuBtn"),
  navButtons: document.querySelectorAll(".nav-btn"),
  pageTitle: document.getElementById("pageTitle"),
  todayLabel: document.getElementById("todayLabel"),

  summarySection: document.getElementById("summarySection"),
  transactionsSection: document.getElementById("transactionsSection"),
  breakdownSection: document.getElementById("breakdownSection"),

  totalBalance: document.getElementById("totalBalance"),
  totalIncome: document.getElementById("totalIncome"),
  totalExpenses: document.getElementById("totalExpenses"),
  totalCount: document.getElementById("totalCount"),
  visibleCount: document.getElementById("visibleCount"),

  searchInput: document.getElementById("searchInput"),
  typeFilter: document.getElementById("typeFilter"),
  categoryFilter: document.getElementById("categoryFilter"),
  sortOrder: document.getElementById("sortOrder"),

  transactionsBody: document.getElementById("transactionsBody"),
  emptyState: document.getElementById("emptyState"),
  emptyTitle: document.getElementById("emptyTitle"),
  emptyText: document.getElementById("emptyText"),
  breakdownList: document.getElementById("breakdownList"),

  // Modal & Form
  openAddModalBtn: document.getElementById("openAddModalBtn"),
  txModal: document.getElementById("txModal"),
  modalTitle: document.getElementById("modalTitle"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  cancelModalBtn: document.getElementById("cancelModalBtn"),
  txForm: document.getElementById("txForm"),
  txId: document.getElementById("txId"),
  txTitle: document.getElementById("txTitle"),
  txAmount: document.getElementById("txAmount"),
  txType: document.getElementById("txType"),
  txCategory: document.getElementById("txCategory"),
  txDate: document.getElementById("txDate"),
  titleError: document.getElementById("titleError"),
  amountError: document.getElementById("amountError"),
  dateError: document.getElementById("dateError"),

  toastContainer: document.getElementById("toastContainer"),
};

// Formatters
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const formatINR = (amount) => currencyFormatter.format(amount);

const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const formatDate = (isoDate) => {
  if (!isoDate) return "-";
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

// LocalStorage
const loadTransactions = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn("Corrupted LocalStorage data cleared safely.", err);
    return [];
  }
};

const saveTransactions = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
};

const createId = () => `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

// Toast
const showToast = (message) => {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  dom.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
};

// Category Dropdown Setup
const populateCategoryFilter = () => {
  const allCategories = [...CATEGORIES.income, ...CATEGORIES.expense];
  const options = allCategories
    .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
    .join("");
  dom.categoryFilter.innerHTML = `<option value="all">All Categories</option>${options}`;
};

const populateFormCategories = (type, selectedCategory = "") => {
  const list = CATEGORIES[type] || CATEGORIES.expense;
  dom.txCategory.innerHTML = list
    .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
    .join("");

  if (selectedCategory && list.includes(selectedCategory)) {
    dom.txCategory.value = selectedCategory;
  }
};

// Calculations
const calculateSummary = () => {
  const totalIncome = transactions
    .filter((tx) => tx.type === "income")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalExpenses = transactions
    .filter((tx) => tx.type === "expense")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalBalance = totalIncome - totalExpenses;

  return {
    totalBalance,
    totalIncome,
    totalExpenses,
    totalCount: transactions.length,
  };
};

const getFilteredAndSortedTransactions = () => {
  const query = filters.search.trim().toLowerCase();

  const filtered = transactions.filter((tx) => {
    const matchesSearch = tx.title.toLowerCase().includes(query);
    const matchesType = filters.type === "all" || tx.type === filters.type;
    const matchesCategory =
      filters.category === "all" || tx.category === filters.category;
    return matchesSearch && matchesType && matchesCategory;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sort === "oldest") {
      return a.date.localeCompare(b.date);
    }
    return b.date.localeCompare(a.date);
  });
};

// Rendering
const renderSummary = () => {
  const { totalBalance, totalIncome, totalExpenses, totalCount } = calculateSummary();
  dom.totalBalance.textContent = formatINR(totalBalance);
  dom.totalIncome.textContent = formatINR(totalIncome);
  dom.totalExpenses.textContent = formatINR(totalExpenses);
  dom.totalCount.textContent = String(totalCount);
};

const renderTransactions = () => {
  const list = getFilteredAndSortedTransactions();
  dom.visibleCount.textContent = `${list.length} transaction${list.length === 1 ? "" : "s"} shown`;

  if (list.length === 0) {
    dom.transactionsBody.innerHTML = "";
    dom.emptyState.classList.remove("hidden");

    const hasActiveFilter =
      filters.search || filters.type !== "all" || filters.category !== "all";
    dom.emptyTitle.textContent = hasActiveFilter
      ? "No matching transactions"
      : "No transactions yet";
    dom.emptyText.textContent = hasActiveFilter
      ? "Try clearing your search or changing filter options."
      : "Click '+ Add Transaction' to record your first income or expense.";
    return;
  }

  dom.emptyState.classList.add("hidden");

  dom.transactionsBody.innerHTML = list
    .map((tx) => {
      const isIncome = tx.type === "income";
      return `
        <tr data-id="${tx.id}">
          <td><strong>${escapeHtml(tx.title)}</strong></td>
          <td><span class="badge badge-category">${escapeHtml(tx.category)}</span></td>
          <td>${formatDate(tx.date)}</td>
          <td>
            <span class="badge ${isIncome ? "badge-income" : "badge-expense"}">
              ${tx.type}
            </span>
          </td>
          <td class="align-right ${isIncome ? "amount-income" : "amount-expense"}">
            ${isIncome ? "+" : "-"}${formatINR(tx.amount)}
          </td>
          <td class="align-right">
            <button class="icon-btn" data-action="edit" title="Edit">✏️</button>
            <button class="icon-btn delete" data-action="delete" title="Delete">🗑️</button>
          </td>
        </tr>
      `;
    })
    .join("");
};

const renderBreakdown = () => {
  const expenses = transactions.filter((tx) => tx.type === "expense");
  const totalExpense = expenses.reduce((sum, tx) => sum + tx.amount, 0);

  if (expenses.length === 0 || totalExpense === 0) {
    dom.breakdownList.innerHTML =
      `<p class="panel-sub">No expense data yet. Add an expense to see category percentages.</p>`;
    return;
  }

  const categoryTotals = expenses.reduce((acc, tx) => {
    acc[tx.category] = (acc[tx.category] || 0) + tx.amount;
    return acc;
  }, {});

  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  dom.breakdownList.innerHTML = sortedCategories
    .map(([category, amount]) => {
      const percent = ((amount / totalExpense) * 100).toFixed(1);
      return `
        <div class="breakdown-item">
          <div class="breakdown-top">
            <span>${escapeHtml(category)}</span>
            <span>${formatINR(amount)} (${percent}%)</span>
          </div>
          <div class="breakdown-bar-bg">
            <div class="breakdown-bar-fill" style="width: ${percent}%"></div>
          </div>
        </div>
      `;
    })
    .join("");
};

const renderSectionVisibility = () => {
  const titles = {
    dashboard: "Dashboard",
    transactions: "Transactions",
    breakdown: "Expense Breakdown",
  };
  dom.pageTitle.textContent = titles[activeSection] || "Dashboard";

  dom.summarySection.classList.toggle("hidden", activeSection === "breakdown");
  dom.transactionsSection.classList.toggle("hidden", activeSection === "breakdown");
  dom.breakdownSection.classList.toggle("hidden", activeSection === "transactions");
};

const refreshAll = () => {
  renderSummary();
  renderTransactions();
  renderBreakdown();
};

// Modal Handling
const clearErrors = () => {
  dom.titleError.classList.add("hidden");
  dom.amountError.classList.add("hidden");
  dom.dateError.classList.add("hidden");
};

const openModal = (tx = null) => {
  clearErrors();
  if (tx) {
    dom.modalTitle.textContent = "Edit Transaction";
    dom.txId.value = tx.id;
    dom.txTitle.value = tx.title;
    dom.txAmount.value = tx.amount;
    dom.txType.value = tx.type;
    populateFormCategories(tx.type, tx.category);
    dom.txDate.value = tx.date;
  } else {
    dom.modalTitle.textContent = "Add Transaction";
    dom.txForm.reset();
    dom.txId.value = "";
    dom.txType.value = "expense";
    populateFormCategories("expense");
    dom.txDate.value = getTodayISO();
  }
  dom.txModal.classList.remove("hidden");
  dom.txTitle.focus();
};

const closeModal = () => {
  dom.txModal.classList.add("hidden");
  dom.txForm.reset();
  clearErrors();
};

// Form Submit & CRUD
const handleFormSubmit = (e) => {
  e.preventDefault();
  clearErrors();

  const title = dom.txTitle.value.trim();
  const amount = Number(dom.txAmount.value);
  const type = dom.txType.value;
  const category = dom.txCategory.value;
  const date = dom.txDate.value;

  let isValid = true;
  if (!title) {
    dom.titleError.classList.remove("hidden");
    isValid = false;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    dom.amountError.classList.remove("hidden");
    isValid = false;
  }
  if (!date) {
    dom.dateError.classList.remove("hidden");
    isValid = false;
  }
  if (!isValid) return;

  const id = dom.txId.value;
  const payload = { title, amount, type, category, date };

  if (id) {
    const existing = transactions.find((item) => item.id === id);
    if (existing) {
      Object.assign(existing, payload);
      showToast("Transaction updated!");
    }
  } else {
    transactions.unshift({
      id: createId(),
      ...payload,
    });
    showToast("Transaction added!");
  }

  saveTransactions();
  closeModal();
  refreshAll();
};

const deleteTransaction = (id) => {
  const tx = transactions.find((item) => item.id === id);
  if (!tx) return;

  if (!confirm(`Delete "${tx.title}" (${formatINR(tx.amount)})?`)) return;

  transactions = transactions.filter((item) => item.id !== id);
  saveTransactions();
  refreshAll();
  showToast("Transaction deleted.");
};

// Events
const bindEvents = () => {
  dom.openAddModalBtn.addEventListener("click", () => openModal());
  dom.closeModalBtn.addEventListener("click", closeModal);
  dom.cancelModalBtn.addEventListener("click", closeModal);

  dom.txModal.addEventListener("click", (e) => {
    if (e.target === dom.txModal) closeModal();
  });

  dom.txType.addEventListener("change", (e) => {
    populateFormCategories(e.target.value);
  });

  dom.txForm.addEventListener("submit", handleFormSubmit);

  dom.transactionsBody.addEventListener("click", (e) => {
    const row = e.target.closest("tr");
    if (!row) return;
    const id = row.dataset.id;
    const action = e.target.dataset.action;

    if (action === "edit") {
      const tx = transactions.find((item) => item.id === id);
      if (tx) openModal(tx);
    } else if (action === "delete") {
      deleteTransaction(id);
    }
  });

  dom.searchInput.addEventListener("input", (e) => {
    filters.search = e.target.value;
    renderTransactions();
  });

  dom.typeFilter.addEventListener("change", (e) => {
    filters.type = e.target.value;
    renderTransactions();
  });

  dom.categoryFilter.addEventListener("change", (e) => {
    filters.category = e.target.value;
    renderTransactions();
  });

  dom.sortOrder.addEventListener("change", (e) => {
    filters.sort = e.target.value;
    renderTransactions();
  });

  dom.navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      dom.navButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeSection = btn.dataset.section;
      dom.sidebar.classList.remove("open");
      dom.sidebarOverlay.classList.remove("open");
      renderSectionVisibility();
    });
  });

  dom.menuBtn.addEventListener("click", () => {
    dom.sidebar.classList.add("open");
    dom.sidebarOverlay.classList.add("open");
  });

  dom.sidebarOverlay.addEventListener("click", () => {
    dom.sidebar.classList.remove("open");
    dom.sidebarOverlay.classList.remove("open");
  });
};

// Init
const init = () => {
  dom.todayLabel.textContent = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  populateCategoryFilter();
  populateFormCategories("expense");
  transactions = loadTransactions();
  bindEvents();
  renderSectionVisibility();
  refreshAll();
};

init();