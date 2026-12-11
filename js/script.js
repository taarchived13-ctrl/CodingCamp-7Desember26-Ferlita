/* ============================================================
   EXPENSE & BUDGET VISUALIZER — script.js
   Vanilla JavaScript · No frameworks · LocalStorage persistence
   ============================================================ */

'use strict';

/* ============================================================
   CONSTANTS & STORAGE KEYS
   ============================================================ */
const STORAGE_KEY_TRANSACTIONS  = 'ebv_transactions';
const STORAGE_KEY_CATEGORIES    = 'ebv_custom_categories';
const STORAGE_KEY_BUDGET        = 'ebv_budget_limit';

const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];

/** Emoji map for categories (falls back to 💰) */
const CATEGORY_ICONS = {
  food:      '🍽️',
  transport: '🚌',
  fun:       '🎉',
  shopping:  '🛍️',
  health:    '💊',
  education: '📚',
  utilities: '💡',
  others:    '📌',
};

/** Neutral chart colours — charcoal palette */
const CHART_COLORS = [
  '#57534E', '#78716C', '#A8A29E', '#292524',
  '#D6D3D1', '#44403C', '#E7E5E4', '#1C1917',
  '#9CA3AF', '#6B7280',
];

/* ============================================================
   STATE
   ============================================================ */
let transactions    = [];   // Array of transaction objects
let customCategories = [];  // Array of custom category strings
let budgetLimit     = 0;    // Monthly budget (0 = not set)
let spendingChart   = null; // Chart.js instance
let selectedMonth   = '';   // 'YYYY-MM' string

/* ============================================================
   LOCAL STORAGE HELPERS
   ============================================================ */

/** Load all persisted data from localStorage safely. */
function loadFromStorage() {
  try {
    const txRaw  = localStorage.getItem(STORAGE_KEY_TRANSACTIONS);
    const catRaw = localStorage.getItem(STORAGE_KEY_CATEGORIES);
    const budRaw = localStorage.getItem(STORAGE_KEY_BUDGET);

    transactions     = txRaw  ? JSON.parse(txRaw)  : [];
    customCategories = catRaw ? JSON.parse(catRaw) : [];
    budgetLimit      = budRaw ? parseFloat(budRaw) : 0;

    // Guard: ensure arrays
    if (!Array.isArray(transactions))     transactions     = [];
    if (!Array.isArray(customCategories)) customCategories = [];
    if (isNaN(budgetLimit) || budgetLimit < 0) budgetLimit = 0;
  } catch (e) {
    console.error('Storage load error:', e);
    transactions     = [];
    customCategories = [];
    budgetLimit      = 0;
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(transactions));
}

function saveCategories() {
  localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(customCategories));
}

function saveBudget() {
  localStorage.setItem(STORAGE_KEY_BUDGET, String(budgetLimit));
}

/* ============================================================
   FORMATTING HELPERS
   ============================================================ */

/**
 * Format a number as Indonesian Rupiah.
 * e.g. 25000 → "Rp 25.000"
 */
function formatRupiah(amount) {
  return 'Rp ' + Number(amount).toLocaleString('id-ID');
}

/**
 * Format an ISO date string (YYYY-MM-DD) to a readable date.
 * e.g. "2026-12-10" → "10 Dec 2026"
 */
function formatDate(isoDate) {
  if (!isoDate) return '—';
  const [year, month, day] = isoDate.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${parseInt(day)} ${months[parseInt(month) - 1]} ${year}`;
}

/**
 * Return current date as YYYY-MM-DD string.
 */
function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Return current month as YYYY-MM string.
 */
function currentMonthISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Get emoji icon for a category name.
 */
function getCategoryIcon(category) {
  const key = category.toLowerCase().trim();
  return CATEGORY_ICONS[key] || '💰';
}

/* ============================================================
   DOM REFERENCES
   ============================================================ */
const totalBalanceEl        = document.getElementById('totalBalance');
const totalTransactionCountEl = document.getElementById('totalTransactionCount');
const monthSelectorEl       = document.getElementById('monthSelector');
const monthlyTotalEl        = document.getElementById('monthlyTotal');
const monthlyCountEl        = document.getElementById('monthlyCount');

// Budget elements
const budgetInputEl         = document.getElementById('budgetInput');
const saveBudgetBtnEl       = document.getElementById('saveBudgetBtn');
const budgetErrorEl         = document.getElementById('budgetError');
const budgetInfoEl          = document.getElementById('budgetInfo');
const budgetHintEl          = document.getElementById('budgetHint');
const budgetLimitDisplayEl  = document.getElementById('budgetLimitDisplay');
const editBudgetBtnEl       = document.getElementById('editBudgetBtn');
const budgetProgressFillEl  = document.getElementById('budgetProgressFill');
const budgetProgressBarEl   = document.getElementById('budgetProgressBar');
const budgetUsedLabelEl     = document.getElementById('budgetUsedLabel');
const budgetPctEl           = document.getElementById('budgetPct');
const budgetWarningEl       = document.getElementById('budgetWarning');
const budgetWarningTextEl   = document.getElementById('budgetWarningText');
const budgetSetRowEl        = document.getElementById('budgetSetRow');

// Form elements
const transactionFormEl     = document.getElementById('transactionForm');
const itemNameEl            = document.getElementById('itemName');
const amountEl              = document.getElementById('amount');
const categoryEl            = document.getElementById('category');
const transactionDateEl     = document.getElementById('transactionDate');
const itemNameErrorEl       = document.getElementById('itemNameError');
const amountErrorEl         = document.getElementById('amountError');
const dateErrorEl           = document.getElementById('dateError');

// Custom category
const customCategoryInputEl = document.getElementById('customCategoryInput');
const addCategoryBtnEl      = document.getElementById('addCategoryBtn');
const customCategoryErrorEl = document.getElementById('customCategoryError');

// Transaction list
const transactionListEl     = document.getElementById('transactionList');
const emptyStateEl          = document.getElementById('emptyState');
const transactionBadgeEl    = document.getElementById('transactionBadge');

// Chart
const spendingChartEl       = document.getElementById('spendingChart');
const chartWrapEl           = document.getElementById('chartWrap');
const chartEmptyEl          = document.getElementById('chartEmpty');

/* ============================================================
   CATEGORY MANAGEMENT
   ============================================================ */

/** Returns combined list of all categories (default + custom). */
function getAllCategories() {
  return [...DEFAULT_CATEGORIES, ...customCategories];
}

/** Rebuild the <select> options from current category list. */
function renderCategoryOptions() {
  const all = getAllCategories();
  const current = categoryEl.value;

  // Clear and rebuild
  categoryEl.innerHTML = '';
  all.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    categoryEl.appendChild(opt);
  });

  // Restore previously selected value if still valid
  if (all.includes(current)) {
    categoryEl.value = current;
  }
}

/** Add a new custom category after validation. */
function handleAddCustomCategory() {
  const raw   = customCategoryInputEl.value.trim();
  const name  = raw.charAt(0).toUpperCase() + raw.slice(1); // capitalise first letter

  // Validate
  if (!name || name.length < 1) {
    showError(customCategoryErrorEl, 'Category name cannot be empty.');
    return;
  }

  const existing = getAllCategories().map(c => c.toLowerCase());
  if (existing.includes(name.toLowerCase())) {
    showError(customCategoryErrorEl, 'Category already exists.');
    return;
  }

  hideError(customCategoryErrorEl);

  customCategories.push(name);
  saveCategories();
  renderCategoryOptions();

  // Auto-select the new category
  categoryEl.value = name;

  customCategoryInputEl.value = '';
}

/* ============================================================
   TRANSACTION CRUD
   ============================================================ */

/** Add a transaction from form values after validation. */
function handleAddTransaction(event) {
  event.preventDefault();

  const name   = itemNameEl.value.trim();
  const amt    = parseFloat(amountEl.value);
  const cat    = categoryEl.value;
  const date   = transactionDateEl.value;

  let valid = true;

  // Validate name
  if (!name) {
    showError(itemNameErrorEl, 'Item name is required.');
    setInvalid(itemNameEl);
    valid = false;
  } else {
    hideError(itemNameErrorEl);
    clearInvalid(itemNameEl);
  }

  // Validate amount
  if (!amountEl.value || isNaN(amt) || amt <= 0) {
    showError(amountErrorEl, 'Enter a valid positive amount.');
    setInvalid(amountEl);
    valid = false;
  } else {
    hideError(amountErrorEl);
    clearInvalid(amountEl);
  }

  // Validate date
  if (!date) {
    showError(dateErrorEl, 'Please select a date.');
    setInvalid(transactionDateEl);
    valid = false;
  } else {
    hideError(dateErrorEl);
    clearInvalid(transactionDateEl);
  }

  if (!valid) return;

  const transaction = {
    id:       Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name:     name,
    amount:   amt,
    category: cat,
    date:     date,
  };

  transactions.unshift(transaction); // newest first
  saveTransactions();

  // If the added transaction belongs to the selected month,
  // ensure that month is visible in the selector
  const txMonth = date.substring(0, 7);
  if (txMonth === selectedMonth) {
    // already selected — just refresh
  } else {
    // keep selectedMonth unless it's the first transaction
    // (we do not change user's month selection)
  }

  renderAll();
  transactionFormEl.reset();
  transactionDateEl.value = todayISO(); // restore default date after reset
}

/** Delete a transaction by id. */
function deleteTransaction(id) {
  transactions = transactions.filter(tx => tx.id !== id);
  saveTransactions();
  renderAll();
}

/* ============================================================
   RENDERING
   ============================================================ */

/** Master render: call after any state change. */
function renderAll() {
  renderBalance();
  renderTransactionList();
  renderMonthlySummary();
  renderBudget();
  renderChart();
}

/** Update the top-level balance card. */
function renderBalance() {
  const total = transactions.reduce((sum, tx) => sum + tx.amount, 0);
  totalBalanceEl.textContent = formatRupiah(total);
  totalTransactionCountEl.textContent =
    transactions.length === 1
      ? '1 transaction recorded'
      : `${transactions.length} transactions recorded`;
}

/** Render the full transaction list. */
function renderTransactionList() {
  transactionBadgeEl.textContent = transactions.length;

  // Show/hide empty state
  if (transactions.length === 0) {
    emptyStateEl.classList.remove('hidden');
    // Remove any existing items (keep empty state node)
    Array.from(transactionListEl.children).forEach(child => {
      if (child !== emptyStateEl) child.remove();
    });
    return;
  }

  emptyStateEl.classList.add('hidden');

  // Build fragment for performance
  const fragment = document.createDocumentFragment();

  transactions.forEach(tx => {
    const item = buildTransactionItem(tx);
    fragment.appendChild(item);
  });

  // Clear and re-render
  transactionListEl.innerHTML = '';
  transactionListEl.appendChild(emptyStateEl);
  emptyStateEl.classList.add('hidden');
  transactionListEl.appendChild(fragment);
}

/** Build a single transaction list item element. */
function buildTransactionItem(tx) {
  const item = document.createElement('div');
  item.className = 'transaction-item';
  item.dataset.id = tx.id;

  item.innerHTML = `
    <div class="tx-icon" aria-hidden="true">${getCategoryIcon(tx.category)}</div>
    <div class="tx-details">
      <p class="tx-name">${escapeHtml(tx.name)}</p>
      <p class="tx-meta">${escapeHtml(tx.category)} · ${formatDate(tx.date)}</p>
    </div>
    <span class="tx-amount">${formatRupiah(tx.amount)}</span>
    <button
      class="tx-delete"
      type="button"
      aria-label="Delete transaction ${escapeHtml(tx.name)}"
      title="Delete"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
      </svg>
    </button>
  `;

  // Attach delete listener
  item.querySelector('.tx-delete').addEventListener('click', () => {
    deleteTransaction(tx.id);
  });

  return item;
}

/* ============================================================
   MONTHLY SUMMARY
   ============================================================ */

/** Filter transactions by the currently selected month. */
function getTransactionsForMonth(month) {
  if (!month) return [];
  return transactions.filter(tx => tx.date && tx.date.startsWith(month));
}

/** Update the monthly summary stats. */
function renderMonthlySummary() {
  const monthTxs = getTransactionsForMonth(selectedMonth);
  const total = monthTxs.reduce((sum, tx) => sum + tx.amount, 0);

  monthlyTotalEl.textContent = formatRupiah(total);
  monthlyCountEl.textContent = String(monthTxs.length);
}

/* ============================================================
   BUDGET
   ============================================================ */

/** Render budget progress and warning for the selected month. */
function renderBudget() {
  if (budgetLimit <= 0) {
    // No budget set
    budgetInfoEl.classList.add('hidden');
    budgetHintEl.classList.remove('hidden');
    budgetSetRowEl.classList.remove('hidden');
    budgetInputEl.value = '';
    return;
  }

  // Budget is set
  budgetHintEl.classList.add('hidden');
  budgetInfoEl.classList.remove('hidden');
  budgetSetRowEl.classList.add('hidden');

  budgetLimitDisplayEl.textContent = formatRupiah(budgetLimit);

  const monthTxs = getTransactionsForMonth(selectedMonth);
  const spent    = monthTxs.reduce((sum, tx) => sum + tx.amount, 0);
  const pct      = Math.min((spent / budgetLimit) * 100, 100);
  const isOver   = spent >= budgetLimit;

  // Progress bar
  budgetProgressFillEl.style.width = pct + '%';
  budgetProgressFillEl.classList.toggle('over-budget', isOver);
  budgetProgressBarEl.setAttribute('aria-valuenow', Math.round(pct));

  // Labels
  budgetUsedLabelEl.textContent = `${formatRupiah(spent)} spent`;
  budgetPctEl.textContent       = `${Math.round((spent / budgetLimit) * 100)}%`;

  // Warning
  if (isOver) {
    const excess = spent - budgetLimit;
    budgetWarningTextEl.textContent = excess > 0
      ? `Over budget by ${formatRupiah(excess)}!`
      : 'Budget limit reached!';
    budgetWarningEl.classList.remove('hidden');
  } else {
    budgetWarningEl.classList.add('hidden');
  }
}

/** Save a new budget limit from input. */
function handleSaveBudget() {
  const val = parseFloat(budgetInputEl.value);

  if (isNaN(val) || val <= 0) {
    showError(budgetErrorEl, 'Please enter a valid positive amount.');
    return;
  }

  hideError(budgetErrorEl);
  budgetLimit = val;
  saveBudget();
  renderBudget();
}

/** Switch back to edit mode for budget. */
function handleEditBudget() {
  budgetInfoEl.classList.add('hidden');
  budgetHintEl.classList.add('hidden');
  budgetSetRowEl.classList.remove('hidden');
  budgetInputEl.value = budgetLimit > 0 ? String(budgetLimit) : '';
  budgetInputEl.focus();
}

/* ============================================================
   CHART (Chart.js)
   ============================================================ */

/** Build category totals for the chart from ALL transactions. */
function buildChartData() {
  const totals = {};
  transactions.forEach(tx => {
    totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
  });
  return totals;
}

/** Render or update the pie chart. */
function renderChart() {
  const totals = buildChartData();
  const labels = Object.keys(totals);
  const data   = Object.values(totals);

  if (labels.length === 0) {
    // Show empty state
    chartWrapEl.classList.add('hidden');
    chartEmptyEl.classList.remove('hidden');
    if (spendingChart) {
      spendingChart.destroy();
      spendingChart = null;
    }
    return;
  }

  chartWrapEl.classList.remove('hidden');
  chartEmptyEl.classList.add('hidden');

  const colors = labels.map((_, i) => CHART_COLORS[i % CHART_COLORS.length]);

  if (spendingChart) {
    // Update existing chart
    spendingChart.data.labels = labels;
    spendingChart.data.datasets[0].data   = data;
    spendingChart.data.datasets[0].backgroundColor = colors;
    spendingChart.update();
  } else {
    // Create new chart
    spendingChart = new Chart(spendingChartEl, {
      type: 'pie',
      data: {
        labels: labels,
        datasets: [{
          data:            data,
          backgroundColor: colors,
          borderColor:     '#FFFFFF',
          borderWidth:     3,
          hoverOffset:     8,
        }],
      },
      options: {
        responsive:  true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              font:        { family: 'Inter', size: 12, weight: '500' },
              color:       '#292524',
              padding:     14,
              usePointStyle: true,
              pointStyle:  'circle',
            },
          },
          tooltip: {
            callbacks: {
              label: function(ctx) {
                const val   = ctx.parsed;
                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                const pct   = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
                return `  ${formatRupiah(val)} (${pct}%)`;
              },
            },
            bodyFont:  { family: 'Inter', size: 13 },
            titleFont: { family: 'Inter', size: 13, weight: '600' },
            padding:   12,
            cornerRadius: 8,
          },
        },
      },
    });
  }
}

/* ============================================================
   VALIDATION HELPERS
   ============================================================ */
function showError(el, msg) {
  el.textContent = msg;
  el.classList.remove('hidden');
}

function hideError(el) {
  el.classList.add('hidden');
}

function setInvalid(el) {
  el.classList.add('invalid');
}

function clearInvalid(el) {
  el.classList.remove('invalid');
}

/** Minimal HTML escape to prevent XSS from stored names. */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ============================================================
   MONTH SELECTOR
   ============================================================ */

/** Set up the month selector to default to current month. */
function initMonthSelector() {
  selectedMonth = currentMonthISO();
  monthSelectorEl.value = selectedMonth;

  monthSelectorEl.addEventListener('change', () => {
    selectedMonth = monthSelectorEl.value || currentMonthISO();
    renderMonthlySummary();
    renderBudget();
  });
}

/* ============================================================
   EVENT LISTENERS
   ============================================================ */
function attachEventListeners() {
  // Add transaction form
  transactionFormEl.addEventListener('submit', handleAddTransaction);

  // Clear individual field errors on input
  itemNameEl.addEventListener('input', () => {
    hideError(itemNameErrorEl);
    clearInvalid(itemNameEl);
  });
  amountEl.addEventListener('input', () => {
    hideError(amountErrorEl);
    clearInvalid(amountEl);
  });
  transactionDateEl.addEventListener('input', () => {
    hideError(dateErrorEl);
    clearInvalid(transactionDateEl);
  });

  // Custom category
  addCategoryBtnEl.addEventListener('click', handleAddCustomCategory);
  customCategoryInputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); handleAddCustomCategory(); }
  });
  customCategoryInputEl.addEventListener('input', () => hideError(customCategoryErrorEl));

  // Budget
  saveBudgetBtnEl.addEventListener('click', handleSaveBudget);
  budgetInputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); handleSaveBudget(); }
  });
  budgetInputEl.addEventListener('input', () => hideError(budgetErrorEl));
  editBudgetBtnEl.addEventListener('click', handleEditBudget);
}

/* ============================================================
   INIT
   ============================================================ */
function init() {
  // 1. Load persisted data
  loadFromStorage();

  // 2. Set default date on transaction form
  transactionDateEl.value = todayISO();

  // 3. Populate category select (default + custom)
  renderCategoryOptions();

  // 4. Set up month selector
  initMonthSelector();

  // 5. Wire up all event listeners
  attachEventListeners();

  // 6. Render everything
  renderAll();
}

// Run when DOM is ready
document.addEventListener('DOMContentLoaded', init);
