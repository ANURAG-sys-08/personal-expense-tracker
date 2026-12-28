# Personal Expense Tracker Web Application

A clean, modern, and responsive **Personal Expense Tracker** built with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** using browser **LocalStorage** for persistence. Designed like a minimal fintech dashboard, it helps you track income and expenses, monitor category-wise spending, and view real-time financial summaries without any frameworks, backend, or external libraries.

## Features

- **Transaction Management (Full CRUD):** Add, edit, and delete transactions (with confirmation), including title, amount (`₹`), type (`Income` / `Expense`), category, and date.
- **Dynamic Financial Summary:** Automatically updates **Total Balance**, **Total Income**, **Total Expenses**, and **Number of Transactions** on every change.
- **Category-Wise Expense Breakdown:** Pure CSS bar visualization showing how much you spend in each category and its percentage share of total expenses.
- **Search, Filter & Sort:**
  - Live search by transaction title
  - Filter by type (`All`, `Income Only`, `Expense Only`)
  - Filter by category (dynamically populated from Income & Expense categories)
  - Sort by **Newest First** or **Oldest First**
- **Indian Rupee Formatting:** Formats currency values in INR (`₹`) using `Intl.NumberFormat("en-IN")`.
- **LocalStorage Persistence:** Saves and restores all transactions across browser refreshes, with safe `try...catch` and `Array.isArray()` checks to handle missing or corrupted data.
- **Validation & UX:** Ensures non-empty titles, positive finite amounts, and valid dates; includes XSS-safe HTML escaping (`escapeHtml`), toast notifications, friendly empty states, and a responsive mobile sidebar.

## Categories

- **Income:** Salary, Freelance, Business, Other Income
- **Expense:** Food, Shopping, Travel, Bills, Entertainment, Healthcare, Other Expenses

## Project Structure

```text
personal-expense-tracker/
├── index.html
├── css/
│   └── style.css
└── js/
    └── app.js
