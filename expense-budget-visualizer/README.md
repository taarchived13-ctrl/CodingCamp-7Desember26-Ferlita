# Expense & Budget Visualizer

A clean, minimalist expense tracking web application built with pure HTML5, CSS3, and vanilla JavaScript — no frameworks, no build tools, no backend required.

---

## Features

| Feature | Description |
|---|---|
| **Transaction Input** | Add expenses with name, amount, category, and date |
| **Transaction List** | View, browse, and delete recorded transactions |
| **Total Balance** | Live total of all expenses across all time |
| **Monthly Summary** | Switch between months to see totals and transaction counts |
| **Budget Limit** | Set a monthly spending limit with a visual progress bar |
| **Budget Warning** | Alert shown when spending meets or exceeds the limit |
| **Spending Chart** | Pie chart (Chart.js) showing distribution by category |
| **Custom Categories** | Create your own categories beyond the defaults |
| **LocalStorage** | All data persists after page reload or browser restart |
| **Responsive** | Works on desktop and mobile screens |

---

## Project Structure

```
expense-budget-visualizer/
│
├── index.html          ← Application shell & markup
├── css/
│   └── style.css       ← All styles, CSS variables, responsive rules
├── js/
│   └── script.js       ← All logic: state, storage, rendering, chart
└── README.md
```

---

## Getting Started

1. Open `index.html` directly in any modern browser (Chrome, Firefox, Edge, Safari).
2. No server, build step, or installation needed.

---

## How to Use

### Add a Transaction
1. Fill in **Item Name**, **Amount (Rp)**, **Category**, and **Date**.
2. Click **Add Transaction**.
3. The balance, chart, and monthly summary update automatically.

### Delete a Transaction
- Click the trash icon on any transaction row.

### Monthly Summary
- Use the **month picker** in the Monthly Summary card to view totals for any month.

### Set a Budget
1. Enter an amount in the **Monthly Budget** card and click **Save**.
2. The progress bar tracks spending for the selected month.
3. A warning appears when you reach or exceed the limit.
4. Click the edit icon to change the budget at any time.

### Add a Custom Category
1. Type a name in the **New custom category…** field inside the Add Transaction form.
2. Click **+ Add Category**.
3. The new category appears in the category dropdown.

---

## Technology

- **HTML5** — semantic markup
- **CSS3** — custom properties, flexbox, grid, responsive media queries
- **JavaScript (ES6+)** — vanilla, no dependencies
- **[Chart.js 4](https://www.chartjs.org/)** — pie chart via CDN
- **[Google Fonts — Inter](https://fonts.google.com/specimen/Inter)** — typography

---

## Data Storage

All data is stored exclusively in the browser's `localStorage` under three keys:

| Key | Contents |
|---|---|
| `ebv_transactions` | Array of transaction objects |
| `ebv_custom_categories` | Array of custom category strings |
| `ebv_budget_limit` | Monthly budget number |

Data is never sent anywhere. Clearing browser storage resets the app.

---

## Color Palette

| Token | Value | Usage |
|---|---|---|
| Main background | `#F5F5F4` | Page background |
| Card background | `#FFFFFF` | Card surfaces |
| Border | `#E7E5E4` | Dividers, outlines |
| Secondary text | `#A8A29E` | Labels, hints |
| Accent | `#57534E` | Buttons, highlights |
| Main text | `#292524` | Body copy |
| Error | `#B91C1C` | Validation errors |
