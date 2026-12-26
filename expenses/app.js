(function () {
  'use strict';

  // Storage: localStorage key "expenses.v1" holds a JSON array of
  //   { id: string, date: 'YYYY-MM-DD', category: string, cents: integer }
  // Amounts are whole cents (12.50 is stored as 1250).
  var STORAGE_KEY = 'expenses.v1';

  var form = document.getElementById('expense-form');
  var editingInput = document.getElementById('editing-id');
  var dateInput = document.getElementById('date');
  var categoryInput = document.getElementById('category');
  var amountInput = document.getElementById('amount');
  var submitBtn = document.getElementById('submit-btn');
  var cancelBtn = document.getElementById('cancel-btn');
  var errorBox = document.getElementById('form-error');
  var totalEl = document.getElementById('total');
  var rowsEl = document.getElementById('rows');
  var emptyEl = document.getElementById('empty');

  function load() {
    try {
      var data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function save(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      showError('Could not save in this browser.');
      return false;
    }
  }

  // "12", "12.5" or "12.50" -> 1250 cents. Returns null if invalid or not above zero.
  function parseAmount(text) {
    var m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(text).trim());
    if (!m) return null;
    var cents = parseInt(m[1], 10) * 100 + parseInt(((m[2] || '') + '00').slice(0, 2), 10);
    return cents > 0 ? cents : null;
  }

  function formatCents(cents) {
    var rest = cents % 100;
    return Math.floor(cents / 100) + '.' + (rest < 10 ? '0' : '') + rest;
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  function clearError() {
    errorBox.textContent = '';
    errorBox.hidden = true;
  }

  function resetForm() {
    form.reset();
    editingInput.value = '';
    submitBtn.textContent = 'Add expense';
    cancelBtn.hidden = true;
    clearError();
  }

  function startEdit(expense) {
    editingInput.value = expense.id;
    dateInput.value = expense.date;
    categoryInput.value = expense.category;
    amountInput.value = formatCents(expense.cents);
    submitBtn.textContent = 'Save changes';
    cancelBtn.hidden = false;
    clearError();
    dateInput.focus();
  }

  function render() {
    var list = load().slice().sort(function (a, b) {
      return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
    });

    var total = 0;
    rowsEl.textContent = '';

    list.forEach(function (expense) {
      total += expense.cents;

      var tr = document.createElement('tr');

      var tdDate = document.createElement('td');
      tdDate.textContent = expense.date;

      var tdCategory = document.createElement('td');
      tdCategory.textContent = expense.category;

      var tdAmount = document.createElement('td');
      tdAmount.className = 'num';
      tdAmount.textContent = formatCents(expense.cents);

      var tdActions = document.createElement('td');
      tdActions.className = 'actions';

      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'small secondary';
      editBtn.textContent = 'Edit';
      editBtn.dataset.action = 'edit';
      editBtn.dataset.id = expense.id;

      var deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'small danger';
      deleteBtn.textContent = 'Delete';
      deleteBtn.dataset.action = 'delete';
      deleteBtn.dataset.id = expense.id;

      tdActions.appendChild(editBtn);
      tdActions.appendChild(deleteBtn);

      tr.appendChild(tdDate);
      tr.appendChild(tdCategory);
      tr.appendChild(tdAmount);
      tr.appendChild(tdActions);
      rowsEl.appendChild(tr);
    });

    totalEl.textContent = formatCents(total);
    emptyEl.hidden = list.length > 0;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var date = dateInput.value;
    var category = categoryInput.value.trim();
    var cents = parseAmount(amountInput.value);
    var editingId = editingInput.value;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      showError('Enter a date.');
      return;
    }
    if (!category) {
      showError('Enter a category.');
      return;
    }
    if (cents === null) {
      showError('Enter an amount above zero with at most two decimals.');
      return;
    }

    var list = load();
    if (editingId) {
      list = list.map(function (item) {
        return item.id === editingId
          ? { id: item.id, date: date, category: category, cents: cents }
          : item;
      });
    } else {
      list.push({ id: newId(), date: date, category: category, cents: cents });
    }

    if (save(list)) {
      resetForm();
      render();
    }
  });

  cancelBtn.addEventListener('click', function () {
    resetForm();
  });

  rowsEl.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var id = btn.dataset.id;
    var list = load();

    if (btn.dataset.action === 'edit') {
      var found = list.find(function (item) { return item.id === id; });
      if (found) startEdit(found);
    } else if (btn.dataset.action === 'delete') {
      if (!window.confirm('Delete this expense?')) return;
      if (editingInput.value === id) resetForm();
      if (save(list.filter(function (item) { return item.id !== id; }))) {
        render();
      }
    }
  });

  render();
})();
