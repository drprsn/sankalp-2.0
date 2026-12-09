/**
 * ==========================================================================
 *  SANKALP 2.0 — BACKEND (Google Apps Script)
 *  Maharaj Vijayaram Gajapathi Raj College of Engineering (Autonomous) — MVGRCE(A)
 *
 *  • Registrations → Google Sheet; PPT + ID cards → one Drive folder per team
 *  • Team IDs: SANKALP201, SANKALP202, …
 *  • Emails to ALL team members (registration, results, change requests)
 *  • One change request per team (team name OR one member), admin approves
 *  • Jury portal: admin creates/removes judges; judges score teams
 *  • Live website settings + admin panel
 *
 *  After pasting a new version: Run setup() once, then
 *  Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy.
 *  The admin password lives only in Script properties (ADMIN_USER / ADMIN_PASS).
 * ==========================================================================
 */

const COLLEGE = 'Maharaj Vijayaram Gajapathi Raj College of Engineering (Autonomous) — MVGRCE(A)';
const SH = { REG: 'Registrations', CFG: 'Config', JURY: 'Jury', SCORES: 'Scores', REQ: 'Requests', PROG: 'Progress' };
const MAX_PPT_MB = 10, MAX_ID_MB = 3, MIN_MEMBERS = 2, MAX_MEMBERS = 4, ID_START = 201;
const STATUSES = ['Submitted', 'Shortlisted', 'Waitlisted', 'Not shortlisted'];
const MF = ['Name', 'Roll no', 'Branch', 'Batch', 'Year', 'Section', 'Phone', 'Email', 'ID card'];
const MKEYS = ['name', 'roll', 'branch', 'batch', 'year', 'section', 'phone', 'email', 'idCard'];

const REG_HEADERS = ['Team ID', 'Submitted at', 'Team name', 'Problem ID', 'Problem title', 'Team size']
  .concat([1, 2, 3, 4].flatMap((i) => MF.map((f) => 'M' + i + ' ' + f)))
  .concat(['All roll numbers', 'Team folder', 'PPT link', 'Status', 'Fee paid', 'Modification', 'Emailed', 'Notes', 'Mentor', 'Mentor dept']);
const JURY_HEADERS = ['Username', 'Name', 'Designation', 'Rounds', 'Salt', 'Hash', 'Active', 'Created'];
const SCORE_HEADERS = ['Key', 'Round', 'Team ID', 'Judge', 'Scores (JSON)', 'Total', 'Comment', 'Updated'];
const PROG_HEADERS = ['Key', 'Team ID', 'Checkpoint', 'Data (JSON)', 'Updated', 'Late'];
const REQ_HEADERS = ['Request ID', 'Team ID', 'Team name', 'Type', 'Details (JSON)', 'Reason', 'Status', 'Requested at', 'Decided at', 'Admin note'];

const DEFAULT_CRITERIA = {
  round1: { label: 'Screening (Round 1 PPT) · 50', items: [['Problem understanding', 12], ['Feasibility of the solution', 12], ['Use of technology in the solution', 10], ['Innovation and originality', 10], ['Presentation quality', 6]] },
  day1: { label: 'Event Round 1 · Problem understanding · 20', items: [['Problem understanding and domain insight', 8], ['Scope: the one feature (MVC) to build', 6], ['Team roles and plan, incl. AI tools', 6]] },
  day2: { label: 'Event Round 2 · Midnight checkpoint · 20', items: [['Core flow working (even roughly)', 8], ['Progress against the plan', 6], ['Every member can explain the work', 6]] },
  final: { label: 'Event Round 3 · Final jury · 60', items: [['Presentation and pitch clarity', 15], ['Explanation and Q&A by every member (incl. AI use)', 15], ['Problem–solution fit and impact', 10], ['Innovation and usefulness', 8], ['Working prototype and demo', 12]] },
};
const EVENT_ROUNDS = ['day1', 'day2', 'final'];
const DEFAULT_CHECKPOINTS = [
  { id: 'c1', title: 'Problem map and plan (before Round 1)', opensAt: '2027-01-08T14:00:00+05:30', dueAt: '2027-01-08T16:45:00+05:30' },
  { id: 'c2', title: 'Evening progress', opensAt: '2027-01-08T18:30:00+05:30', dueAt: '2027-01-08T21:00:00+05:30' },
  { id: 'c3', title: 'Pre-midnight build (before Round 2)', opensAt: '2027-01-08T21:00:00+05:30', dueAt: '2027-01-08T23:15:00+05:30' },
  { id: 'c4', title: 'Early-morning progress', opensAt: '2027-01-09T01:30:00+05:30', dueAt: '2027-01-09T06:00:00+05:30' },
  { id: 'c5', title: 'Morning progress', opensAt: '2027-01-09T06:00:00+05:30', dueAt: '2027-01-09T11:00:00+05:30' },
  { id: 'final', title: 'Final code push (GitHub link)', opensAt: '2027-01-09T10:00:00+05:30', dueAt: '2027-01-09T14:15:00+05:30', final: true },
];
const PRIVATE_SETTINGS = ['whatsappShortlisted', 'whatsappWaitlisted', 'paymentLink'];

/* =================================================================== SETUP */

function setup() {
  const props = PropertiesService.getScriptProperties();
  let ss;
  if (props.getProperty('SHEET_ID')) ss = SpreadsheetApp.openById(props.getProperty('SHEET_ID'));
  else { ss = SpreadsheetApp.create('SANKALP 2.0 — Registrations'); props.setProperty('SHEET_ID', ss.getId()); }
  const ensure = (name, headers) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.getSheets().length === 1 && ss.getSheets()[0].getLastRow() === 0 ? ss.getSheets()[0].setName(name) : ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#1B3A6B').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    return sh;
  };
  const reg = ensure(SH.REG, REG_HEADERS);
  const col = (h) => REG_HEADERS.indexOf(h) + 1;
  const rowsTotal = Math.max(reg.getMaxRows() - 1, 1);
  reg.getRange(2, col('Status'), rowsTotal, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  tidyRegistrations_(reg);
  ensure(SH.CFG, ['Key', 'Value (JSON)']);
  ensure(SH.JURY, JURY_HEADERS);
  ensure(SH.SCORES, SCORE_HEADERS);
  ensure(SH.REQ, REQ_HEADERS);
  ensure(SH.PROG, PROG_HEADERS);
  if (!props.getProperty('FOLDER_ID')) props.setProperty('FOLDER_ID', DriveApp.createFolder('SANKALP 2.0 — Teams (PPT + ID cards)').getId());
  if (!props.getProperty('ASSET_FOLDER_ID')) {
    const a = DriveApp.createFolder('SANKALP 2.0 — Website images');
    a.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    props.setProperty('ASSET_FOLDER_ID', a.getId());
  }
  Logger.log('Sheet: ' + ss.getUrl());
  Logger.log('Teams folder: https://drive.google.com/drive/folders/' + props.getProperty('FOLDER_ID'));
}

/**
 * Older versions pre-filled 2000 "Fee paid" checkboxes, which made Google treat every row as used: new teams were added
 * far below and the admin page counted empty rows. This moves real teams back to the top and removes empty checkboxes.
 */
function tidyRegistrations_(reg) {
  const width = REG_HEADERS.length; const last = reg.getLastRow();
  if (last < 2) return;
  const all = reg.getRange(2, 1, last - 1, width).getValues();
  const real = all.filter((r) => String(r[0]).trim() !== '');
  const feeCol = REG_HEADERS.indexOf('Fee paid') + 1;
  reg.getRange(2, 1, last - 1, width).clearContent();
  try { reg.getRange(2, feeCol, last - 1, 1).removeCheckboxes(); } catch (e) { /* none */ }
  if (real.length) {
    reg.getRange(2, 1, real.length, width).setValues(real);
    reg.getRange(2, feeCol, real.length, 1).insertCheckboxes();
    reg.getRange(2, feeCol, real.length, 1).setValues(real.map((r) => [r[feeCol - 1] === true]));
  }
  Logger.log('Registrations tidied: ' + real.length + ' teams kept at the top.');
}

/* ================================================================= HELPERS */

const P = () => PropertiesService.getScriptProperties();
/** Adds a row right after the last row that has something in column A (blank checkbox rows do not count). */
function addRow_(name, row) {
  const sh = sheet_(name); const last = sh.getLastRow();
  let n = last;
  if (last > 1) { const a = sh.getRange(1, 1, last, 1).getValues(); n = 1; for (let i = a.length - 1; i >= 0; i--) if (String(a[i][0]).trim() !== '') { n = i + 1; break; } }
  sh.getRange(n + 1, 1, 1, row.length).setValues([row]);
  return n + 1;
}
const ss_ = () => SpreadsheetApp.openById(P().getProperty('SHEET_ID'));
const sheet_ = (n) => ss_().getSheetByName(n);
const out_ = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const clean_ = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 200);
const now_ = () => Date.now();
const ms_ = (s, fb) => { const t = Date.parse(s); return isNaN(t) ? fb : t; };
const esc_ = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fileId_ = (url) => (String(url).match(/[-\w]{25,}/) || [''])[0];

function table_(name, headers) {
  const sh = sheet_(name);
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).getValues().map((r, i) => {
    const o = { _row: i + 2 };
    headers.forEach((h, j) => { o[h] = r[j] instanceof Date ? r[j].toISOString() : r[j]; });
    return o;
  }).filter((o) => String(o[headers[0]]).trim() !== ''); // ignore empty rows (e.g. leftover checkboxes)
}
const regs_ = () => table_(SH.REG, REG_HEADERS);
function setCell_(name, headers, row, header, value) { sheet_(name).getRange(row, headers.indexOf(header) + 1).setValue(value); }

function getConfig_() {
  const sh = sheet_(SH.CFG);
  const cfg = {};
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(([k, v]) => { if (k) { try { cfg[k] = JSON.parse(v); } catch (e) { /* skip */ } } });
  return cfg;
}
function setConfigKey_(key, value) {
  const sh = sheet_(SH.CFG);
  const keys = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map((r) => r[0]) : [];
  const json = JSON.stringify(value);
  if (json.length > 49000) throw new Error('"' + key + '" is too large to save.');
  const i = keys.indexOf(key);
  if (i >= 0) sh.getRange(i + 2, 2).setValue(json); else addRow_(SH.CFG, [key, json]);
  bust_();
}
const settings_ = () => getConfig_().settings || {};
const criteria_ = () => Object.assign({}, DEFAULT_CRITERIA, getConfig_().criteria || {});
const checkpoints_ = () => getConfig_().checkpoints || DEFAULT_CHECKPOINTS;
const roundOk_ = (r) => Object.keys(criteria_()).indexOf(r) >= 0;

function members_(r) {
  const out = [];
  for (let i = 1; i <= MAX_MEMBERS; i++) {
    if (!r['M' + i + ' Name']) continue;
    const m = {}; MKEYS.forEach((k, j) => { m[k] = String(r['M' + i + ' ' + MF[j]] || ''); }); m.index = i; out.push(m);
  }
  return out;
}
const emailsOf_ = (r) => members_(r).map((m) => m.email).filter((e) => /@/.test(e));
const leaderEmail_ = (r) => { const m = members_(r)[0]; return m && /@/.test(m.email) ? [m.email] : []; };
const truthy_ = (v) => v === true || String(v) === 'true';
/** Team names are compared without capitals, spaces or symbols: "Code Crusaders" = "code-crusaders" = "CodeCrusaders". */
const nameKey_ = (n) => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
function nameTaken_(name, exceptTeamId) { const k = nameKey_(name); return !!k && regs_().some((r) => r['Team ID'] !== exceptTeamId && nameKey_(r['Team name']) === k); }
/** Next Team ID: one more than the highest existing number, never below the admin's starting number. */
function nextTeamNo_(existing) {
  const s = settings_(); const start = Number(s.teamIdStart) > 0 ? Number(s.teamIdStart) : ID_START;
  const maxNo = existing.reduce((m, r) => Math.max(m, Number(String(r['Team ID']).replace(/\D/g, '')) || 0), 0);
  return Math.max(maxNo + 1, start);
}
const fileSafe_ = (t) => String(t || '').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_').slice(0, 40) || 'Team';

/* Round 1 mentors: any faculty member, at most `mentorCap` teams each (admin can change per person; 0 = not available). */
function mentorInfo_() {
  const cfg = getConfig_(); const s = cfg.settings || {};
  const load = {};
  regs_().forEach((r) => { const m = String(r['Mentor'] || '').trim(); if (m) load[m] = (load[m] || 0) + 1; });
  return { ok: true, enabled: s.mentorChoiceEnabled === undefined ? true : truthy_(s.mentorChoiceEnabled), cap: Number(s.mentorCap) > 0 ? Number(s.mentorCap) : 2, caps: cfg.mentorCaps || {}, load };
}
const capOf_ = (info, name) => (info.caps[name] !== undefined && info.caps[name] !== '' ? Number(info.caps[name]) : info.cap);

function mail_(to, subject, title, inner) {
  const list = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (!list.length) return false;
  if (MailApp.getRemainingDailyQuota() < list.length) return false;
  MailApp.sendEmail({
    to: list.join(','), subject: subject, name: 'SANKALP 2.0 — MVGRCE(A)',
    htmlBody: '<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;border:1px solid #dde3ee;border-radius:12px;overflow:hidden">' +
      '<div style="background:#0B1530;color:#fff;padding:18px 24px"><div style="font-size:20px;font-weight:bold">SANKALP 2.0 · Hackathon 2027</div><div style="opacity:.8">' + title + '</div></div>' +
      '<div style="padding:20px 24px;color:#0B1530;line-height:1.55">' + inner + '</div>' +
      '<div style="background:#f3f6fb;padding:12px 24px;font-size:12px;color:#64748b">' + COLLEGE + ', Vizianagaram · sankalpmvgrce@gmail.com</div></div>',
  });
  return true;
}
const memberTable_ = (r) => '<table cellpadding="5" style="border-collapse:collapse;font-size:14px">' +
  members_(r).map((m) => '<tr><td>' + (m.index === 1 ? '<b>Leader</b>' : 'Member ' + m.index) + '</td><td>' + esc_(m.name) + '</td><td>' + esc_(m.roll) + '</td><td>' + esc_(m.branch) + '</td></tr>').join('') + '</table>';
const teamHead_ = (r) => '<p style="font-size:15px">Team name: <b>' + esc_(r['Team name']) + '</b><br>Team ID: <b style="font-size:18px">' + r['Team ID'] + '</b></p>';

function saveFile_(folder, f, base, allowed, maxMb) {
  const ext = String(f && f.name || '').split('.').pop().toLowerCase();
  if (allowed.indexOf(ext) < 0) throw new Error('File type .' + ext + ' is not allowed.');
  const bytes = Utilities.base64Decode(String(f.data || ''));
  if (!bytes.length) throw new Error('A file is empty.');
  if (bytes.length > maxMb * 1048576) throw new Error('A file is larger than ' + maxMb + ' MB.');
  return folder.createFile(Utilities.newBlob(bytes, f.type || 'application/octet-stream', base + '.' + ext));
}

function cleanMember_(m) {
  return {
    name: clean_(m.name, 80), roll: clean_(m.roll, 20).toUpperCase().replace(/\s+/g, ''), branch: clean_(m.branch, 40), batch: clean_(m.batch, 20),
    year: clean_(m.year, 10), section: clean_(m.section, 10), phone: clean_(m.phone, 15).replace(/\D/g, ''), email: clean_(m.email, 120).toLowerCase(),
  };
}
function memberError_(m, label) {
  if (!m.name || !m.roll || !m.branch || !m.batch || !m.year) return label + ': fill in all details.';
  if (!/^[6-9]\d{9}$/.test(m.phone)) return label + ': enter a valid 10-digit mobile number.';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m.email)) return label + ': enter a valid email.';
  return null;
}

/* ===================================================================== GET */

function doGet(e) {
  try {
    const a = e.parameter.action || 'config';
    if (a === 'config') return out_(cachedPublicConfig_());
    if (a === 'status') return out_(status_(e.parameter.teamId, e.parameter.email));
    if (a === 'mentors') return out_(mentorInfo_());
    if (a === 'checkName') return out_({ ok: true, taken: nameTaken_(clean_(e.parameter.name, 60)) });
    return out_({ ok: false, error: 'Unknown action' });
  } catch (err) { return out_({ ok: false, error: String(err.message || err) }); }
}

/* Public settings are cached for 2 minutes so the website loads fast. Any change by admin, a new registration or a
   status change clears the cache at once. */
function cachedPublicConfig_() {
  const c = CacheService.getScriptCache();
  const hit = c.get('pubcfg');
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* rebuild */ } }
  const res = publicConfig_();
  try { const txt = JSON.stringify(res); if (txt.length < 95000) c.put('pubcfg', txt, 120); } catch (e) { /* too large to cache */ }
  return res;
}
function bust_() { try { CacheService.getScriptCache().remove('pubcfg'); } catch (e) { /* ignore */ } }

function publicConfig_() {
  const cfg = getConfig_();
  const s = cfg.settings || {};
  const pub = {}; Object.keys(s).forEach((k) => { if (PRIVATE_SETTINGS.indexOf(k) < 0) pub[k] = s[k]; });
  const res = { ok: true, config: { settings: pub } };
  Object.keys(cfg).forEach((k) => { if (k !== 'settings' && k !== 'dayProblems') res.config[k] = cfg[k]; });
  if (cfg.dayProblems && now_() >= ms_(s.dayRevealAt, Infinity)) res.config.dayProblems = cfg.dayProblems;
  if (truthy_(s.showSubmissions)) {
    res.config.submissions = regs_().map((r) => ({ team: r['Team name'], ps: r['Problem ID'], depts: Array.from(new Set(members_(r).map((m) => m.branch))).join(', '), at: r['Submitted at'] }));
  }
  if (truthy_(s.showEventScores)) {
    // Event-day rounds only. Round 1 (screening) marks are never published.
    res.config.leaderboard = scoreSummary_('overall').rows.filter((x) => x.count > 0).map((x) => ({ team: x.team, ps: x.problemId, parts: x.parts, total: x.average }));
  }
  const mi = mentorInfo_(); res.config.mentorLoad = mi.load;
  if (s.resultsPublished) {
    const row = (r) => ({ team: r['Team name'], leader: r['M1 Name'], dept: r['M1 Branch'], ps: r['Problem ID'], paid: r['Fee paid'] === true });
    const all = regs_();
    res.config.shortlist = all.filter((r) => r['Status'] === 'Shortlisted').map(row);
    res.config.waitlist = all.filter((r) => r['Status'] === 'Waitlisted').map(row);
  }
  return res;
}

function findTeam_(teamId, email) {
  teamId = clean_(teamId, 20).toUpperCase().replace(/\s+/g, ''); email = clean_(email, 120).toLowerCase();
  if (!teamId || !email) return null;
  return regs_().find((r) => String(r['Team ID']).toUpperCase() === teamId && emailsOf_(r).indexOf(email) >= 0) || null;
}

function status_(teamId, email) {
  const r = findTeam_(teamId, email);
  if (!r) return { ok: false, error: 'No team found with this Team ID and email.' };
  const s = settings_();
  const published = !!s.resultsPublished;
  const st = published ? r['Status'] : 'Submitted';
  const res = { ok: true, team: r['Team name'], teamId: r['Team ID'], problem: r['Problem ID'], status: st, paid: r['Fee paid'] === true, published,
    members: members_(r).map((m) => ({ index: m.index, name: m.name, roll: m.roll, branch: m.branch })), modification: String(r['Modification'] || '') };
  if (published && st === 'Shortlisted') { res.whatsapp = s.whatsappShortlisted || ''; res.paymentLink = s.paymentLink || ''; }
  if (published && st === 'Waitlisted') res.whatsapp = s.whatsappWaitlisted || '';
  return res;
}

/* ==================================================================== POST */

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const b = JSON.parse(e.postData.contents || '{}');
    const a = b.action;
    // public
    if (a === 'register') { lock.waitLock(25000); return out_(register_(b)); }
    if (a === 'requestChange') { lock.waitLock(25000); return out_(requestChange_(b)); }
    if (a === 'login') return out_(adminLogin_(b));
    if (a === 'judgeLogin') return out_(judgeLogin_(b));
    if (a === 'teamLogin') return out_(teamLogin_(b));
    if (a === 'teamData') return out_(teamData_(b));
    if (a === 'teamUpdate') { lock.waitLock(20000); return out_(teamUpdate_(b)); }
    // jury
    if (a === 'judgeData') return out_(judgeData_(b));
    if (a === 'judgeScore') { lock.waitLock(20000); return out_(judgeScore_(b)); }
    // admin
    checkAdmin_(b.token);
    if (a === 'listRegs') return out_({ ok: true, rows: regs_(), statuses: STATUSES });
    if (a === 'getConfig') return out_({ ok: true, config: getConfig_() });
    if (a === 'saveConfig') { lock.waitLock(20000); setConfigKey_(clean_(b.key, 40), b.value); return out_({ ok: true }); }
    if (a === 'setStatus') { lock.waitLock(20000); return out_(setStatus_(b.updates || [])); }
    if (a === 'notify') return out_(notify_(b.status));
    if (a === 'applyShortlist') { lock.waitLock(25000); return out_(applyShortlist_(b)); }
    if (a === 'resendRegEmails') return out_(resendRegEmails_());
    if (a === 'uploadImage') return out_(uploadImage_(b));
    if (a === 'uploadDoc') return out_(uploadDoc_(b));
    if (a === 'deleteTeam') { lock.waitLock(20000); return out_(deleteTeam_(b.teamId)); }
    if (a === 'deleteTeams') { lock.waitLock(25000); const ids = (Array.isArray(b.teamIds) ? b.teamIds : []).slice(0, 500); const res = ids.map((id) => deleteTeam_(id)); return out_({ ok: true, deleted: res.filter((x) => x.ok).length, failed: res.filter((x) => !x.ok).map((x) => x.error), next: 'SANKALP' + nextTeamNo_(regs_()) }); }
    if (a === 'nextTeamId') return out_({ ok: true, next: 'SANKALP' + nextTeamNo_(regs_()), count: regs_().length });
    if (a === 'listRequests') return out_({ ok: true, rows: table_(SH.REQ, REQ_HEADERS) });
    if (a === 'decideRequest') { lock.waitLock(20000); return out_(decideRequest_(b)); }
    if (a === 'listJudges') return out_({ ok: true, rows: table_(SH.JURY, JURY_HEADERS).map((j) => ({ username: j['Username'], name: j['Name'], designation: j['Designation'], rounds: String(j['Rounds']).split(',').filter(Boolean), active: j['Active'] === true })) });
    if (a === 'saveJudge') { lock.waitLock(20000); return out_(saveJudge_(b)); }
    if (a === 'removeJudge') { lock.waitLock(20000); return out_(removeJudge_(b)); }
    if (a === 'scoreSummary') return out_(scoreSummary_(b.round));
    if (a === 'listProgress') return out_(listProgress_());
    if (a === 'changePassword') return out_(changePassword_(b));
    return out_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return out_({ ok: false, error: String(err.message || err) });
  } finally { try { lock.releaseLock(); } catch (x) { /* not held */ } }
}

/* ============================================================ ADMIN LOGIN */

function adminLogin_(b) {
  const user = P().getProperty('ADMIN_USER'), pass = P().getProperty('ADMIN_PASS');
  if (!user || !pass) return { ok: false, error: 'Admin login is not set up (Script properties ADMIN_USER / ADMIN_PASS).' };
  const c = CacheService.getScriptCache();
  const fails = Number(c.get('afails') || 0);
  if (fails >= 10) return { ok: false, error: 'Too many attempts. Try again in 10 minutes.' };
  if (b.username !== user || b.password !== pass) { c.put('afails', String(fails + 1), 600); Utilities.sleep(800); return { ok: false, error: 'Wrong username or password.' }; }
  const token = Utilities.getUuid(); c.put('atok_' + token, '1', 6 * 3600);
  return { ok: true, token };
}
function checkAdmin_(t) { if (!t || !CacheService.getScriptCache().get('atok_' + t)) throw new Error('Session expired. Please log in again.'); }

/* ================================================================ REGISTER */

function register_(b) {
  if (b.website) return { ok: false, error: 'Rejected.' };
  const s = settings_();
  if (s.registrationPaused) return { ok: false, error: 'Registration is paused right now.' };
  const forced = s.registrationForceOpen === true || String(s.registrationForceOpen) === 'true';
  if (!forced && now_() < ms_(s.registrationOpens, ms_('2026-12-10T00:00:00+05:30', 0))) return { ok: false, error: 'Registration has not opened yet.' };
  if (now_() > ms_(s.registrationCloses, ms_('2026-12-19T23:59:59+05:30', 0))) return { ok: false, error: 'Registration is closed.' };

  const team = clean_(b.teamName, 60);
  let mentor = '', mentorDept = '';
  if (b.wantMentor) {
    const mi = mentorInfo_();
    if (!mi.enabled) return { ok: false, error: 'Mentor selection is closed. Choose “No mentor” and submit again.' };
    mentor = clean_(b.mentor, 80); mentorDept = clean_(b.mentorDept, 20);
    if (!mentor) return { ok: false, error: 'Choose a mentor, or select “No mentor needed”.' };
    const cap = capOf_(mi, mentor);
    if (cap <= 0) return { ok: false, error: mentor + ' is not available as a mentor. Please choose another mentor.' };
    if ((mi.load[mentor] || 0) >= cap) return { ok: false, error: mentor + ' already mentors ' + cap + ' team' + (cap > 1 ? 's' : '') + ' (the maximum). Please choose another mentor.' };
  }
  const raw = (b.members || []).slice(0, MAX_MEMBERS);
  const members = raw.map(cleanMember_);
  if (!team) return { ok: false, error: 'Team name is required.' };
  if (members.length < MIN_MEMBERS) return { ok: false, error: 'A team needs 2 to 4 members.' };
  for (let i = 0; i < members.length; i++) { const er = memberError_(members[i], i ? 'Member ' + (i + 1) : 'Team leader'); if (er) return { ok: false, error: er }; }
  for (let i = 0; i < raw.length; i++) if (!raw[i].idCard || !raw[i].idCard.data) return { ok: false, error: 'Upload the college ID card for ' + (i ? 'member ' + (i + 1) : 'the team leader') + '.' };
  const rolls = members.map((m) => m.roll);
  if (new Set(rolls).size !== rolls.length) return { ok: false, error: 'The same roll number is entered twice.' };
  const emails = members.map((m) => m.email);
  if (new Set(emails).size !== emails.length) return { ok: false, error: 'Each member needs a different email.' };

  const existing = regs_();
  const used = new Set(existing.flatMap((r) => String(r['All roll numbers']).split(',').map((x) => x.trim()).filter(Boolean)));
  const clash = rolls.find((r) => used.has(r));
  if (clash) return { ok: false, error: 'Roll number ' + clash + ' is already in another team. Each student can be in only one team.' };
  if (existing.some((r) => nameKey_(r['Team name']) === nameKey_(team))) return { ok: false, error: 'The team name “' + team + '” is already taken by another team. Please choose a different name.' };

  const teamId = 'SANKALP' + nextTeamNo_(existing);
  const safe = fileSafe_(team);
  const root = DriveApp.getFolderById(P().getProperty('FOLDER_ID'));
  const folder = root.createFolder(teamId + '_' + safe);
  let ppt;
  try {
    ppt = saveFile_(folder, b.file, teamId + '_' + safe, ['ppt', 'pptx', 'pdf'], MAX_PPT_MB); // e.g. SANKALP201_Code_Crusaders.pptx
    ppt.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); // jury can preview with the link
    raw.forEach((m, i) => { members[i].idCard = saveFile_(folder, m.idCard, teamId + '_' + safe + '_ID_M' + (i + 1) + '_' + members[i].roll, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], MAX_ID_MB).getUrl(); });
  } catch (err) { folder.setTrashed(true); return { ok: false, error: err.message }; }

  const row = [teamId, new Date(), team, clean_(b.problemId, 20), clean_(b.problemTitle, 120), members.length];
  for (let i = 0; i < MAX_MEMBERS; i++) { const m = members[i]; row.push.apply(row, m ? MKEYS.map((k) => (k === 'phone' ? "'" + m[k] : m[k])) : MKEYS.map(() => '')); }
  row.push(rolls.join(', '), folder.getUrl(), ppt.getUrl(), 'Submitted', false, '', '', '', mentor, mentorDept);
  const at = addRow_(SH.REG, row);
  try { const fc = REG_HEADERS.indexOf('Fee paid') + 1; sheet_(SH.REG).getRange(at, fc).insertCheckboxes().setValue(false); } catch (e) { /* plain value is fine */ }
  bust_();

  const r = regs_().find((x) => x['Team ID'] === teamId);
  const sent = sendRegEmail_(r);
  return { ok: true, teamId, team, emailed: sent };
}

function sendRegEmail_(r) {
  const res = fmtDate_(settings_().resultsPublishAt, '21 December 2026');
  const ok = mail_(emailsOf_(r), 'SANKALP 2.0 — Round 1 PPT submitted successfully · ' + r['Team ID'] + ' · ' + r['Team name'], 'Round 1 submission received',
    '<p>Dear team,</p><p>Your <b>Round 1 PPT has been submitted successfully</b> for <b>SANKALP 2.0</b>. This email is sent to every team member.</p>' + teamHead_(r) +
    '<p>Screening problem: <b>' + esc_(r['Problem ID']) + '</b> — ' + esc_(r['Problem title']) + '</p>' +
    (r['Mentor'] ? '<p>Round 1 mentor: <b>' + esc_(r['Mentor']) + '</b>' + (r['Mentor dept'] ? ' (' + esc_(r['Mentor dept']) + ')' : '') + '</p>' : '<p>Round 1 mentor: not requested.</p>') +
    memberTable_(r) +
    '<p>Keep your Team ID safe. Shortlisted teams are announced on <b>' + res + '</b>; the result is emailed to the <b>team leader</b>. Any member can check the status on the website with the Team ID and their email.</p>' +
    '<p>Need to change the team name or one member? The team leader can raise <b>one</b> change request on the website; it applies only after the organisers approve it.</p>');
  if (ok) addEmailed_(r, 'Registration ✓');
  return ok;
}
function fmtDate_(iso, fb) { const t = Date.parse(iso); return isNaN(t) ? fb : Utilities.formatDate(new Date(t), 'Asia/Kolkata', 'd MMMM yyyy'); }
function addEmailed_(r, tag) { setCell_(SH.REG, REG_HEADERS, r._row, 'Emailed', (r['Emailed'] ? r['Emailed'] + ', ' : '') + tag); r['Emailed'] = (r['Emailed'] ? r['Emailed'] + ', ' : '') + tag; }

function resendRegEmails_() {
  let sent = 0, left = 0;
  regs_().forEach((r) => { if (String(r['Emailed']).indexOf('Registration ✓') < 0) { if (sendRegEmail_(r)) sent++; else left++; } });
  return { ok: true, sent, left, quotaLeft: MailApp.getRemainingDailyQuota() };
}

/* ========================================================= CHANGE REQUEST */

function requestChange_(b) {
  const s = settings_();
  if (now_() > ms_(s.changeRequestsCloseAt, ms_('2027-01-05T23:59:59+05:30', 0))) return { ok: false, error: 'Change requests are closed.' };
  const r = findTeam_(b.teamId, b.email);
  if (!r) return { ok: false, error: 'No team found with this Team ID and email.' };
  if (String(r['M1 Email']).toLowerCase() !== clean_(b.email, 120).toLowerCase()) return { ok: false, error: 'Only the team leader can raise a change request (use the leader’s email).' };
  if (r['Modification'] || table_(SH.REQ, REQ_HEADERS).some((q) => q['Team ID'] === r['Team ID'])) return { ok: false, error: 'Your team has already used its one change request.' };
  const reason = clean_(b.reason, 300);
  if (!reason) return { ok: false, error: 'Please give a reason.' };
  let details;
  if (b.type === 'name') {
    const nn = clean_(b.newName, 60);
    if (!nn) return { ok: false, error: 'Enter the new team name.' };
    if (nameTaken_(nn)) return { ok: false, error: 'That team name is already taken by another team.' };
    details = { newName: nn, oldName: r['Team name'] };
  } else if (b.type === 'member') {
    const idx = Number(b.memberIndex);
    const cur = members_(r).find((m) => m.index === idx);
    if (!cur || idx === 1) return { ok: false, error: 'Choose a member to replace (the leader cannot be replaced).' };
    const m = cleanMember_(b.member || {});
    const er = memberError_(m, 'New member'); if (er) return { ok: false, error: er };
    if (!b.idCard || !b.idCard.data) return { ok: false, error: 'Upload the new member’s college ID card.' };
    const used = new Set(regs_().flatMap((x) => String(x['All roll numbers']).split(',').map((y) => y.trim())));
    if (used.has(m.roll)) return { ok: false, error: 'Roll number ' + m.roll + ' is already in a team.' };
    const folder = DriveApp.getFolderById(fileId_(r['Team folder']));
    m.idCard = saveFile_(folder, b.idCard, r['Team ID'] + '_ID_change_' + m.roll, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], MAX_ID_MB).getUrl();
    details = { memberIndex: idx, oldMember: { name: cur.name, roll: cur.roll }, newMember: m };
  } else return { ok: false, error: 'Choose what to change.' };

  const id = 'REQ-' + r['Team ID'] + '-' + Utilities.getUuid().slice(0, 4).toUpperCase();
  addRow_(SH.REQ, [id, r['Team ID'], r['Team name'], b.type === 'name' ? 'Team name' : 'Member', JSON.stringify(details), reason, 'Pending', new Date(), '', '']);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Modification', 'Requested (' + id + ')');
  mail_(emailsOf_(r), 'SANKALP 2.0 — Change request received · ' + r['Team ID'], 'Change request received',
    '<p>Dear team,</p>' + teamHead_(r) + '<p>Your request <b>' + id + '</b> (' + (b.type === 'name' ? 'team name → <b>' + esc_(details.newName) + '</b>' : 'replace member ' + esc_(details.oldMember.name) + ' with <b>' + esc_(details.newMember.name) + '</b>') + ') is waiting for approval. Nothing changes until the organisers approve it.</p>');
  return { ok: true, requestId: id };
}

function decideRequest_(b) {
  bust_();
  const q = table_(SH.REQ, REQ_HEADERS).find((x) => x['Request ID'] === b.requestId);
  if (!q) return { ok: false, error: 'Request not found.' };
  if (q['Status'] !== 'Pending') return { ok: false, error: 'This request is already ' + q['Status'] + '.' };
  const r = regs_().find((x) => x['Team ID'] === q['Team ID']);
  if (!r) return { ok: false, error: 'Team not found.' };
  const d = JSON.parse(q['Details (JSON)']);
  const note = clean_(b.note, 300);
  if (b.approve) {
    if (q['Type'] === 'Team name') {
      if (nameTaken_(d.newName, r['Team ID'])) return { ok: false, error: 'That team name is now taken by another team.' };
      setCell_(SH.REG, REG_HEADERS, r._row, 'Team name', d.newName);
      r['Team name'] = d.newName;
    } else {
      const used = new Set(regs_().filter((x) => x['Team ID'] !== r['Team ID']).flatMap((x) => String(x['All roll numbers']).split(',').map((y) => y.trim())));
      if (used.has(d.newMember.roll)) return { ok: false, error: 'The new roll number is now in another team.' };
      MKEYS.forEach((k, j) => setCell_(SH.REG, REG_HEADERS, r._row, 'M' + d.memberIndex + ' ' + MF[j], k === 'phone' ? "'" + d.newMember[k] : d.newMember[k]));
      const rolls = String(r['All roll numbers']).split(',').map((y) => y.trim()).map((x) => (x === d.oldMember.roll ? d.newMember.roll : x));
      setCell_(SH.REG, REG_HEADERS, r._row, 'All roll numbers', rolls.join(', '));
    }
  }
  const sh = sheet_(SH.REQ);
  const row = table_(SH.REQ, REQ_HEADERS).find((x) => x['Request ID'] === b.requestId)._row;
  sh.getRange(row, REQ_HEADERS.indexOf('Status') + 1, 1, 4).setValues([[b.approve ? 'Approved' : 'Rejected', q['Requested at'], new Date(), note]]);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Modification', (b.approve ? 'Approved' : 'Rejected') + ' (' + q['Type'] + ')');
  const fresh = regs_().find((x) => x['Team ID'] === r['Team ID']);
  const to = emailsOf_(fresh);
  mail_(to, 'SANKALP 2.0 — Change request ' + (b.approve ? 'approved' : 'rejected') + ' · ' + r['Team ID'], 'Change request ' + (b.approve ? 'approved' : 'rejected'),
    '<p>Dear team,</p>' + teamHead_(fresh) + '<p>Your change request <b>' + q['Request ID'] + '</b> is <b>' + (b.approve ? 'approved — the change is applied' : 'rejected — no change was made') + '</b>.' + (note ? '<br>Note: ' + esc_(note) : '') + '</p>' +
    (b.approve ? memberTable_(fresh) : '') + '<p>No further change requests are possible for this team.</p>');
  return { ok: true };
}

/* ================================================================= STATUS */

function setStatus_(updates) {
  bust_();
  const all = regs_();
  updates.forEach((u) => {
    const r = all.find((x) => x['Team ID'] === u.teamId);
    if (!r) return;
    if (u.status && STATUSES.indexOf(u.status) >= 0) setCell_(SH.REG, REG_HEADERS, r._row, 'Status', u.status);
    if (typeof u.paid === 'boolean') setCell_(SH.REG, REG_HEADERS, r._row, 'Fee paid', u.paid);
    if (typeof u.notes === 'string') setCell_(SH.REG, REG_HEADERS, r._row, 'Notes', clean_(u.notes, 300));
    if (typeof u.mentor === 'string') { setCell_(SH.REG, REG_HEADERS, r._row, 'Mentor', clean_(u.mentor, 80)); setCell_(SH.REG, REG_HEADERS, r._row, 'Mentor dept', clean_(u.mentorDept || '', 20)); }
  });
  return { ok: true };
}

function notify_(status) {
  if (STATUSES.indexOf(status) < 1) return { ok: false, error: 'Choose Shortlisted, Waitlisted or Not shortlisted.' };
  const s = settings_();
  let sent = 0, skipped = 0, failed = 0;
  regs_().filter((r) => r['Status'] === status).forEach((r) => {
    const tag = status + ' ✓';
    if (String(r['Emailed']).indexOf(tag) >= 0) { skipped++; return; }
    let body;
    if (status === 'Shortlisted') {
      body = '<p>Congratulations! Your team is <b>shortlisted</b> for the 24-hour SANKALP 2.0 hackathon on <b>8–9 January 2027</b>.</p>' +
        '<ol><li><b>Pay the fee</b> (₹600 per member, one payment by the team leader) by <b>25 December 2026, 11:59 PM</b>' + (s.paymentLink ? ': <a href="' + s.paymentLink + '">payment link</a>' : '.') + '</li>' +
        '<li><b>Join the official WhatsApp group</b>' + (s.whatsappShortlisted ? ': <a href="' + s.whatsappShortlisted + '">' + s.whatsappShortlisted + '</a>' : ' (link will follow).') + '</li></ol>' +
        '<p>Your place is confirmed only after payment. The event-day problem statements are different from the screening problem and are revealed on 8 January.</p>';
    } else if (status === 'Waitlisted') {
      body = '<p>Your team is on the <b>waitlist</b>. Unpaid places are offered to waitlisted teams from 26 to 28 December 2026.</p>' +
        (s.whatsappWaitlisted ? '<p>Waitlist group: <a href="' + s.whatsappWaitlisted + '">' + s.whatsappWaitlisted + '</a></p>' : '');
    } else {
      body = '<p>Thank you for taking part. After review by the judges, your team is not shortlisted this time. Keep building — we hope to see you at future events.</p>';
    }
    if (mail_(leaderEmail_(r), 'SANKALP 2.0 — Round 1 result · ' + r['Team ID'] + ' · ' + r['Team name'], 'Round 1 result', '<p>Dear team leader,</p>' + teamHead_(r) + body + '<p>Please share this with your team members.</p>' + memberTable_(r))) { addEmailed_(r, tag); sent++; }
    else failed++;
  });
  return { ok: true, sent, skipped, failed, quotaLeft: MailApp.getRemainingDailyQuota() };
}

/** Admin confirmed a shortlist built from Round 1 marks: set statuses, then email the team leaders. */
function applyShortlist_(b) {
  const valid = (x) => (Array.isArray(x) ? x.map(String) : []);
  const sl = valid(b.shortlisted), wl = valid(b.waitlisted), ns = valid(b.notShortlisted);
  const updates = [].concat(sl.map((id) => ({ teamId: id, status: 'Shortlisted' })), wl.map((id) => ({ teamId: id, status: 'Waitlisted' })), ns.map((id) => ({ teamId: id, status: 'Not shortlisted' })));
  if (!updates.length) return { ok: false, error: 'Nothing to apply.' };
  setStatus_(updates);
  const mail = {};
  if (b.email) {
    if (sl.length) mail.shortlisted = notify_('Shortlisted');
    if (wl.length) mail.waitlisted = notify_('Waitlisted');
    if (ns.length) mail.notShortlisted = notify_('Not shortlisted');
  }
  if (b.publish) { const cfg = getConfig_(); const st = cfg.settings || {}; st.resultsPublished = true; setConfigKey_('settings', st); }
  return { ok: true, updated: updates.length, mail };
}

/** Admin deletes a response: the sheet row, its Drive folder (PPT + ID cards go to Drive trash), marks and progress. */
function deleteTeam_(teamId) {
  const id = clean_(teamId, 20);
  const r = regs_().find((x) => x['Team ID'] === id);
  if (!r) return { ok: false, error: 'Team ' + id + ' not found.' };
  let files = 'not found';
  try { DriveApp.getFolderById(fileId_(r['Team folder'])).setTrashed(true); files = 'moved to Drive trash'; } catch (e) { /* folder already gone */ }
  sheet_(SH.REG).deleteRow(r._row);
  [[SH.SCORES, SCORE_HEADERS], [SH.PROG, PROG_HEADERS]].forEach(([name, headers]) => {
    table_(name, headers).filter((x) => x['Team ID'] === id).reverse().forEach((x) => sheet_(name).deleteRow(x._row));
  });
  bust_();
  return { ok: true, deleted: id, team: r['Team name'], files, next: 'SANKALP' + nextTeamNo_(regs_()) };
}

/** Admin uploads a document (PPT template, rule book, consent letter). Returns a direct download link. */
function uploadDoc_(b) {
  const bytes = Utilities.base64Decode(String(b.data || ''));
  if (!bytes.length || bytes.length > 15 * 1048576) return { ok: false, error: 'File must be under 15 MB.' };
  const ext = String(b.name || '').split('.').pop().toLowerCase();
  if (['ppt', 'pptx', 'pdf', 'doc', 'docx'].indexOf(ext) < 0) return { ok: false, error: 'Upload a PPT, PPTX, PDF, DOC or DOCX file.' };
  const file = DriveApp.getFolderById(P().getProperty('ASSET_FOLDER_ID')).createFile(Utilities.newBlob(bytes, b.type || 'application/octet-stream', clean_(b.name, 100)));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, url: 'https://drive.google.com/uc?export=download&id=' + file.getId(), name: file.getName() };
}

function uploadImage_(b) {
  const bytes = Utilities.base64Decode(String(b.data || ''));
  if (!bytes.length || bytes.length > 5 * 1048576) return { ok: false, error: 'Image must be under 5 MB.' };
  if (!/^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(b.type || '')) return { ok: false, error: 'Upload a PNG, JPG, WEBP or SVG image.' };
  const file = DriveApp.getFolderById(P().getProperty('ASSET_FOLDER_ID')).createFile(Utilities.newBlob(bytes, b.type, clean_(b.name, 80) || 'image'));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, url: 'https://lh3.googleusercontent.com/d/' + file.getId() };
}

/* =================================================================== JURY */

function hash_(salt, pw) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + pw, Utilities.Charset.UTF_8)); }

function saveJudge_(b) {
  const u = clean_(b.username, 40).toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (!u) return { ok: false, error: 'Username: letters, numbers, dot, dash or underscore.' };
  const rounds = (b.rounds || []).filter(roundOk_);
  if (!rounds.length) return { ok: false, error: 'Give access to at least one round.' };
  const j = table_(SH.JURY, JURY_HEADERS).find((x) => x['Username'] === u);
  const pw = String(b.password || '');
  if (!j && pw.length < 6) return { ok: false, error: 'Password must have at least 6 characters.' };
  if (j) {
    setCell_(SH.JURY, JURY_HEADERS, j._row, 'Name', clean_(b.name, 80));
    setCell_(SH.JURY, JURY_HEADERS, j._row, 'Designation', clean_(b.designation, 120));
    setCell_(SH.JURY, JURY_HEADERS, j._row, 'Rounds', rounds.join(','));
    setCell_(SH.JURY, JURY_HEADERS, j._row, 'Active', b.active !== false);
    if (pw) { if (pw.length < 6) return { ok: false, error: 'Password must have at least 6 characters.' }; const salt = Utilities.getUuid(); setCell_(SH.JURY, JURY_HEADERS, j._row, 'Salt', salt); setCell_(SH.JURY, JURY_HEADERS, j._row, 'Hash', hash_(salt, pw)); }
  } else {
    const salt = Utilities.getUuid();
    addRow_(SH.JURY, [u, clean_(b.name, 80), clean_(b.designation, 120), rounds.join(','), salt, hash_(salt, pw), true, new Date()]);
  }
  return { ok: true };
}
function removeJudge_(b) {
  const j = table_(SH.JURY, JURY_HEADERS).find((x) => x['Username'] === b.username);
  if (!j) return { ok: false, error: 'Judge not found.' };
  sheet_(SH.JURY).deleteRow(j._row); // access ends immediately — scores already given are kept
  return { ok: true };
}

function judgeLogin_(b) {
  const c = CacheService.getScriptCache();
  const fails = Number(c.get('jfails') || 0);
  if (fails >= 20) return { ok: false, error: 'Too many attempts. Try again in 10 minutes.' };
  const u = clean_(b.username, 40).toLowerCase();
  const j = table_(SH.JURY, JURY_HEADERS).find((x) => x['Username'] === u && x['Active'] === true);
  if (!j || hash_(j['Salt'], String(b.password || '')) !== j['Hash']) { c.put('jfails', String(fails + 1), 600); Utilities.sleep(800); return { ok: false, error: 'Wrong username or password, or access removed.' }; }
  const token = Utilities.getUuid(); c.put('jtok_' + token, u, 8 * 3600);
  return { ok: true, token, name: j['Name'], rounds: String(j['Rounds']).split(',') };
}
function judge_(token) {
  const u = token && CacheService.getScriptCache().get('jtok_' + token);
  if (!u) throw new Error('Session expired. Please log in again.');
  const j = table_(SH.JURY, JURY_HEADERS).find((x) => x['Username'] === u && x['Active'] === true);
  if (!j) throw new Error('Your access has been removed. Please log in again.');
  return { username: u, name: j['Name'], rounds: String(j['Rounds']).split(',') };
}

function judgeData_(b) {
  const j = judge_(b.token);
  const round = roundOk_(b.round) ? b.round : 'round1';
  if (j.rounds.indexOf(round) < 0) return { ok: false, error: 'You do not have access to this round.' };
  const teams = regs_().filter((r) => (round === 'round1' ? true : r['Status'] === 'Shortlisted'));
  const fin = {}; table_(SH.PROG, PROG_HEADERS).forEach((x) => { if (x['Checkpoint'] === 'final') { try { fin[x['Team ID']] = JSON.parse(x['Data (JSON)']); } catch (e) { /* skip */ } } });
  const mine = {}; table_(SH.SCORES, SCORE_HEADERS).forEach((s) => { if (s['Round'] === round && s['Judge'] === j.username) mine[s['Team ID']] = { scores: JSON.parse(s['Scores (JSON)'] || '{}'), total: s['Total'], comment: s['Comment'] }; });
  return {
    ok: true, judge: j, round, criteria: criteria_()[round],
    teams: teams.map((r) => ({ teamId: r['Team ID'], team: r['Team name'], problemId: r['Problem ID'], problemTitle: r['Problem title'], size: r['Team size'],
      branches: members_(r).map((m) => m.branch), github: (fin[r['Team ID']] || {}).github || '', demo: (fin[r['Team ID']] || {}).demo || '', ppt: fileId_(r['PPT link']) ? 'https://drive.google.com/file/d/' + fileId_(r['PPT link']) + '/preview' : '', mine: mine[r['Team ID']] || null })),
  };
}

function judgeScore_(b) {
  bust_();
  const j = judge_(b.token);
  const round = roundOk_(b.round) ? b.round : 'round1';
  if (j.rounds.indexOf(round) < 0) return { ok: false, error: 'You do not have access to this round.' };
  if (!regs_().some((r) => r['Team ID'] === b.teamId)) return { ok: false, error: 'Team not found.' };
  const items = criteria_()[round].items;
  const scores = {}; let total = 0;
  for (const [label, max] of items) {
    const v = Number((b.scores || {})[label]);
    if (isNaN(v) || v < 0 || v > max) return { ok: false, error: label + ': enter a score from 0 to ' + max + '.' };
    scores[label] = v; total += v;
  }
  const key = round + '|' + b.teamId + '|' + j.username;
  const row = [key, round, b.teamId, j.username, JSON.stringify(scores), total, clean_(b.comment, 500), new Date()];
  const ex = table_(SH.SCORES, SCORE_HEADERS).find((s) => s['Key'] === key);
  if (ex) sheet_(SH.SCORES).getRange(ex._row, 1, 1, row.length).setValues([row]); else addRow_(SH.SCORES, row);
  return { ok: true, total };
}

function scoreSummary_(round) {
  const judges = {}; table_(SH.JURY, JURY_HEADERS).forEach((j) => { judges[j['Username']] = j['Name']; });
  const scores = table_(SH.SCORES, SCORE_HEADERS);
  const avgOf = (rnd, teamId) => { const l = scores.filter((s) => s['Round'] === rnd && s['Team ID'] === teamId); return l.length ? l.reduce((a, x) => a + Number(x['Total']), 0) / l.length : null; };
  const r2 = (x) => (x == null ? null : Math.round(x * 100) / 100);
  if (round === 'overall') {
    const rows = regs_().filter((r) => r['Status'] === 'Shortlisted').map((r) => {
      const parts = EVENT_ROUNDS.map((k) => avgOf(k, r['Team ID']));
      const done = parts.filter((x) => x != null).length;
      return { teamId: r['Team ID'], team: r['Team name'], problemId: r['Problem ID'], status: r['Status'], count: done, parts: parts.map(r2), average: done ? r2(parts.reduce((a, x) => a + (x || 0), 0)) : null, judges: [] };
    }).sort((a, b2) => (b2.average || -1) - (a.average || -1));
    return { ok: true, round, rows, max: 100 };
  }
  round = roundOk_(round) ? round : 'round1';
  const max = criteria_()[round].items.reduce((a, x) => a + Number(x[1]), 0);
  const by = {};
  scores.filter((s) => s['Round'] === round).forEach((s) => { (by[s['Team ID']] = by[s['Team ID']] || []).push({ judge: judges[s['Judge']] || s['Judge'] + ' (removed)', total: Number(s['Total']), comment: s['Comment'] }); });
  const rows = regs_().filter((r) => (round === 'round1' ? true : r['Status'] === 'Shortlisted')).map((r) => {
    const list = by[r['Team ID']] || [];
    const avg = list.length ? list.reduce((a, x) => a + x.total, 0) / list.length : null;
    return { teamId: r['Team ID'], team: r['Team name'], problemId: r['Problem ID'], status: r['Status'], count: list.length, average: r2(avg), judges: list };
  }).sort((a, b2) => (b2.average || -1) - (a.average || -1));
  return { ok: true, round, rows, max, judgeCount: Object.keys(judges).length };
}

/* ======================================================= TEAM DASHBOARD */

function teamLogin_(b) {
  const r = findTeam_(b.teamId, b.email);
  if (!r) return { ok: false, error: 'No team found with this Team ID and email.' };
  if (r['Status'] !== 'Shortlisted') return { ok: false, error: 'The team dashboard is for shortlisted teams of the 24-hour hackathon.' };
  const token = Utilities.getUuid(); CacheService.getScriptCache().put('ttok_' + token, r['Team ID'], 12 * 3600);
  return { ok: true, token };
}
function team_(token) {
  const id = token && CacheService.getScriptCache().get('ttok_' + token);
  if (!id) throw new Error('Session expired. Please log in again.');
  const r = regs_().find((x) => x['Team ID'] === id);
  if (!r || r['Status'] !== 'Shortlisted') throw new Error('Access closed for this team.');
  return r;
}
function teamData_(b) {
  const r = team_(b.token);
  const mine = {}; table_(SH.PROG, PROG_HEADERS).forEach((x) => { if (x['Team ID'] === r['Team ID']) { try { mine[x['Checkpoint']] = { data: JSON.parse(x['Data (JSON)']), updated: x['Updated'], late: x['Late'] === true }; } catch (e) { /* skip */ } } });
  return { ok: true, now: new Date().toISOString(), team: { teamId: r['Team ID'], name: r['Team name'], problemId: r['Problem ID'], members: members_(r).map((m) => m.name) }, checkpoints: checkpoints_(), updates: mine };
}
function teamUpdate_(b) {
  const r = team_(b.token);
  const cp = checkpoints_().find((c) => c.id === b.checkpoint);
  if (!cp) return { ok: false, error: 'Unknown checkpoint.' };
  const t = now_();
  if (t < ms_(cp.opensAt, 0)) return { ok: false, error: 'This checkpoint is not open yet.' };
  if (t > ms_(cp.dueAt, 0)) return { ok: false, error: 'The deadline for this checkpoint has passed.' };
  const d = b.data || {};
  let data;
  if (cp.final) {
    const gh = clean_(d.github, 300);
    if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+/.test(gh)) return { ok: false, error: 'Enter your public GitHub repository link (https://github.com/owner/repo).' };
    data = { github: gh, demo: clean_(d.demo, 300), ai: clean_(d.ai, 1500), notes: clean_(d.notes, 800) };
  } else {
    const pct = Math.max(0, Math.min(100, Number(d.percent) || 0));
    if (!clean_(d.done, 10)) return { ok: false, error: 'Write what you have done so far.' };
    data = { percent: pct, done: clean_(d.done, 1200), next: clean_(d.next, 800), blockers: clean_(d.blockers, 600), link: clean_(d.link, 300) };
  }
  const key = r['Team ID'] + '|' + cp.id;
  const row = [key, r['Team ID'], cp.id, JSON.stringify(data), new Date(), false];
  const ex = table_(SH.PROG, PROG_HEADERS).find((x) => x['Key'] === key);
  if (ex) sheet_(SH.PROG).getRange(ex._row, 1, 1, row.length).setValues([row]); else addRow_(SH.PROG, row);
  return { ok: true };
}
function listProgress_() {
  const rows = table_(SH.PROG, PROG_HEADERS).map((x) => { let d = {}; try { d = JSON.parse(x['Data (JSON)']); } catch (e) { /* skip */ } return { teamId: x['Team ID'], checkpoint: x['Checkpoint'], data: d, updated: x['Updated'] }; });
  const teams = regs_().filter((r) => r['Status'] === 'Shortlisted').map((r) => ({ teamId: r['Team ID'], team: r['Team name'], problemId: r['Problem ID'] }));
  return { ok: true, checkpoints: checkpoints_(), teams, rows };
}

/* ======================================================== ADMIN PASSWORD */

function changePassword_(b) {
  const cur = P().getProperty('ADMIN_PASS');
  if (String(b.oldPassword || '') !== cur) return { ok: false, error: 'Current password is wrong.' };
  const np = String(b.newPassword || '');
  if (np.length < 8 || !/[A-Za-z]/.test(np) || !/\d/.test(np)) return { ok: false, error: 'New password: at least 8 characters with letters and numbers.' };
  P().setProperty('ADMIN_PASS', np);
  return { ok: true };
}
