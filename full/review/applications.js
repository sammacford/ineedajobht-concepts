(function () {
  "use strict";
  var SUPABASE_URL = "https://srzrzkpuiljbpzxcpvku.supabase.co";
  var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyenJ6a3B1aWxqYnB6eGNwdmt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyMTQyMzIsImV4cCI6MjExMzc5MDIzMn0.SwfCMYLl7FT5XVzII17bL4eyTMoyLUxPCROqilXS-_g";
  var TOKEN_KEY = "ineedajobht.reviewToken";
  function token() { try { return sessionStorage.getItem(TOKEN_KEY); } catch (e) { return null; } }
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function authHeaders() {
    return { "apikey": SUPABASE_ANON_KEY, "Authorization": "Bearer " + token(), "Content-Type": "application/json" };
  }
  function loadApplications() {
    var list = document.getElementById("applicationList");
    var note = document.getElementById("applicationNote");
    if (!list || !token()) return;
    list.innerHTML = "<p class=\"muted\">Loading applications…</p>";
    fetch(SUPABASE_URL + "/rest/v1/job_applications?order=job_site_id.asc,created_at.desc&select=id,job_site_id,applicant_name,applicant_email,message,created_at", { headers: authHeaders() })
      .then(function (r) { if (!r.ok) throw new Error("Applications HTTP " + r.status); return r.json(); })
      .then(function (apps) {
        apps = apps || [];
        if (!apps.length) { list.innerHTML = "<p class=\"muted\">No applications yet.</p>"; if (note) note.textContent = ""; return; }
        var siteIds = [];
        apps.forEach(function (a) { if (siteIds.indexOf(a.job_site_id) === -1) siteIds.push(a.job_site_id); });
        var q = siteIds.map(function (s) { return "site_id.eq." + s; }).join(",");
        return fetch(SUPABASE_URL + "/rest/v1/jobs?or=(" + encodeURIComponent(q) + ")&select=site_id,title,company", { headers: authHeaders() })
          .then(function (r) { return r.ok ? r.json() : []; })
          .then(function (jobs) {
            var bySite = {};
            (jobs || []).forEach(function (j) { bySite[j.site_id] = j; });
            var groups = {};
            apps.forEach(function (a) { (groups[a.job_site_id] = groups[a.job_site_id] || []).push(a); });
            list.innerHTML = Object.keys(groups).map(function (siteId) {
              var job = bySite[siteId] || {};
              var items = groups[siteId].map(function (a) {
                return "<article class=\"sub\"><p><strong>" + esc(a.applicant_name) + "</strong> &middot; <a href=\"mailto:" + encodeURIComponent(a.applicant_email) + "\">" + esc(a.applicant_email) + "</a> &middot; " + esc(new Date(a.created_at).toLocaleString("en-US")) + "</p><p style=\"white-space:pre-wrap\">" + esc(a.message) + "</p></article>";
              }).join("");
              return "<section class=\"sub\"><h3>" + esc(job.title || ("Job " + siteId)) + " — " + esc(job.company || "") + "</h3><p class=\"muted\">" + groups[siteId].length + (groups[siteId].length === 1 ? " application" : " applications") + ' · <a href="../job/?id=' + encodeURIComponent(siteId) + '">View live job</a></p>' + items + "</section>";
            }).join("");
            if (note) note.textContent = apps.length + (apps.length === 1 ? " application" : " applications") + " in total.";
          });
      })
      .catch(function (e) { list.innerHTML = "<p class=\"muted\">Could not load applications: " + esc(e.message) + "</p>"; });
  }
  document.addEventListener("click", function (e) {
    if (e.target && e.target.id === "showApplicationsBtn") loadApplications();
    if (e.target && e.target.id === "refreshApplicationsBtn") loadApplications();
  });
  window.IJHT_LOAD_APPLICATIONS = loadApplications;
})();
