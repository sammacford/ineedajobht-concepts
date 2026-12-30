(function () {
  "use strict";
  var SUPABASE_URL = "https://srzrzkpuiljbpzxcpvku.supabase.co";
  var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyenJ6a3B1aWxqYnB6eGNwdmt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyMTQyMzIsImV4cCI6MjExMzc5MDIzMn0.SwfCMYLl7FT5XVzII17bL4eyTMoyLUxPCROqilXS-_g";
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function boot(mount) {
    var id = new URLSearchParams(location.search).get("id") || "";
    if (!/^\d+$/.test(id)) return;
    fetch(SUPABASE_URL + "/rest/v1/jobs?site_id=eq." + encodeURIComponent(id) + "&select=site_id,source,title,company", {
      headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": "Bearer " + SUPABASE_ANON_KEY }
    })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) {
        var job = rows && rows[0];
        if (!job || job.source !== "employer") { mount.innerHTML = "<p>The application form is not available for this job.</p>"; return; }
        mount.innerHTML =
          '<form id="applyForm" class="apply-form" novalidate>' +
          "<h3>Apply on this site</h3>" +
          "<p>Your application goes to the employer through this board. We do not ask for your phone number.</p>" +
          '<p class="notice" id="applyNotice" role="status" hidden></p>' +
          '<div><label for="applicant_name">Your name</label><input id="applicant_name" name="applicant_name" type="text" autocomplete="name" required maxlength="120"></div>' +
          '<div><label for="applicant_email">Your email</label><input id="applicant_email" name="applicant_email" type="email" autocomplete="email" required maxlength="160"></div>' +
          '<div><label for="applicant_message">Message to the employer</label><textarea id="applicant_message" name="applicant_message" rows="5" required minlength="20" maxlength="4000" placeholder="A short note about why you are a good fit for this job."></textarea></div>' +
          '<div><button class="btn primary" type="submit">Send application</button></div>' +
          "</form>";
        var form = document.getElementById("applyForm");
        var noticeEl = document.getElementById("applyNotice");
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          var name = String(document.getElementById("applicant_name").value || "").trim();
          var email = String(document.getElementById("applicant_email").value || "").trim();
          var message = String(document.getElementById("applicant_message").value || "").trim();
          function show(msg, isError) {
            noticeEl.hidden = false;
            noticeEl.textContent = msg;
            noticeEl.style.borderLeftColor = isError ? "#b3261e" : "#0f243c";
          }
          if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 20) {
            show("Please add your name, a valid email, and a message of at least 20 characters.", true);
            return;
          }
          fetch(SUPABASE_URL + "/rest/v1/job_applications", {
            method: "POST",
            headers: {
              "apikey": SUPABASE_ANON_KEY,
              "Authorization": "Bearer " + SUPABASE_ANON_KEY,
              "Content-Type": "application/json",
              "Prefer": "return=minimal"
            },
            body: JSON.stringify({ job_site_id: Number(job.site_id), applicant_name: name, applicant_email: email, message: message })
          }).then(function (r) {
            if (r.status !== 201) throw new Error("Application HTTP " + r.status);
            // return=minimal: success has no body to parse.
          }).then(function () {
            form.innerHTML = "<h3>Application sent</h3><p>Thanks — your application for <strong>" + esc(job.title) + "</strong> at <strong>" + esc(job.company) + "</strong> was sent to the employer. They will contact you at the email you provided if they want to take it further.</p>";
          }).catch(function () {
            show("Sorry — we could not send your application. Please check your connection and try again.", true);
          });
        });
      })
      .catch(function () { mount.innerHTML = "<p>The application form could not load — please try again later.</p>"; });
  }
  // #onsiteApply is rendered by app.js only after its jobs fetch resolves,
  // so wait for the mount (250 ms polls, ~15 s cap) instead of looking once.
  var tries = 0;
  var timer = setInterval(function () {
    var mount = document.getElementById("onsiteApply");
    if (mount) { clearInterval(timer); boot(mount); return; }
    if (++tries >= 60) clearInterval(timer);
  }, 250);
})();
