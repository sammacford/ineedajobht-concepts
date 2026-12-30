/* saved-sync.js — ITEM 5, PIECE 3
   Syncs saved jobs with the member's account via the deployed save-job
   edge function. Device-local saving is untouched when signed out.
   Loads after app.js on every page: tap-sync runs site-wide; the account
   merge runs only on the saved page (renderSaved() is not page-guarded).
   Depends on app.js globals: isSaved(id), renderSaved(), SAVED.
*/
(function () {
  'use strict';

  var SUPABASE_URL = 'https://srzrzkpuiljbpzxcpvku.supabase.co';
  var SAVE_JOB_URL = SUPABASE_URL + '/functions/v1/save-job';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyenJ6a3B1aWxqYnB6eGNwdmt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyMTQyMzIsImV4cCI6MjExMzc5MDIzMn0.SwfCMYLl7FT5XVzII17bL4eyTMoyLUxPCROqilXS-_g';

  var STORAGE_KEY = 'ijhtSaved';
  var SESSION_KEY = 'ijhtSession';
  var NOTE_ID = 'savedSyncNote';

  var NOTE_SIGNED_IN = 'Signed in — your saved jobs are kept with your account, and they also stay on this device.';
  var NOTE_SIGNED_OUT = 'Saved on this device. Sign in to keep saved jobs on your account.';
  var NOTE_LOAD_FAILED = 'Signed in — we could not load your account\'s saved jobs.';

  var memberIdPromise = null;

  function setNote(text) {
    var note = document.getElementById(NOTE_ID);
    if (note) note.textContent = text;
  }

  function getSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var session = JSON.parse(raw);
      if (!session || !session.access_token || !session.user || !session.user.email) return null;
      return session;
    } catch (err) {
      return null;
    }
  }

  function readLocalSaved() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch (err) {
      return [];
    }
  }

  function getMemberId(session) {
    if (memberIdPromise) return memberIdPromise;
    memberIdPromise = fetch(
      SUPABASE_URL + '/rest/v1/assistant_members?email=eq.' +
        encodeURIComponent(session.user.email) + '&select=id',
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: 'Bearer ' + session.access_token
        }
      }
    )
      .then(function (res) {
        if (!res.ok) throw new Error('member lookup failed: ' + res.status);
        return res.json();
      })
      .then(function (rows) {
        if (!rows || !rows.length || !rows[0].id) throw new Error('no member row');
        return rows[0].id;
      })
      .catch(function (err) {
        memberIdPromise = null;
        throw err;
      });
    return memberIdPromise;
  }

  function callSaveJob(session, memberId, action, siteId) {
    var body = { member_id: memberId, action: action };
    if (typeof siteId !== 'undefined') body.job_site_id = siteId;
    return fetch(SAVE_JOB_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + session.access_token
      },
      body: JSON.stringify(body)
    })
      .then(function (res) {
        if (!res.ok) throw new Error('save-job failed: ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || data.ok !== true) throw new Error('save-job returned ok !== true');
        return data;
      });
  }

  // A makeJob id is the job's site_id (a number) when the row has one,
  // otherwise 'row-<jobs.id>'. All-digits data-save IS the site_id.
  function resolveSiteId(dataSave, session) {
    if (/^\d+$/.test(String(dataSave))) {
      return Promise.resolve(parseInt(dataSave, 10));
    }
    if (String(dataSave).indexOf('row-') === 0) {
      var restId = String(dataSave).slice(4);
      return fetch(
        SUPABASE_URL + '/rest/v1/jobs?id=eq.' + encodeURIComponent(restId) + '&select=site_id',
        {
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: 'Bearer ' + session.access_token
          }
        }
      )
        .then(function (res) {
          if (!res.ok) throw new Error('job lookup failed: ' + res.status);
          return res.json();
        })
        .then(function (rows) {
          if (!rows || !rows.length || rows[0].site_id == null) {
            throw new Error('no site_id for ' + dataSave);
          }
          return rows[0].site_id;
        });
    }
    return Promise.reject(new Error('unrecognised data-save value: ' + dataSave));
  }

  // Tap-sync. Capture phase, so willSave is computed BEFORE app.js's own
  // delegated handler toggles the save. The id is normalized exactly as
  // app.js normalizes it before isSaved: 'row-N' stays a string, anything
  // else becomes a Number (SAVED holds numbers for site_id jobs).
  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest
      ? event.target.closest('[data-save]')
      : null;
    if (!button) return;

    var session = getSession();
    if (!session) return; // Signed out: device-local saving is untouched.

    var rawId = button.getAttribute('data-save');
    var makeJobId = /^row-[0-9]+$/.test(String(rawId)) ? String(rawId) : Number(rawId);
    var willSave;
    try {
      willSave = !isSaved(makeJobId);
    } catch (err) {
      return;
    }

    resolveSiteId(rawId, session)
      .then(function (siteId) { return getMemberId(session).then(function (memberId) { return { siteId: siteId, memberId: memberId }; }); })
      .then(function (resolved) {
        return callSaveJob(session, resolved.memberId, willSave ? 'save' : 'unsave', resolved.siteId);
      })
      .catch(function (err) {
        console.warn('[saved-sync] account sync failed for', rawId, err);
      });
  }, true);

  // Merge the account's saved site_ids into local storage, then refresh
  // the render. The save-job list response field is 'saved' (verified
  // live: {"ok":true,"saved":[5677]}). app.js keeps SAVED and localStorage
  // in step by mutating SAVED then persisting, so this merge does the same.
  function mergeAccountSaves(session) {
    return getMemberId(session)
      .then(function (memberId) { return callSaveJob(session, memberId, 'list'); })
      .then(function (data) {
        var siteIds = (data && data.saved) || [];
        if (!Array.isArray(siteIds)) siteIds = [];
        siteIds = siteIds
          .map(function (n) { return parseInt(n, 10); })
          .filter(function (n) { return !isNaN(n); });
        if (!siteIds.length) return;

        return Promise.all(siteIds.map(function (siteId) {
          return fetch(
            SUPABASE_URL + '/rest/v1/jobs?site_id=eq.' + siteId + '&select=id,site_id',
            {
              headers: {
                apikey: SUPABASE_ANON_KEY,
                Authorization: 'Bearer ' + session.access_token
              }
            }
          )
            .then(function (res) {
              if (!res.ok) throw new Error('job lookup failed: ' + res.status);
              return res.json();
            })
            .then(function (rows) {
              if (!rows || !rows.length) return null;
              return rows[0].site_id != null ? rows[0].site_id : 'row-' + rows[0].id;
            })
            .catch(function (err) {
              console.warn('[saved-sync] could not map site_id', siteId, err);
              return null;
            });
        })).then(function (makeJobIds) {
          var localSaved = readLocalSaved();
          var changed = false;
          makeJobIds.forEach(function (id) {
            if (id === null || id === undefined) return;
            if (localSaved.indexOf(id) === -1) {
              localSaved.push(id);
              changed = true;
            }
            try {
              if (typeof SAVED !== 'undefined' && Array.isArray(SAVED) && SAVED.indexOf(id) === -1) {
                SAVED.push(id);
              }
            } catch (err) { /* fall through: renderSaved() is called below */ }
          });
          if (changed) {
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(localSaved)); } catch (err) {}
          }
          if (typeof renderSaved === 'function') renderSaved();
        });
      });
  }

  // Saved-page only: renderSaved()'s empty branch writes
  // document.getElementById('savedList').innerHTML with no guard and
  // throws on every other page. Tap-sync above still runs site-wide.
  function init() {
    if (!document.getElementById('savedList')) return;

    var session = getSession();
    if (!session) {
      setNote(NOTE_SIGNED_OUT);
      return;
    }
    setNote(NOTE_SIGNED_IN);
    mergeAccountSaves(session).catch(function (err) {
      console.warn('[saved-sync] could not load account saved jobs', err);
      setNote(NOTE_LOAD_FAILED);
    });
  }

  init();
})();
