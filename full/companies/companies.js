// Companies directory: one paginated Supabase query, aggregated client-side.
// No per-company queries are made.
(function () {
  'use strict';

  var SUPABASE_URL = 'https://srzrzkpuiljbpzxcpvku.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyenJ6a3B1aWxqYnB6eGNwdmt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyMTQyMzIsImV4cCI6MjExMzc5MDIzMn0.SwfCMYLl7FT5XVzII17bL4eyTMoyLUxPCROqilXS-_g';

  var PAGE_SIZE = 1000;
  var listEl = document.getElementById('company-list');
  var countEl = document.getElementById('company-count');
  var statusEl = document.getElementById('company-status');
  var searchEl = document.getElementById('company-search');
  var allCompanies = [];

  // Today's date, local YYYY-MM-DD, for the board's expiry rule:
  // a row counts when expires_at is null or its date is >= today.
  function todayString() {
    return new Date().toLocaleDateString('en-CA');
  }

  function fetchPage(from) {
    var url = SUPABASE_URL +
      '/rest/v1/jobs?status=eq.live&select=company,company_key,expires_at';
    return fetch(url, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
        'Accept': 'application/json',
        'Range': from + '-' + (from + PAGE_SIZE - 1)
      }
    }).then(function (response) {
      if (!response.ok) {
        throw new Error('Supabase request failed: ' + response.status);
      }
      return response.json();
    });
  }

  function loadAllRows() {
    var rows = [];
    var from = 0;

    function next() {
      return fetchPage(from).then(function (page) {
        rows = rows.concat(page);
        // A short page is the last page; a full 1,000-row page may
        // be followed by more, so keep going until one comes back short.
        if (page.length < PAGE_SIZE) {
          return rows;
        }
        from += PAGE_SIZE;
        return next();
      });
    }

    return next();
  }

  function aggregate(rows) {
    var today = todayString();
    var byKey = new Map();

    rows.forEach(function (row) {
      if (!row || !row.company_key || !row.company) {
        return;
      }
      // Same expiry rule as the board: null expiry never expires.
      var expiry = row.expires_at ? String(row.expires_at).slice(0, 10) : null;
      if (expiry && expiry < today) {
        return;
      }
      var entry = byKey.get(row.company_key);
      if (!entry) {
        entry = { key: row.company_key, name: row.company, count: 0 };
        byKey.set(row.company_key, entry);
      }
      entry.count += 1;
    });

    // Companies with 0 unexpired rows never enter the map, so they
    // are omitted automatically. Sort A-Z by display name.
    return Array.from(byKey.values()).sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
  }

  function render(companies) {
    listEl.textContent = '';

    if (!companies.length) {
      countEl.textContent = '';
      statusEl.textContent = 'No companies match that search.';
      return;
    }

    statusEl.textContent = '';
    countEl.textContent = companies.length +
      (companies.length === 1 ? ' company' : ' companies') +
      ' hiring in Houston.';

    companies.forEach(function (company) {
      var item = document.createElement('li');
      var link = document.createElement('a');
      link.href = '../company/?key=' + encodeURIComponent(company.key);
      link.textContent = company.name + ' — ' + company.count +
        (company.count === 1 ? ' opening' : ' openings');
      item.appendChild(link);
      listEl.appendChild(item);
    });
  }

  function applySearch() {
    var query = searchEl.value.trim().toLowerCase();
    if (!query) {
      render(allCompanies);
      return;
    }
    render(allCompanies.filter(function (company) {
      return company.name.toLowerCase().indexOf(query) !== -1;
    }));
  }

  searchEl.addEventListener('input', applySearch);

  loadAllRows()
    .then(function (rows) {
      allCompanies = aggregate(rows);
      render(allCompanies);
    })
    .catch(function () {
      countEl.textContent = '';
      listEl.textContent = '';
      statusEl.textContent =
        'We could not load the company list right now. Please try again.';
    });
})();
