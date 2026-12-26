(function () {
  'use strict';

  // Reads the same localStorage data as app.js (key "expenses.v1"):
  //   [{ id, date: 'YYYY-MM-DD', category, cents: integer }]
  // This page only reads the data; it never changes it.
  var STORAGE_KEY = 'expenses.v1';

  var totalEl = document.getElementById('total');
  var emptyEl = document.getElementById('empty');
  var reportBody = document.getElementById('report-body');
  var monthChart = document.getElementById('month-chart');
  var monthRows = document.getElementById('month-rows');
  var categoryChart = document.getElementById('category-chart');
  var categoryRows = document.getElementById('category-rows');
  var csvBtn = document.getElementById('csv-btn');

  function load() {
    try {
      var data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function formatCents(cents) {
    var rest = cents % 100;
    return Math.floor(cents / 100) + '.' + (rest < 10 ? '0' : '') + rest;
  }

  // Same order as the list on index.html: newest date first.
  function sortByDateDesc(list) {
    return list.slice().sort(function (a, b) {
      return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
    });
  }

  // Sums cents per key. Returns [{ key, cents }].
  function sumBy(list, keyFn) {
    var totals = new Map();
    list.forEach(function (expense) {
      var key = keyFn(expense);
      totals.set(key, (totals.get(key) || 0) + expense.cents);
    });
    return Array.from(totals.entries()).map(function (entry) {
      return { key: entry[0], cents: entry[1] };
    });
  }

  function renderTable(tbody, rows) {
    tbody.textContent = '';
    rows.forEach(function (row) {
      var tr = document.createElement('tr');

      var tdKey = document.createElement('td');
      tdKey.textContent = row.key;

      var tdTotal = document.createElement('td');
      tdTotal.className = 'num';
      tdTotal.textContent = formatCents(row.cents);

      tr.appendChild(tdKey);
      tr.appendChild(tdTotal);
      tbody.appendChild(tr);
    });
  }

  // One horizontal bar per row, scaled to the largest total.
  function renderChart(container, rows) {
    container.textContent = '';
    var max = rows.reduce(function (m, row) { return Math.max(m, row.cents); }, 0);

    rows.forEach(function (row) {
      var line = document.createElement('div');
      line.className = 'bar-row';

      var label = document.createElement('span');
      label.className = 'bar-label';
      label.textContent = row.key;
      label.title = row.key;

      var track = document.createElement('div');
      track.className = 'bar-track';

      var bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.width = (max > 0 ? (row.cents / max) * 100 : 0) + '%';
      track.appendChild(bar);

      var value = document.createElement('span');
      value.className = 'bar-value';
      value.textContent = formatCents(row.cents);

      line.appendChild(label);
      line.appendChild(track);
      line.appendChild(value);
      container.appendChild(line);
    });
  }

  // Spreadsheet-safe CSV field: always quoted, quotes doubled, and a leading
  // = + - @ or tab/CR is prefixed with ' so it is not read as a formula.
  function csvField(value) {
    var text = String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function buildCsv(list) {
    var lines = [['Date', 'Category', 'Amount']];
    sortByDateDesc(list).forEach(function (expense) {
      lines.push([expense.date, expense.category, formatCents(expense.cents)]);
    });
    // The BOM makes spreadsheets read non-ASCII category names correctly.
    return '\uFEFF' + lines.map(function (line) {
      return line.map(csvField).join(',');
    }).join('\r\n') + '\r\n';
  }

  function downloadCsv() {
    var csv = buildCsv(load());
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'expenses.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 0);
  }

  function render() {
    var list = load();

    var total = list.reduce(function (sum, expense) { return sum + expense.cents; }, 0);
    totalEl.textContent = formatCents(total);

    var months = sumBy(list, function (e) { return e.date.slice(0, 7); })
      .sort(function (a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; });
    var categories = sumBy(list, function (e) { return e.category; })
      .sort(function (a, b) { return b.cents - a.cents || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0); });

    renderChart(monthChart, months);
    renderTable(monthRows, months);
    renderChart(categoryChart, categories);
    renderTable(categoryRows, categories);

    reportBody.hidden = list.length === 0;
    emptyEl.hidden = list.length > 0;
  }

  csvBtn.addEventListener('click', downloadCsv);

  render();
})();
