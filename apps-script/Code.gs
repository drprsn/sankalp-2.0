/**
 * ==========================================================================
 *  SANKALP 2.0 — BACKEND (Google Apps Script)
 *  Stores registrations in a Google Sheet, PPTs in a Google Drive folder,
 *  serves live website settings, and powers the admin panel.
 *
 *  SETUP (once) — see apps-script/README.md:
 *   1. Paste this file into a new Apps Script project.
 *   2. Run setup() once and allow the permissions.
 *   3. Project Settings → Script properties → add ADMIN_USER and ADMIN_PASS.
 *   4. Deploy → New deployment → Web app → Execute as: Me, Access: Anyone.
 *   5. Put the web-app URL in src/config/event.ts → API_URL, and push.
 *
 *  The admin password is NEVER written in this file or in the website code.
 * ==========================================================================
 */

const REG_SHEET = 'Registrations';
const CONFIG_SHEET = 'Config';
const MAX_FILE_MB = 10;
const ALLOWED_EXT = ['ppt', 'pptx', 'pdf'];
const MAX_MEMBERS = 4;
const MIN_MEMBERS = 2;

const HEADERS = [
  'Team ID', 'Submitted at', 'Team name', 'Problem ID', 'Problem title', 'Team size',
  'Leader name', 'Leader roll no', 'Leader branch', 'Leader batch', 'Leader year', 'Leader section', 'Leader phone', 'Leader email',
  'Member 2', 'Member 3', 'Member 4',
  'All roll numbers', 'PPT file', 'PPT link', 'Status', 'Fee paid', 'Emailed', 'Notes',
];
const COL = Object.fromEntries(HEADERS.map((h, i) => [h, i + 1]));
const STATUSES = ['Submitted', 'Shortlisted', 'Waitlisted', 'Not shortlisted'];

/* ------------------------------------------------------------------ setup */

function setup() {
  const props = PropertiesService.getScriptProperties();
  let ss;
  if (props.getProperty('SHEET_ID')) ss = SpreadsheetApp.openById(props.getProperty('SHEET_ID'));
  else { ss = SpreadsheetApp.create('SANKALP 2.0 — Registrations'); props.setProperty('SHEET_ID', ss.getId()); }

  let reg = ss.getSheetByName(REG_SHEET);
  if (!reg) { reg = ss.getSheets()[0]; reg.setName(REG_SHEET); }
  reg.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#1B3A6B').setFontColor('#ffffff');
  reg.setFrozenRows(1);
  const statusRule = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build();
  reg.getRange(2, COL['Status'], 1000, 1).setDataValidation(statusRule);
  reg.getRange(2, COL['Fee paid'], 1000, 1).insertCheckboxes();

  if (!ss.getSheetByName(CONFIG_SHEET)) {
    const c = ss.insertSheet(CONFIG_SHEET);
    c.getRange(1, 1, 1, 2).setValues([['Key', 'Value (JSON)']]).setFontWeight('bold');
  }

  if (!props.getProperty('FOLDER_ID')) {
    const f = DriveApp.createFolder('SANKALP 2.0 — Round 1 PPTs');
    props.setProperty('FOLDER_ID', f.getId());
  }
  if (!props.getProperty('ASSET_FOLDER_ID')) {
    const a = DriveApp.createFolder('SANKALP 2.0 — Website images');
    a.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    props.setProperty('ASSET_FOLDER_ID', a.getId());
  }
  Logger.log('Sheet: ' + ss.getUrl());
  Logger.log('PPT folder: https://drive.google.com/drive/folders/' + props.getProperty('FOLDER_ID'));
  Logger.log('Now add ADMIN_USER and ADMIN_PASS in Project Settings → Script properties, then Deploy as Web app.');
}

/* --------------------------------------------------------------- helpers */

const ss_ = () => SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
const out_ = (obj) => ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
const clean_ = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 200);
const now_ = () => Date.now();

function getConfig_() {
  const sh = ss_().getSheetByName(CONFIG_SHEET);
  const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues() : [];
  const cfg = {};
  rows.forEach(([k, v]) => { if (k) { try { cfg[k] = JSON.parse(v); } catch (e) { /* skip bad JSON */ } } });
  return cfg;
}

function setConfigKey_(key, value) {
  const sh = ss_().getSheetByName(CONFIG_SHEET);
  const keys = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map((r) => r[0]) : [];
  const i = keys.indexOf(key);
  const json = JSON.stringify(value);
  if (json.length > 49000) throw new Error('Value for "' + key + '" is too large.');
  if (i >= 0) sh.getRange(i + 2, 2).setValue(json); else sh.appendRow([key, json]);
}

function rows_() {
  const sh = ss_().getSheetByName(REG_SHEET);
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, HEADERS.length).getValues().map((r, i) => {
    const o = { _row: i + 2 };
    HEADERS.forEach((h, j) => { o[h] = r[j] instanceof Date ? r[j].toISOString() : r[j]; });
    return o;
  });
}

function isoMs_(s, fallback) { const t = Date.parse(s); return isNaN(t) ? fallback : t; }

function settings_() { return (getConfig_().settings) || {}; }

function checkToken_(token) {
  if (!token) throw new Error('Please log in again.');
  const ok = CacheService.getScriptCache().get('tok_' + token);
  if (!ok) throw new Error('Session expired. Please log in again.');
}

/* ------------------------------------------------------------------- GET */

function doGet(e) {
  try {
    const action = (e.parameter.action || 'config');
    if (action === 'config') return out_(publicConfig_());
    if (action === 'status') return out_(status_(e.parameter.teamId, e.parameter.email));
    return out_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return out_({ ok: false, error: String(err.message || err) });
  }
}

/** Everything the public website needs. Event-day problems stay hidden until the reveal time. */
function publicConfig_() {
  const cfg = getConfig_();
  const s = cfg.settings || {};
  const res = { ok: true, config: {} };
  const PRIVATE = ['whatsappShortlisted', 'whatsappWaitlisted', 'paymentLink'];
  const pubSettings = {}; Object.keys(s).forEach((k) => { if (PRIVATE.indexOf(k) < 0) pubSettings[k] = s[k]; });
  res.config.settings = pubSettings;
  ['updates', 'keyDates', 'schedule', 'problems', 'team', 'judges', 'gallery', 'faq', 'winners'].forEach((k) => { if (cfg[k] !== undefined) res.config[k] = cfg[k]; });
  if (cfg.dayProblems && now_() >= isoMs_(s.dayRevealAt, Infinity)) res.config.dayProblems = cfg.dayProblems;
  if (s.resultsPublished) {
    const pub = (r) => ({ team: r['Team name'], leader: r['Leader name'], dept: r['Leader branch'], ps: r['Problem ID'], paid: r['Fee paid'] === true });
    const all = rows_();
    res.config.shortlist = all.filter((r) => r['Status'] === 'Shortlisted').map(pub);
    res.config.waitlist = all.filter((r) => r['Status'] === 'Waitlisted').map(pub);
  }
  return res;
}

/** A team checks its own status with Team ID + leader email. WhatsApp link only for its own status. */
function status_(teamId, email) {
  teamId = clean_(teamId, 20).toUpperCase(); email = clean_(email, 120).toLowerCase();
  if (!teamId || !email) return { ok: false, error: 'Enter your Team ID and the team leader’s email.' };
  const r = rows_().find((x) => String(x['Team ID']).toUpperCase() === teamId && String(x['Leader email']).toLowerCase() === email);
  if (!r) return { ok: false, error: 'No team found with this Team ID and email.' };
  const s = settings_();
  const published = !!s.resultsPublished;
  const st = published ? r['Status'] : 'Submitted';
  const res = { ok: true, team: r['Team name'], teamId: r['Team ID'], problem: r['Problem ID'], status: st, paid: r['Fee paid'] === true, published };
  if (published && st === 'Shortlisted') { res.whatsapp = s.whatsappShortlisted || ''; res.paymentLink = s.paymentLink || ''; }
  if (published && st === 'Waitlisted') res.whatsapp = s.whatsappWaitlisted || '';
  return res;
}

/* ------------------------------------------------------------------ POST */

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const a = body.action;
    if (a === 'register') { lock.waitLock(20000); return out_(register_(body)); }
    if (a === 'login') return out_(login_(body));
    checkToken_(body.token);
    if (a === 'listRegs') return out_({ ok: true, rows: rows_(), statuses: STATUSES });
    if (a === 'getConfig') return out_({ ok: true, config: getConfig_() });
    if (a === 'saveConfig') { lock.waitLock(20000); setConfigKey_(clean_(body.key, 40), body.value); return out_({ ok: true }); }
    if (a === 'setStatus') { lock.waitLock(20000); return out_(setStatus_(body.updates || [])); }
    if (a === 'notify') return out_(notify_(body.status, !!body.resend));
    if (a === 'uploadImage') return out_(uploadImage_(body));
    return out_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return out_({ ok: false, error: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (e) { /* not held */ }
  }
}

function login_(body) {
  const p = PropertiesService.getScriptProperties();
  const user = p.getProperty('ADMIN_USER'), pass = p.getProperty('ADMIN_PASS');
  if (!user || !pass) return { ok: false, error: 'Admin login is not set up yet (add ADMIN_USER and ADMIN_PASS in Script properties).' };
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('fails') || 0);
  if (fails >= 10) return { ok: false, error: 'Too many attempts. Try again in 10 minutes.' };
  if (body.username !== user || body.password !== pass) { cache.put('fails', String(fails + 1), 600); Utilities.sleep(800); return { ok: false, error: 'Wrong username or password.' }; }
  const token = Utilities.getUuid();
  cache.put('tok_' + token, '1', 6 * 3600);
  return { ok: true, token };
}

/* ------------------------------------------------------------- register */

function register_(b) {
  if (b.website) return { ok: false, error: 'Rejected.' }; // honeypot field — bots fill it
  const s = settings_();
  const opens = isoMs_(s.registrationOpens, isoMs_('2026-11-30T00:00:00+05:30', 0));
  const closes = isoMs_(s.registrationCloses, isoMs_('2026-12-14T23:59:59+05:30', 0));
  if (s.registrationPaused) return { ok: false, error: 'Registration is paused right now. Please try again later.' };
  if (now_() < opens) return { ok: false, error: 'Registration has not opened yet.' };
  if (now_() > closes) return { ok: false, error: 'Registration is closed.' };

  const team = clean_(b.teamName, 60);
  const members = (b.members || []).slice(0, MAX_MEMBERS).map((m) => ({
    name: clean_(m.name, 80), roll: clean_(m.roll, 20).toUpperCase(), branch: clean_(m.branch, 40), batch: clean_(m.batch, 20),
    year: clean_(m.year, 10), section: clean_(m.section, 10), phone: clean_(m.phone, 15).replace(/\D/g, ''), email: clean_(m.email, 120).toLowerCase(),
  }));
  if (!team) return { ok: false, error: 'Team name is required.' };
  if (members.length < MIN_MEMBERS) return { ok: false, error: 'A team needs at least 2 members.' };
  for (let i = 0; i < members.length; i++) {
    const m = members[i];
    if (!m.name || !m.roll || !m.branch || !m.batch || !m.year || !/^[6-9]\d{9}$/.test(m.phone)) return { ok: false, error: 'Please complete all details for member ' + (i + 1) + ' (10-digit mobile number).' };
    if ((i === 0 || m.email) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m.email)) return { ok: false, error: 'Enter a valid email for member ' + (i + 1) + '.' };
  }
  const rolls = members.map((m) => m.roll);
  if (new Set(rolls).size !== rolls.length) return { ok: false, error: 'The same roll number is entered twice.' };

  const existing = rows_();
  const usedRolls = new Set(existing.flatMap((r) => String(r['All roll numbers']).split(',').map((x) => x.trim()).filter(Boolean)));
  const clash = rolls.find((r) => usedRolls.has(r));
  if (clash) return { ok: false, error: 'Roll number ' + clash + ' is already registered in another team. Each student can be in only one team.' };
  if (existing.some((r) => String(r['Team name']).toLowerCase() === team.toLowerCase())) return { ok: false, error: 'This team name is already taken. Please choose another.' };

  // file
  const f = b.file || {};
  const ext = String(f.name || '').split('.').pop().toLowerCase();
  if (ALLOWED_EXT.indexOf(ext) < 0) return { ok: false, error: 'Upload a .pptx, .ppt or .pdf file.' };
  const bytes = Utilities.base64Decode(String(f.data || ''));
  if (!bytes.length) return { ok: false, error: 'The PPT file is empty.' };
  if (bytes.length > MAX_FILE_MB * 1024 * 1024) return { ok: false, error: 'File is larger than ' + MAX_FILE_MB + ' MB.' };

  const maxNo = existing.reduce((m, r) => Math.max(m, Number(String(r['Team ID']).replace(/\D/g, '').slice(2)) || 0), 0);
  const teamId = 'SK27-' + String(maxNo + 1).padStart(3, '0');
  const safe = team.replace(/[^\w\- ]+/g, '').replace(/\s+/g, '_').slice(0, 40);
  const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER_ID'));
  const file = folder.createFile(Utilities.newBlob(bytes, f.type || 'application/octet-stream', teamId + '_' + safe + '.' + ext));
  file.setDescription(team + ' · ' + clean_(b.problemId, 20) + ' · ' + members[0].name);

  const fmt = (m) => m ? [m.name, m.roll, m.branch, m.batch + ' / ' + m.year + ' ' + m.section, m.phone, m.email].join(' | ') : '';
  const L = members[0];
  const row = [teamId, new Date(), team, clean_(b.problemId, 20), clean_(b.problemTitle, 120), members.length,
    L.name, L.roll, L.branch, L.batch, L.year, L.section, "'" + L.phone, L.email,
    fmt(members[1]), fmt(members[2]), fmt(members[3]),
    rolls.join(', '), file.getName(), file.getUrl(), 'Submitted', false, '', ''];
  ss_().getSheetByName(REG_SHEET).appendRow(row);

  try {
    MailApp.sendEmail({
      to: L.email,
      subject: 'SANKALP 2.0 — Registration received (' + teamId + ')',
      htmlBody: mailWrap_('Registration received',
        '<p>Dear ' + esc_(L.name) + ',</p><p>Your team <b>' + esc_(team) + '</b> is registered for SANKALP 2.0.</p>' +
        '<table cellpadding="6" style="border-collapse:collapse"><tr><td><b>Team ID</b></td><td style="font-size:18px"><b>' + teamId + '</b></td></tr>' +
        '<tr><td><b>Problem statement</b></td><td>' + esc_(clean_(b.problemId, 20)) + ' — ' + esc_(clean_(b.problemTitle, 120)) + '</td></tr>' +
        '<tr><td><b>Members</b></td><td>' + members.map((m) => esc_(m.name + ' (' + m.roll + ')')).join('<br>') + '</td></tr>' +
        '<tr><td><b>PPT</b></td><td>' + esc_(file.getName()) + '</td></tr></table>' +
        '<p>Keep your Team ID safe. Shortlisted teams will be announced on 18 December 2026. You can check your status on the website using your Team ID and this email address.</p>'),
    });
  } catch (err) { /* email quota reached — registration is still saved */ }

  return { ok: true, teamId, team };
}

/* ---------------------------------------------------------------- admin */

function setStatus_(updates) {
  const sh = ss_().getSheetByName(REG_SHEET);
  const all = rows_();
  updates.forEach((u) => {
    const r = all.find((x) => x['Team ID'] === u.teamId);
    if (!r) return;
    if (u.status && STATUSES.indexOf(u.status) >= 0) sh.getRange(r._row, COL['Status']).setValue(u.status);
    if (typeof u.paid === 'boolean') sh.getRange(r._row, COL['Fee paid']).setValue(u.paid);
    if (typeof u.notes === 'string') sh.getRange(r._row, COL['Notes']).setValue(clean_(u.notes, 300));
  });
  return { ok: true };
}

/** Email every team with the given status (skips teams already emailed for that status unless resend). */
function notify_(status, resend) {
  if (STATUSES.indexOf(status) < 1) return { ok: false, error: 'Choose Shortlisted, Waitlisted or Not shortlisted.' };
  const s = settings_();
  const sh = ss_().getSheetByName(REG_SHEET);
  let sent = 0, skipped = 0, failed = 0;
  const left = MailApp.getRemainingDailyQuota();
  rows_().filter((r) => r['Status'] === status).forEach((r) => {
    const tag = status + ' ✓';
    if (!resend && String(r['Emailed']).indexOf(tag) >= 0) { skipped++; return; }
    if (sent >= left) { failed++; return; }
    let body;
    if (status === 'Shortlisted') {
      body = '<p>Congratulations! Team <b>' + esc_(r['Team name']) + '</b> (' + r['Team ID'] + ') is <b>shortlisted</b> for the 24-hour SANKALP 2.0 hackathon on 8–9 January 2027.</p>' +
        '<ol><li><b>Pay the fee</b> (₹600 per member, one payment by the team leader) by <b>23 December 2026, 11:59 PM</b>' + (s.paymentLink ? ': <a href="' + s.paymentLink + '">payment link</a>' : '.') + '</li>' +
        '<li><b>Join the official WhatsApp group</b>' + (s.whatsappShortlisted ? ': <a href="' + s.whatsappShortlisted + '">' + s.whatsappShortlisted + '</a>' : ' (link will follow).') + '</li></ol>' +
        '<p>Your place is confirmed only after payment. Note: the event-day problem statements are different from the screening problem and are revealed on 8 January.</p>';
    } else if (status === 'Waitlisted') {
      body = '<p>Team <b>' + esc_(r['Team name']) + '</b> (' + r['Team ID'] + ') is on the <b>waitlist</b>. Unpaid places are offered to waitlisted teams from 24 to 26 December 2026.</p>' +
        (s.whatsappWaitlisted ? '<p>Join the waitlist group for updates: <a href="' + s.whatsappWaitlisted + '">' + s.whatsappWaitlisted + '</a></p>' : '');
    } else {
      body = '<p>Thank you for registering team <b>' + esc_(r['Team name']) + '</b> for SANKALP 2.0. After careful review by the industry experts, your team is not shortlisted this time.</p><p>We encourage you to keep building and to take part in future events.</p>';
    }
    try {
      MailApp.sendEmail({ to: r['Leader email'], subject: 'SANKALP 2.0 — Round 1 result (' + r['Team ID'] + ')', htmlBody: mailWrap_('Round 1 result', '<p>Dear ' + esc_(r['Leader name']) + ',</p>' + body) });
      sh.getRange(r._row, COL['Emailed']).setValue(String(r['Emailed'] || '') + (r['Emailed'] ? ', ' : '') + tag);
      sent++;
    } catch (err) { failed++; }
  });
  return { ok: true, sent, skipped, failed, quotaLeft: MailApp.getRemainingDailyQuota() };
}

function uploadImage_(b) {
  const bytes = Utilities.base64Decode(String(b.data || ''));
  if (!bytes.length || bytes.length > 3 * 1024 * 1024) return { ok: false, error: 'Image must be under 3 MB.' };
  if (!/^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(b.type || '')) return { ok: false, error: 'Upload a PNG, JPG, WEBP or SVG image.' };
  const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('ASSET_FOLDER_ID'));
  const file = folder.createFile(Utilities.newBlob(bytes, b.type, clean_(b.name, 80) || 'image'));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, url: 'https://lh3.googleusercontent.com/d/' + file.getId() };
}

function esc_(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function mailWrap_(title, inner) {
  return '<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #dde3ee;border-radius:12px;overflow:hidden">' +
    '<div style="background:#0B1530;color:#fff;padding:18px 24px"><div style="font-size:20px;font-weight:bold">SANKALP 2.0</div><div style="opacity:.8">' + title + '</div></div>' +
    '<div style="padding:20px 24px;color:#0B1530;line-height:1.5">' + inner + '</div>' +
    '<div style="background:#f3f6fb;padding:12px 24px;font-size:12px;color:#64748b">Department of CSE, MVGR College of Engineering (A), Vizianagaram · sankalpmvgrce@gmail.com</div></div>';
}
