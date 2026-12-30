(function () {
  "use strict";
  // Current public anon key from full/app.js (project srzrzkpuiljbpzxcpvku).
  var SUPABASE_URL = "https://srzrzkpuiljbpzxcpvku.supabase.co";
  var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyenJ6a3B1aWxqYnB6eGNwdmt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyMTQyMzIsImV4cCI6MjExMzc5MDIzMn0.SwfCMYLl7FT5XVzII17bL4eyTMoyLUxPCROqilXS-_g";
  var TOKEN_KEY = "ineedajobht.reviewToken";
  var loginCard = document.getElementById("loginCard");
  var reviewCard = document.getElementById("reviewCard");
  var notice = document.getElementById("notice");
  var list = document.getElementById("reviewList");
  function token() { try { return sessionStorage.getItem(TOKEN_KEY); } catch (e) { return null; } }
  function showNotice(message, isError) {
    notice.hidden = false;
    notice.textContent = message;
    notice.classList.toggle("error", !!isError);
  }
  function clearNotice() { notice.hidden = true; notice.textContent = ""; }
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function slug(value) {
    return String(value || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "job";
  }
  function authHeaders() {
    return {
      "apikey": SUPABASE_ANON_KEY,
      "Authorization": "Bearer " + token(),
      "Content-Type": "application/json"
    };
  }
  function rest(path, options) {
    options = options || {};
    var headers = authHeaders();
    // POST and PATCH writes must return the written row: without this header
    // PostgREST returns an empty body and parsing it as JSON would throw
    // even though the write succeeded.
    var method = String(options.method || "GET").toUpperCase();
    if (method === "POST" || method === "PATCH") {
      headers["Prefer"] = "return=representation";
    }
    options.headers = headers;
    return fetch(SUPABASE_URL + path, options).then(function (response) {
      return response.text().then(function (text) {
        var data = null;
        if (text) {
          try { data = JSON.parse(text); } catch (e) { data = null; }
        }
        if (!response.ok) throw new Error((data && data.message) || ("Request failed (HTTP " + response.status + ")."));
        return data;
      });
    });
  }
  // Parse pay only when the format is unambiguous. Never estimate.
  // Accepts: $18/hr, $18 per hour, $18-$22 per hour, $45,000/year, $45,000 - $55,000 per year.
  // Anything else returns nulls and keeps pay_text exactly as written.
  function parsePay(raw) {
    var result = { pay_min: null, pay_max: null, pay_period: null };
    if (!raw) return result;
    var text = String(raw).trim().toLowerCase().replace(/,/g, "");
    var match = text.match(/^\$?(\d+(?:\.\d{1,2})?)(?:\s*-\s*\$?(\d+(?:\.\d{1,2})?))?\s*(?:\/|per\s+)?(hour|hr|year|yr|week|month|day)$/);
    if (!match) return result;
    var min = parseFloat(match[1]);
    var max = match[2] ? parseFloat(match[2]) : null;
    if (!isFinite(min) || (max !== null && (!isFinite(max) || max < min))) return { pay_min: null, pay_max: null, pay_period: null };
    var period = match[3];
    if (period === "hr") period = "hour";
    if (period === "yr") period = "year";
    result.pay_min = min;
    result.pay_max = max;
    result.pay_period = period;
    return result;
  }
  function setSignedIn(signedIn) {
    loginCard.hidden = signedIn;
    reviewCard.hidden = !signedIn;
  }
  function field(label, value) {
    return "<dt>" + escapeHtml(label) + "</dt><dd>" + escapeHtml(value == null || value === "" ? "—" : value) + "</dd>";
  }
  function render(rows) {
    list.innerHTML = "";
    if (!rows.length) {
      list.innerHTML = "<p class=\"muted\">No pending submissions.</p>";
      return;
    }
    rows.forEach(function (row) {
      var parsed = parsePay(row.pay_text);
      var payLine = row.pay_text || "—";
      if (row.pay_text && parsed.pay_min !== null) {
        payLine += "  →  $" + parsed.pay_min + (parsed.pay_max !== null ? "–$" + parsed.pay_max : "") + " / " + parsed.pay_period;
      } else if (row.pay_text) {
        payLine += "  →  (pay shown exactly as written; no min/max parsed)";
      }
      var article = document.createElement("article");
      article.className = "sub";
      article.innerHTML =
        "<h3>" + escapeHtml(row.job_title) + "</h3>" +
        "<p class=\"muted\">" + escapeHtml(row.company_name) + " · Submitted " + escapeHtml(row.created_at || "") + "</p>" +
        "<dl>" +
        field("Contact email", row.contact_email) +
        field("Category", row.category) +
        field("Location", row.location_text) +
        field("Plan", row.plan) +
        "<dt>Pay</dt><dd class=\"pay-preview\">" + escapeHtml(payLine) + "</dd>" +
        field("Description", row.description) +
        "</dl>" +
        "<div class=\"actions\">" +
        "<button class=\"btn btn-primary\" type=\"button\" data-approve=\"" + escapeHtml(row.id) + "\">Approve and publish</button>" +
        "<button class=\"btn btn-ghost\" type=\"button\" data-reject=\"" + escapeHtml(row.id) + "\">Reject</button>" +
        "<a class=\"btn btn-ghost\" href=\"mailto:" + encodeURIComponent(row.contact_email) + "?subject=" + encodeURIComponent("Your job listing: " + row.job_title) + "\">Email employer</a>" +
        "</div>";
      list.appendChild(article);
    });
  }
  function loadPending() {
    clearNotice();
    list.innerHTML = "<p class=\"muted\">Loading…</p>";
    return rest("/rest/v1/job_submissions?status=eq.pending_review&order=created_at.asc&select=id,company_name,contact_email,job_title,category,location_text,pay_text,plan,description,status,created_at")
      .then(render)
      .catch(function (error) { showNotice(error.message, true); list.innerHTML = ""; });
  }
  function approve(id) {
    clearNotice();
    showNotice("Publishing…");
    return rest("/rest/v1/job_submissions?id=eq." + encodeURIComponent(id) + "&select=id,company_name,contact_email,job_title,category,location_text,pay_text,plan,description,status,created_at")
      .then(function (rows) {
        if (!rows || !rows.length) throw new Error("That submission is no longer pending.");
        var sub = rows[0];
        if (sub.status !== "pending_review") throw new Error("That submission is no longer pending.");
        var parsed = parsePay(sub.pay_text);
        var now = new Date();
        var expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        // id and site_id are omitted on purpose: jobs.id is GENERATED ALWAYS
        // AS IDENTITY and jobs.site_id is an integer with a sequence default,
        // so the database assigns both.
        var job = {
          source: "employer",
          source_id: String(sub.id),
          title: sub.job_title,
          company: sub.company_name,
          company_key: slug(sub.company_name),
          location_text: sub.location_text,
          zip: null,
          lat: null,
          lng: null,
          distance_mi: null,
          category: sub.category,
          tags: null,
          pay_min: parsed.pay_min,
          pay_max: parsed.pay_max,
          pay_period: parsed.pay_period,
          pay_text_raw: sub.pay_text || null,
          pay_is_estimate: false,
          description_snippet: String(sub.description || "").trim().slice(0, 300),
          apply_url: null,
          posted_at: now.toISOString(),
          expires_at: expires.toISOString(),
          status: "live",
          confidence: null,
          job_type: null,
          qualifications: null,
          description_full: sub.description
        };
        // Insert the live job first; only then mark the submission approved.
        // With Prefer: return=representation the insert returns the created
        // row, including its database-assigned integer site_id.
        return rest("/rest/v1/jobs", { method: "POST", body: JSON.stringify(job) }).then(function (created) {
          var createdRow = Array.isArray(created) ? created[0] : created;
          var siteId = createdRow ? createdRow.site_id : null;
          if (siteId == null) throw new Error("The job was created but the database did not return its site_id.");
          return rest("/rest/v1/job_submissions?id=eq." + encodeURIComponent(sub.id), {
            method: "PATCH",
            body: JSON.stringify({ status: "approved" })
          }).then(function () { return siteId; });
        });
      })
      .then(function (siteId) {
        showNotice("Published. Live job site_id: " + siteId + " — view it at /full/job/?id=" + siteId);
        return loadPending();
      })
      .catch(function (error) { showNotice("Could not publish: " + error.message, true); });
  }
  function reject(id) {
    if (!window.confirm("Reject this submission? It will not be published.")) return;
    clearNotice();
    rest("/rest/v1/job_submissions?id=eq." + encodeURIComponent(id), {
      method: "PATCH",
      body: JSON.stringify({ status: "rejected" })
    }).then(function () { showNotice("Submission rejected."); return loadPending(); })
      .catch(function (error) { showNotice("Could not reject: " + error.message, true); });
  }
  document.getElementById("loginForm").addEventListener("submit", function (event) {
    event.preventDefault();
    clearNotice();
    var email = document.getElementById("reviewEmail").value.trim();
    var password = document.getElementById("reviewPassword").value;
    fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { "apikey": SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: password })
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok) throw new Error((data && data.msg) || "Sign-in failed.");
        return data;
      });
    }).then(function (data) {
      try { sessionStorage.setItem(TOKEN_KEY, data.access_token); } catch (e) {}
      setSignedIn(true);
      return loadPending();
    }).catch(function (error) { showNotice(error.message, true); });
  });
  document.getElementById("signOutBtn").addEventListener("click", function () {
    try { sessionStorage.removeItem(TOKEN_KEY); } catch (e) {}
    setSignedIn(false);
    list.innerHTML = "";
  });
  document.getElementById("refreshBtn").addEventListener("click", loadPending);
  list.addEventListener("click", function (event) {
    var approveBtn = event.target.closest("[data-approve]");
    var rejectBtn = event.target.closest("[data-reject]");
    if (approveBtn) approve(approveBtn.getAttribute("data-approve"));
    if (rejectBtn) reject(rejectBtn.getAttribute("data-reject"));
  });
  if (token()) { setSignedIn(true); loadPending(); } else { setSignedIn(false); }
})();
