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
    fetch(url, { headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": "Bearer " + SUPABASE_ANON_KEY } })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) {
        rows = rows || [];
        var todayISO = new Date().toISOString().slice(0, 10);
        // Expiry parity with app.js activeRow: drop rows the board would hide,
        // before grouping, counting, and locations.
        rows = rows.filter(function (row) {
          if (!row.expires_at) return true;
          return String(row.expires_at).slice(0, 10) >= todayISO;
        });
        if (!rows.length) {
          if (nameEl) nameEl.textContent = "Company jobs";
          if (metaEl) metaEl.textContent = "No live jobs from this employer were found.";
          if (emptyEl) emptyEl.hidden = false;
          return;
        }
        var name = rows[0].company || key;
        if (nameEl) nameEl.textContent = name;
        document.title = name + " jobs — I Need a Job Houston Texas";
        // One count basis: the rows remaining after the expiry filter.
        var jobCount = rows.length;
        var groups = groupRoles(rows);
        if (metaEl) metaEl.textContent = groups.length > 1
          ? groups.length + " roles · " + jobCount + (jobCount === 1 ? " opening" : " openings") + " on the board right now."
          : jobCount + (jobCount === 1 ? " opening" : " openings") + " on the board right now.";
        // Distinct CLEANED areas from the made jobs (makeJob output's .a field).
        // An empty area contributes no location.
        function cleanedArea(row) {
          try {
            if (typeof window.makeJob !== "function") return "";
            var made = window.makeJob(row, todayISO);
            return made && made.a ? String(made.a).trim() : "";
          } catch (e) { return ""; }
        }
        function distinctAreas(list) {
          var out = [];
          list.forEach(function (row) {
            var a = cleanedArea(row);
            if (a && out.indexOf(a) === -1) out.push(a);
          });
          return out;
        }
        var locations = distinctAreas(rows);
        if (locEl && locations.length) locEl.textContent = "Locations: " + locations.join(" · ");
        function renderRow(row) {
          try {
            return window.jobCard(window.makeJob(row, todayISO));
          } catch (e) {
            return "";
          }
        }
        function dedupeRows(rows) {
          var byArea = {};
          var order = [];
          rows.forEach(function (row, idx) {
            var job = window.makeJob(row, todayISO) || {};
            var area = job.a ? String(job.a).trim() : "";
            var key = area ? "area:" + area.toLowerCase() : "row:" + (job.id != null ? job.id : idx);
            var mi = parseFloat(job.mi);
            if (!isFinite(mi)) mi = Infinity;
            var postedAt = Date.parse(row.posted_at) || 0;
            var cur = byArea[key];
            if (!cur) { byArea[key] = { row: row, mi: mi, postedAt: postedAt }; order.push(key); }
            else if (mi < cur.mi || (mi === cur.mi && postedAt > cur.postedAt)) { cur.row = row; cur.mi = mi; cur.postedAt = postedAt; }
          });
          return order.map(function (k) { return byArea[k].row; });
        }
        function variantRow(row) {
          var j = window.makeJob(row, todayISO) || {};
          var parts = [];
          if (j.a) parts.push('<span class="variant-area">' + esc(String(j.a)) + "</span>");
          if (j.mi != null && isFinite(Number(j.mi))) parts.push('<span class="variant-distance">' + esc(String(j.mi)) + " mi</span>");
          if (typeof j.pay === "string" && j.pay.trim()) parts.push('<span class="variant-pay">' + esc(j.pay.trim()) + "</span>");
          var posted = "";
          if (typeof window.postedLabel === "function") { try { posted = window.postedLabel(j) || ""; } catch (e) { posted = ""; } }
          if (posted) parts.push('<span class="variant-posted">' + esc(posted) + "</span>");
          var id = j.id != null ? j.id : row.site_id;
          parts.push('<a href="../job/?id=' + encodeURIComponent(id) + '">View job</a>');
          return '<p class="variant-row">' + parts.join(" · ") + "</p>";
        }
        jobsEl.innerHTML = groups.map(function (g) {
          var rows = dedupeRows(g.rows);
          if (rows.length <= 1) return rows.map(renderRow).join("");
          var head = "<h2>" + esc(g.title) + "</h2>" + "<p>" + rows.length + " locations</p>";
          return head + rows.map(function (row) { return variantRow(row); }).join("");
        }).join("");
      })
      .catch(function () {
        if (metaEl) metaEl.textContent = "We could not load this employer's jobs right now. Please try again.";
        if (emptyEl) emptyEl.hidden = false;
      });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
