(function () {
  "use strict";
  var SUPABASE_URL = "https://srzrzkpuiljbpzxcpvku.supabase.co";
  var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyenJ6a3B1aWxqYnB6eGNwdmt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyMTQyMzIsImV4cCI6MjExMzc5MDIzMn0.SwfCMYLl7FT5XVzII17bL4eyTMoyLUxPCROqilXS-_g";
  var COLUMNS = "id,site_id,source,status,title,company,company_key,location_text,distance_mi,category,tags,pay_min,pay_max,pay_period,pay_text_raw,pay_is_estimate,description_snippet,apply_url,posted_at,expires_at,job_type";
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function normalizeTitle(title) { return String(title || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " "); }
  function rolePosted(row) { var t = Date.parse(row.posted_at || ""); return isFinite(t) ? t : -Infinity; }
  function roleDistance(row) { var v = row.distance_mi; if (v == null || String(v).trim() === "") return Infinity; var d = Number(v); return isFinite(d) && d >= 0 ? d : Infinity; }
  function groupRoles(rows) {
    var map = {}; var order = [];
    rows.forEach(function (row, index) {
      var title = String(row.title || "").trim();
      var k = normalizeTitle(title) || "__untitled_" + index;
      if (!map[k]) { map[k] = { title: title || "Untitled role", rows: [], newest: rolePosted(row) }; order.push(k); }
      var g = map[k];
      if (rolePosted(row) > g.newest) { g.newest = rolePosted(row); g.title = title || g.title; }
      g.rows.push(row);
    });
    var groups = order.map(function (k) { return map[k]; });
    groups.forEach(function (g) {
      g.rows.sort(function (a, b) { return roleDistance(a) - roleDistance(b) || rolePosted(b) - rolePosted(a); });
    });
    groups.sort(function (a, b) { return b.newest - a.newest; });
    return groups;
  }
  var key = new URLSearchParams(location.search).get("key") || "";
  function boot() {
    var nameEl = document.getElementById("companyName");
    var metaEl = document.getElementById("companyMeta");
    var locEl = document.getElementById("companyLocations");
    var jobsEl = document.getElementById("companyJobs");
    var emptyEl = document.getElementById("companyEmpty");
    if (!key) { if (metaEl) metaEl.textContent = "No company was selected."; if (emptyEl) emptyEl.hidden = false; return; }
    var url = SUPABASE_URL + "/rest/v1/jobs?status=eq.live&company_key=eq." + encodeURIComponent(key) + "&order=posted_at.desc&select=" + encodeURIComponent(COLUMNS);
    var exactTotal = NaN;
    fetch(url, { headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": "Bearer " + SUPABASE_ANON_KEY, "Prefer": "count=exact" } })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); var cr = r.headers.get("content-range"); if (cr && cr.indexOf("/") >= 0) exactTotal = Number(cr.split("/").pop()); return r.json(); })
      .then(function (rows) {
        rows = rows || [];
        if (!rows.length) {
          if (nameEl) nameEl.textContent = "Company jobs";
          if (metaEl) metaEl.textContent = "No live jobs from this employer were found.";
          if (emptyEl) emptyEl.hidden = false;
          return;
        }
        var name = rows[0].company || key;
        if (nameEl) nameEl.textContent = name;
        document.title = name + " jobs — I Need a Job Houston Texas";
        var jobCount = isFinite(exactTotal) ? exactTotal : rows.length;
        var groups = groupRoles(rows);
        if (metaEl) metaEl.textContent = groups.length > 1
          ? groups.length + " roles \u00b7 " + jobCount + (jobCount === 1 ? " opening" : " openings") + " on the board right now."
          : jobCount + (jobCount === 1 ? " opening" : " openings") + " on the board right now.";
        var locations = [];
        rows.forEach(function (row) { if (row.location_text && locations.indexOf(row.location_text) === -1) locations.push(row.location_text); });
        if (locEl && locations.length) locEl.textContent = "Locations: " + locations.join(" · ");
        function renderRow(row) {
          if (typeof window.listingCard === "function") {
            try {
              var made = typeof window.makeJob === "function" ? window.makeJob(row, new Date().toISOString().slice(0, 10)) : row;
              return window.listingCard(made);
            } catch (e) {}
          }
          var pay = row.pay_text_raw ? esc(row.pay_text_raw) + (row.pay_is_estimate ? " (estimated)" : "") : "Pay not listed";
          return '<article class="job-card"><h3><a href="../job/?id=' + encodeURIComponent(row.site_id) + '">' + esc(row.title) + "</a></h3><p>" + esc(row.location_text || "") + "</p><p>" + pay + "</p></article>";
        }
        jobsEl.innerHTML = groups.map(function (g) {
          var locs = [];
          g.rows.forEach(function (r) { if (r.location_text && locs.indexOf(r.location_text) === -1) locs.push(r.location_text); });
          var head = groups.length > 1 ? "<h2>" + esc(g.title) + "</h2>" + (locs.length > 1 ? "<p>" + locs.length + " locations</p>" : "") : "";
          return head + g.rows.map(renderRow).join("");
        }).join("");
      })
      .catch(function () {
        if (metaEl) metaEl.textContent = "We could not load this employer's jobs right now. Please try again.";
        if (emptyEl) emptyEl.hidden = false;
      });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
