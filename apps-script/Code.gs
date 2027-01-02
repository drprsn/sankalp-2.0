/**
 * ==========================================================================
 *  SANKALP 2.0 — BACKEND (Google Apps Script)
 *  Maharaj Vijayaram Gajapathi Raj College of Engineering (Autonomous) — MVGRCE(A)
 *
 *  • Registrations → Google Sheet; PPT + ID cards → one Drive folder per team
 *  • Team IDs: SANKALP201, SANKALP202, …
 *  • Emails to ALL team members (registration, results, change requests)
 *  • One change request per team (team name OR one member), admin approves
 *  • One PPT re-upload per team: the leader asks once, admin approves or rejects once, then one new upload
 *  • Fee payment on the website (manual verification): QR code, Team ID lookup, transaction ID + screenshot,
 *    admin verifies → marks paid → sends the confirmation email (receipt + WhatsApp link)
 *  • Jury portal: admin creates/removes judges; judges score teams
 *  • Live website settings + admin panel
 *  • Finance team dashboard (/finance): verify fee payments with their own logins
 *
 *  After pasting a new version: Run setup() once, then
 *  Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy.
 *  The admin password lives only in Script properties (ADMIN_USER / ADMIN_PASS).
 * ==========================================================================
 */

const COLLEGE = 'Maharaj Vijayaram Gajapathi Raj College of Engineering (Autonomous) — MVGRCE(A)';
const SITE_URL = 'https://sankalp2027.vercel.app';
const EVENT_START = '2027-01-08T14:00:00+05:30'; // hour 0
const EVENT_END = '2027-01-09T14:00:00+05:30'; // code freeze
const SH = { REG: 'Registrations', CFG: 'Config', JURY: 'Jury', SCORES: 'Scores', REQ: 'Requests', PROG: 'Progress', TEAM: 'Team', FAC: 'Faculty associates' };
const MAX_PPT_MB = 10, MAX_ID_MB = 3, MIN_MEMBERS = 2, MAX_MEMBERS = 4, ID_START = 201;
const STATUSES = ['Submitted', 'Shortlisted', 'Waitlisted', 'Not shortlisted', 'Seat released', 'Dropped'];
const MF = ['Name', 'Roll no', 'Branch', 'Batch', 'Year', 'Section', 'Phone', 'Email', 'ID card'];
const MKEYS = ['name', 'roll', 'branch', 'batch', 'year', 'section', 'phone', 'email', 'idCard'];

const REG_HEADERS = ['Team ID', 'Submitted at', 'Team name', 'Problem ID', 'Problem title', 'Team size']
  .concat([1, 2, 3, 4].flatMap((i) => MF.map((f) => 'M' + i + ' ' + f)))
  .concat(['All roll numbers', 'Team folder', 'PPT link', 'Status', 'Fee paid', 'Modification', 'Emailed', 'Notes', 'Mentor', 'Mentor dept', 'Dashboard code', 'GitHub check', 'PPT change', 'Payment status', 'Transaction ID', 'Payment (JSON)', 'Round 1 rank', 'Round 1 score', 'ID check (JSON)', 'PPT view (PDF)', 'Consent (JSON)', 'Event problem (JSON)', 'Member changes (JSON)', 'Drop (JSON)']);
const JURY_HEADERS = ['Username', 'Name', 'Designation', 'Rounds', 'Salt', 'Hash', 'Active', 'Created', 'Type', 'Locations (JSON)'];
/** Evaluation venues for Round 2 (admin-editable in Content → Lab locations). Round 1 is online. */
const DEFAULT_LABS = ['Babbage Lab', 'Codd Lab', 'Panini Lab', 'Turing Lab', 'Lee Lab'];
const jType_ = (j) => (String(j['Type'] || '') === 'mentor' ? 'mentor' : 'judge');
const jLoc_ = (j) => { try { return JSON.parse(j['Locations (JSON)'] || '{}'); } catch (e) { return {}; } };
const SCORE_HEADERS = ['Key', 'Round', 'Team ID', 'Judge', 'Scores (JSON)', 'Total', 'Comment', 'Updated'];
const PROG_HEADERS = ['Key', 'Team ID', 'Checkpoint', 'Data (JSON)', 'Updated', 'Late'];
const REQ_HEADERS = ['Request ID', 'Team ID', 'Team name', 'Type', 'Details (JSON)', 'Reason', 'Status', 'Requested at', 'Decided at', 'Admin note'];

const DEFAULT_CRITERIA = {
  round1: { label: 'Round 1 · Online screening · 50', items: [['Problem understanding', 12], ['Feasibility of the solution', 12], ['Use of technology in the solution', 10], ['Innovation and originality', 10], ['Presentation quality', 6]] },
  day1: { label: 'Round 2A · Concept Review · 15', items: [['Problem understanding and domain insight', 6], ['Scope: the one feature (MVC) to build', 5], ['Team roles and plan, incl. AI tools', 4]] },
  day2: { label: 'Round 2B · Build Review · 5', items: [['Core flow working (even roughly)', 3], ['Progress against the plan', 2]] },
  final: { label: 'Round 2C · Grand Finale · 80', items: [['Presentation and pitch clarity', 15], ['Explanation and Q&A by every member (incl. AI use)', 15], ['Problem–solution fit and impact', 15], ['Innovation and usefulness', 15], ['Working prototype and demo', 20]] },
};
const EVENT_ROUNDS = ['day1', 'day2', 'final'];
const DEFAULT_CHECKPOINTS = [
  { id: 'c1', title: 'Problem map and plan (before Round 2A)', opensAt: '2027-01-08T14:50:00+05:30', dueAt: '2027-01-08T17:45:00+05:30' },
  { id: 'c2', title: 'Evening progress (after Round 2A)', opensAt: '2027-01-08T20:00:00+05:30', dueAt: '2027-01-08T21:45:00+05:30' },
  { id: 'c3', title: 'Pre-midnight build (before Round 2B)', opensAt: '2027-01-08T21:45:00+05:30', dueAt: '2027-01-08T23:15:00+05:30' },
  { id: 'c4', title: 'Early-morning progress', opensAt: '2027-01-09T01:30:00+05:30', dueAt: '2027-01-09T06:00:00+05:30' },
  { id: 'c5', title: 'Morning progress', opensAt: '2027-01-09T06:00:00+05:30', dueAt: '2027-01-09T11:00:00+05:30' },
  { id: 'final', title: 'Final code push (GitHub link)', opensAt: '2027-01-09T10:00:00+05:30', dueAt: '2027-01-09T14:15:00+05:30', final: true },
];
const PRIVATE_SETTINGS = ['dashCodeValidUntil', 'whatsappShortlisted', 'whatsappWaitlisted', 'paymentLink', 'financeCanEmail', 'crewNotice',
  'autoMoveUnpaid', 'autoOfferLeft', 'autoOfferHours', 'venueDesk', 'venueCrew', 'facultyEnabled', 'facultyTeams', 'facultyCrew', 'facultyNotice', 'crewConsentEnabled', 'crewConsentDueAt', 'deskEditContacts', 'deskEditLeader', 'consentParentEdit', 'venueTeams', 'deskEditScope', 'movesDesk', 'movesCrew'];

/* =================================================================== SETUP */

function setup() {
  const props = PropertiesService.getScriptProperties();
  let ss;
  if (props.getProperty('SHEET_ID')) ss = SpreadsheetApp.openById(props.getProperty('SHEET_ID'));
  else { ss = SpreadsheetApp.create('SANKALP 2.0 — Registrations'); props.setProperty('SHEET_ID', ss.getId()); }
  // A full copy of the sheet is saved before setup touches anything (Drive folder "SANKALP 2.0 — Backups").
  if (props.getProperty('SHEET_ID')) { try { backup_('before setup'); } catch (e) { Logger.log('Backup skipped: ' + e); } }
  // Headers are never overwritten or reordered: existing columns stay where they are, missing ones are added at the end.
  const ensure = (name, headers) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.getSheets().length === 1 && ss.getSheets()[0].getLastRow() === 0 ? ss.getSheets()[0].setName(name) : ss.insertSheet(name);
    const w = Math.max(sh.getLastColumn(), 1);
    const have = sh.getRange(1, 1, 1, w).getValues()[0].map((h) => String(h).trim());
    let last = have.reduce((a, h, i) => (h ? i + 1 : a), 0);
    headers.forEach((h) => { if (have.indexOf(h) < 0) { last++; sh.getRange(1, last).setValue(h); } });
    sh.getRange(1, 1, 1, Math.max(last, 1)).setFontWeight('bold').setBackground('#1B3A6B').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    delete COLS_[name];
    return sh;
  };
  const reg = ensure(SH.REG, REG_HEADERS);
  const col = (h) => cols_(SH.REG, REG_HEADERS)[h];
  const rowsTotal = Math.max(reg.getMaxRows() - 1, 1);
  reg.getRange(2, col('Status'), rowsTotal, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  tidyRegistrations_(reg);
  try { syncScoreTabs_(); } catch (e) { Logger.log('Score tabs: ' + e); }
  installBackupTrigger_();
  ensure(SH.CFG, ['Key', 'Value (JSON)']);
  ensure(SH.JURY, JURY_HEADERS);
  ensure(SH.SCORES, SCORE_HEADERS);
  ensure(SH.REQ, REQ_HEADERS);
  ensure(SH.PROG, PROG_HEADERS);
  if (!ss.getSheetByName(SH.FAC)) facSheet_();
  if (!ss.getSheetByName(SH.TEAM)) { const t = ss.insertSheet(SH.TEAM); t.getRange(1, 1, 1, TEAM_COLS.length).setValues([TEAM_COLS.map((c) => c[0])]).setFontWeight('bold').setBackground('#1B3A6B').setFontColor('#ffffff'); t.setFrozenRows(1); }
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
/** Safe tidy: team rows are never moved or rewritten. Only leftover empty tick boxes below the last team are removed. */
function tidyRegistrations_(reg) {
  const last = reg.getLastRow(); if (last < 2) return;
  const a = reg.getRange(1, 1, last, 1).getValues(); let lastTeam = 1;
  for (let i = a.length - 1; i >= 1; i--) if (String(a[i][0]).trim() !== '') { lastTeam = i + 1; break; }
  if (last > lastTeam) { try { reg.getRange(lastTeam + 1, cols_(SH.REG, REG_HEADERS)['Fee paid'], last - lastTeam, 1).removeCheckboxes(); } catch (e) { /* none */ } }
  Logger.log('Registrations checked: ' + (lastTeam - 1) + ' rows kept exactly as they are.');
}

/* ================================================================= BACKUPS
 * backup_ copies the whole spreadsheet into Drive folder "SANKALP 2.0 — Backups" (next to the sheet). A daily copy is
 * made automatically (trigger installed by setup) and the last 30 copies are kept. Run BACKUP by hand any time.
 */
function backupFolder_() {
  const file = DriveApp.getFileById(P().getProperty('SHEET_ID'));
  const parents = file.getParents(); const parent = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  const it = parent.getFoldersByName('SANKALP 2.0 — Backups');
  return it.hasNext() ? it.next() : parent.createFolder('SANKALP 2.0 — Backups');
}
function backup_(why) {
  const folder = backupFolder_();
  const stamp = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HH-mm');
  DriveApp.getFileById(P().getProperty('SHEET_ID')).makeCopy('Backup ' + stamp + ' (' + (why || 'manual') + ') — SANKALP 2.0 Registrations', folder);
  const files = []; const it = folder.getFiles(); while (it.hasNext()) { const f = it.next(); if (/Registrations$/.test(f.getName())) files.push(f); } // only sheet copies
  files.sort((x, y) => y.getDateCreated() - x.getDateCreated()).slice(30).forEach((f) => f.setTrashed(true));
}
/**
 * Full backup (runs every day at about 2 AM, and from Admin → Settings → Back up now):
 *  1. a copy of the whole Google Sheet (registrations, marks, judges, requests, progress, team, faculty, settings);
 *  2. a JSON file with every website setting and content list (what the admin panel edits);
 *  3. a copy of every uploaded file — team PPTs, ID cards, website images — into "Files". Only files not copied
 *     before are copied each day, so nothing is duplicated; files that were deleted on the website stay in the backup.
 * The website code itself is kept on GitHub (every push is a saved version).
 */
function fullBackup_(why) {
  const t0 = Date.now(); const log = [];
  backup_(why); log.push('sheet copied');
  const folder = backupFolder_(); const stamp = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HH-mm');
  const cfg = getConfig_(); ['viewers', 'finance', 'consentTeam', 'crewAuth', 'svHosts', 'facultyCo'].forEach((k) => { delete cfg[k]; }); // no password data in the export
  folder.createFile('Backup ' + stamp + ' — website settings and content.json', JSON.stringify(cfg, null, 1), 'application/json'); log.push('settings saved');
  let copied = 0;
  try { copied = backupFiles_(t0); log.push(copied + ' new files copied'); } catch (e) { log.push('files: ' + e); }
  const jsons = []; const it = folder.getFilesByType('application/json'); while (it.hasNext()) { const f = it.next(); if (/website settings/.test(f.getName())) jsons.push(f); }
  jsons.sort((x, y) => y.getDateCreated() - x.getDateCreated()).slice(30).forEach((f) => f.setTrashed(true));
  const status = { at: new Date().toISOString(), why: why || 'manual', log: log.join(' · '), folder: folder.getUrl() };
  P().setProperty('LAST_BACKUP', JSON.stringify(status));
  return status;
}
function backupFiles_(t0) {
  const root = backupFolder_(); const fit = root.getFoldersByName('Files'); const files = fit.hasNext() ? fit.next() : root.createFolder('Files');
  const doneIt = files.getFilesByName('_copied.json'); const doneFile = doneIt.hasNext() ? doneIt.next() : files.createFile('_copied.json', '{}', 'application/json');
  const done = JSON.parse(doneFile.getBlob().getDataAsString() || '{}'); let n = 0;
  const sub = (name) => { const i = files.getFoldersByName(name); return i.hasNext() ? i.next() : files.createFolder(name); };
  const walk = (src, dest) => {
    const fi = src.getFiles();
    while (fi.hasNext()) { if (Date.now() - t0 > 4.5 * 60 * 1000) return false; const f = fi.next(); if (done[f.getId()]) continue; f.makeCopy(f.getName(), dest); done[f.getId()] = 1; n++; }
    const di = src.getFolders();
    while (di.hasNext()) { const d = di.next(); const it = dest.getFoldersByName(d.getName()); if (walk(d, it.hasNext() ? it.next() : dest.createFolder(d.getName())) === false) return false; }
    return true;
  };
  [['FOLDER_ID', 'Team files (PPT + ID cards)'], ['ASSET_FOLDER_ID', 'Website images']].forEach(([prop, name]) => {
    const id = P().getProperty(prop); if (id) walk(DriveApp.getFolderById(id), sub(name));
  });
  doneFile.setContent(JSON.stringify(done));
  return n;
}
function BACKUP() { const s = fullBackup_('manual'); Logger.log('Backup done: ' + s.log + ' — ' + s.folder); }
function dailyBackup_() { fullBackup_('daily'); }
function backupStatus_() { try { return { ok: true, last: JSON.parse(P().getProperty('LAST_BACKUP') || 'null') }; } catch (e) { return { ok: true, last: null }; } }
function installBackupTrigger_() {
  try {
    if (!ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === 'dailyBackup_')) ScriptApp.newTrigger('dailyBackup_').timeBased().everyDays(1).atHour(2).create();
  } catch (e) { Logger.log('Daily backup not scheduled: ' + e); }
  installSeatsTrigger_();
}

/* ================================================================= HELPERS */

const P = () => PropertiesService.getScriptProperties();
/** Adds a row right after the last row that has something in column A (blank checkbox rows do not count). */
function addRow_(name, row) {
  const sh = sheet_(name); const last = sh.getLastRow();
  let n = last;
  if (last > 1) { const a = sh.getRange(1, 1, last, 1).getValues(); n = 1; for (let i = a.length - 1; i >= 0; i--) if (String(a[i][0]).trim() !== '') { n = i + 1; break; } }
  writeRow_(name, n + 1, row);
  return n + 1;
}
/* Columns are found by their header name, so data stays correct even if someone inserts or moves a column in the sheet. */
const COLS_ = {};
const HEADERS_OF_ = () => ({ [SH.REG]: REG_HEADERS, [SH.JURY]: JURY_HEADERS, [SH.SCORES]: SCORE_HEADERS, [SH.REQ]: REQ_HEADERS, [SH.PROG]: PROG_HEADERS, [SH.CFG]: ['Key', 'Value (JSON)'] });
function cols_(name, headers) {
  if (COLS_[name]) return COLS_[name];
  const sh = sheet_(name); const w = Math.max(sh.getLastColumn(), 1);
  const have = sh.getRange(1, 1, 1, w).getValues()[0].map((h) => String(h).trim());
  const map = {}; have.forEach((h, i) => { if (h && !(h in map)) map[h] = i + 1; });
  let last = have.reduce((a, h, i) => (h ? i + 1 : a), 0);
  (headers || []).forEach((h) => { if (!(h in map)) { last++; sh.getRange(1, last).setValue(h); map[h] = last; } }); // a new column is added at the end
  COLS_[name] = map; return map;
}
/** Writes one row given in the order of the code's header list, each value into the column with that header. */
function writeRow_(name, rowNum, values) {
  const headers = HEADERS_OF_()[name];
  if (!headers) { sheet_(name).getRange(rowNum, 1, 1, values.length).setValues([values]); return; }
  const map = cols_(name, headers); const sh = sheet_(name);
  const width = Math.max.apply(null, headers.map((h) => map[h]));
  const cur = sh.getRange(rowNum, 1, 1, width).getValues()[0];
  headers.forEach((h, i) => { if (i < values.length) cur[map[h] - 1] = values[i]; });
  sh.getRange(rowNum, 1, 1, width).setValues([cur]);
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
  const map = cols_(name, headers); const width = Math.max.apply(null, headers.map((h) => map[h]));
  return sh.getRange(2, 1, sh.getLastRow() - 1, width).getValues().map((r, i) => {
    const o = { _row: i + 2 };
    headers.forEach((h) => { const v = r[map[h] - 1]; o[h] = v instanceof Date ? v.toISOString() : v; });
    return o;
  }).filter((o) => String(o[headers[0]]).trim() !== ''); // ignore empty rows (e.g. leftover checkboxes)
}
const regs_ = () => table_(SH.REG, REG_HEADERS);
function setCell_(name, headers, row, header, value) { sheet_(name).getRange(row, cols_(name, headers)[header]).setValue(value); }

/* Config is read once per request (it also reads the Team and Faculty tabs); any write clears this copy. */
let CFG_MEMO_ = null;
function getConfig_() {
  if (CFG_MEMO_) return CFG_MEMO_;
  CFG_MEMO_ = getConfigRead_(); return CFG_MEMO_;
}
function getConfigRead_() {
  const sh = sheet_(SH.CFG);
  const cfg = {};
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(([k, v]) => { if (k) { try { cfg[k] = JSON.parse(v); } catch (e) { /* skip */ } } });
  if (cfg.teamSheet && Array.isArray(cfg.team)) cfg.team = teamFromSheet_(cfg.team, cfg.memberFields);
  if (cfg.facultySheet) cfg.faculty = facultyFromSheet_();
  return cfg;
}
function setConfigKey_(key, value) {
  CFG_MEMO_ = null;
  if (key === 'team' && Array.isArray(value)) { // people go to the Team tab of the sheet; only the levels stay in Config
    writeTeamSheet_(value, (readConfigKey_('memberFields') || {}));
    setConfigKey_('teamSheet', true);
    value = value.map((g) => Object.assign({}, g, { members: [] }));
  }
  if (key === 'faculty' && Array.isArray(value)) { // faculty associates live in their own tab of the sheet
    writeFacultySheet_(value); setConfigKey_('facultySheet', true); value = [];
  }
  if (key === 'memberFields' && readConfigKey_('teamSheet')) { // new or removed custom fields → refresh the sheet columns
    const levels = readConfigKey_('team') || [];
    writeTeamSheet_(teamFromSheet_(levels, readConfigKey_('memberFields')), value);
  }
  const sh = sheet_(SH.CFG);
  const keys = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map((r) => r[0]) : [];
  const json = JSON.stringify(value);
  if (json.length > 49000) throw new Error('"' + key + '" is too large to save.');
  const i = keys.indexOf(key);
  if (i >= 0) sh.getRange(i + 2, 2).setValue(json); else addRow_(SH.CFG, [key, json]);
  CFG_MEMO_ = null; bust_();
}
function readConfigKey_(key) {
  const sh = sheet_(SH.CFG); if (sh.getLastRow() < 2) return undefined;
  const row = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().find((r) => r[0] === key);
  try { return row ? JSON.parse(row[1]) : undefined; } catch (e) { return undefined; }
}

/* ======================================================================== TEAM TAB (people of the organising committee)
 * One row per person. "Level" must be one of the level titles (dropdown in the sheet). Rows can be added, edited,
 * reordered or deleted directly in the sheet; the website shows them within about 2 minutes. Saving the team in
 * Admin rewrites this tab. Extra columns appear for fields the admin adds (Team & faculty → Fields).
 */
const TEAM_COLS = [['Level', ''], ['Name', 'name'], ['Role', 'role'], ['Department', 'dept'], ['Roll no', 'roll'], ['Functionality', 'func'],
  ['Phone', 'phone'], ['Show phone on website', 'showPhone'], ['Email', 'email'], ['LinkedIn', 'linkedin'], ['Website', 'website'],
  ['Description', 'bio'], ['Photo', 'photo']];
const teamCols_ = (mf) => TEAM_COLS.concat(((mf && mf.custom) || []).filter((c) => c && c.key && c.label).map((c) => [c.label, c.key]));
function teamSheet_() {
  let sh = sheet_(SH.TEAM);
  if (!sh) { sh = ss_().insertSheet(SH.TEAM); sh.setFrozenRows(1); }
  return sh;
}
function teamFromSheet_(levels, mf) {
  const sh = teamSheet_(); const groups = levels.map((g) => Object.assign({}, g, { members: [] }));
  if (sh.getLastRow() < 2) return groups;
  const vals = sh.getRange(1, 1, sh.getLastRow(), Math.max(1, sh.getLastColumn())).getValues();
  const head = vals[0].map((h) => String(h).trim().toLowerCase());
  const cols = teamCols_(mf);
  const byLevel = {}; groups.forEach((g) => { byLevel[String(g.title || g.id).trim().toLowerCase()] = g; byLevel[String(g.id).toLowerCase()] = g; });
  for (let i = 1; i < vals.length; i++) {
    const row = vals[i]; const get = (label) => { const j = head.indexOf(label.toLowerCase()); return j < 0 ? '' : row[j]; };
    const name = String(get('Name')).trim(); const g = byLevel[String(get('Level')).trim().toLowerCase()];
    if (!name || !g) continue;
    const m = {};
    head.forEach((h, j) => { if (/^x_/.test(h) && String(row[j]).trim()) m[h] = String(row[j]).trim(); });
    cols.forEach(([label, key]) => { if (!key) return; const v = get(label);
      if (key === 'showPhone') { if (v === true || /^(true|yes|y|1)$/i.test(String(v))) m.showPhone = true; return; }
      const t = String(v == null ? '' : v).trim(); if (t) m[key] = t; });
    m.name = name; if (!m.role) m.role = '';
    g.members.push(m);
  }
  return groups;
}
function writeTeamSheet_(groups, mf) {
  const sh = teamSheet_(); const cols = teamCols_(mf);
  // values of fields that are not defined (any more) keep their own column, so nothing typed is lost
  const have = {}; cols.forEach((c) => { have[c[1]] = 1; });
  groups.forEach((g) => (g.members || []).forEach((m) => Object.keys(m || {}).forEach((k) => { if (/^x_/.test(k) && !have[k]) { have[k] = 1; cols.push([k, k]); } })));
  const lv = (g) => String(g.title || g.id); const titles = groups.filter((g) => !g.removed).map(lv); const known = {}; groups.forEach((g) => { known[lv(g).trim().toLowerCase()] = 1; known[String(g.id).toLowerCase()] = 1; });
  // keep rows typed in the sheet under a level that is not known (so nothing is lost)
  const keep = [];
  if (sh.getLastRow() > 1) {
    const vals = sh.getRange(1, 1, sh.getLastRow(), Math.max(1, sh.getLastColumn())).getValues();
    const li = vals[0].map((h) => String(h).trim().toLowerCase()).indexOf('level');
    vals.slice(1).forEach((r) => { if (li >= 0 && r.join('') && !known[String(r[li]).trim().toLowerCase()]) keep.push(r); });
  }
  const rows = [];
  groups.forEach((g) => (g.members || []).forEach((m) => { if (!m || !String(m.name || '').trim()) return;
    rows.push(cols.map(([, key]) => (!key ? lv(g) : key === 'showPhone' ? !!m.showPhone : (m[key] == null ? '' : String(m[key]))))); }));
  sh.clearContents(); try { sh.getDataRange().clearDataValidations(); } catch (e) { /* none */ }
  const width = Math.max(cols.length, keep.reduce((a, r) => Math.max(a, r.length), 0));
  sh.getRange(1, 1, 1, cols.length).setValues([cols.map((c) => c[0])]).setFontWeight('bold').setBackground('#1B3A6B').setFontColor('#ffffff');
  const all = rows.concat(keep.map((r) => { const x = r.slice(0, width); while (x.length < width) x.push(''); return x; }));
  if (all.length) sh.getRange(2, 1, all.length, width).setValues(all.map((r) => { const x = r.slice(); while (x.length < width) x.push(''); return x; }));
  const n = Math.max(all.length + 50, 100);
  if (sh.getMaxRows() < n + 1) sh.insertRowsAfter(sh.getMaxRows(), n + 1 - sh.getMaxRows());
  sh.getRange(2, 1, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(titles, true).setAllowInvalid(false).build());
  sh.getRange(2, 8, n, 1).insertCheckboxes();
  sh.setFrozenRows(1);
}

/* Faculty associates: one row per faculty member — Department, Name, Designation. Edit here or in Admin → Team &
 * faculty → Faculty list; both show the same list. Saving in Admin rewrites this tab. */
const FAC_DEPTS = ['CSE', 'DE', 'IECT', 'ECE', 'ME', 'EEE', 'CHEM', 'CIVIL', 'MBA'];
function facSheet_() {
  let sh = sheet_(SH.FAC);
  if (!sh) { sh = ss_().insertSheet(SH.FAC); sh.getRange(1, 1, 1, 3).setValues([['Department', 'Name', 'Designation']]).setFontWeight('bold').setBackground('#1B3A6B').setFontColor('#ffffff'); sh.setFrozenRows(1); }
  return sh;
}
function facultyFromSheet_() {
  const sh = facSheet_(); if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues()
    .map(([d, n, g]) => ({ dept: String(d).trim().toUpperCase(), name: String(n).trim(), designation: String(g).trim() }))
    .filter((f) => f.name && f.dept);
}
function writeFacultySheet_(list) {
  const sh = facSheet_();
  const rows = list.filter((f) => f && String(f.name || '').trim()).map((f) => [String(f.dept || '').toUpperCase(), String(f.name).trim(), String(f.designation || '').trim()]);
  sh.clearContents();
  sh.getRange(1, 1, 1, 3).setValues([['Department', 'Name', 'Designation']]).setFontWeight('bold').setBackground('#1B3A6B').setFontColor('#ffffff');
  if (rows.length) sh.getRange(2, 1, rows.length, 3).setValues(rows);
  const n = Math.max(rows.length + 50, 100);
  if (sh.getMaxRows() < n + 1) sh.insertRowsAfter(sh.getMaxRows(), n + 1 - sh.getMaxRows());
  sh.getRange(2, 1, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(FAC_DEPTS, true).setAllowInvalid(false).build());
  sh.setFrozenRows(1);
}

const settings_ = () => getConfig_().settings || {};
const criteria_ = () => Object.assign({}, DEFAULT_CRITERIA, getConfig_().criteria || {});
const checkpoints_ = () => getConfig_().checkpoints || DEFAULT_CHECKPOINTS;
const roundOk_ = (r) => Object.keys(criteria_()).indexOf(r) >= 0;

function members_(r) {
  const out = [];
  for (let i = 1; i <= MAX_MEMBERS; i++) {
    if (!r['M' + i + ' Name']) continue;
    const m = {}; MKEYS.forEach((k, j) => { m[k] = String(r['M' + i + ' ' + MF[j]] || ''); }); m.index = i;
    const c = mchg_(r)['M' + i]; if (c && c.tag) m.change = c.tag; out.push(m);
  }
  return out;
}
/* Approved member changes, kept so every dashboard can mark them: { M3: { tag: 'new member', replaced: {name, roll}, at }, removed: [{ name, roll, at }] } */
const dropOf_ = (r) => { try { return JSON.parse(r['Drop (JSON)'] || '{}') || {}; } catch (e) { return {}; } };
const mchg_ = (r) => { try { return JSON.parse(r['Member changes (JSON)'] || '{}') || {}; } catch (e) { return {}; } };
/** One line for dashboards, e.g. "New member: Ravi (replaced Kiran) · Removed: Sita". Empty if nothing changed. */
function memberNote_(r) {
  const c = mchg_(r); const out = [];
  members_(r).forEach((m) => { const x = c['M' + m.index]; if (x && x.tag) out.push('New member: ' + m.name + (x.replaced ? ' (replaced ' + x.replaced.name + ')' : '')); });
  (c.removed || []).forEach((x) => out.push('Removed: ' + x.name + ' (' + x.roll + ')'));
  return out.join(' · ');
}
/** For a team that already paid: a note when it now has fewer members than it paid for. */
function feeNote_(r) {
  if (!isPaid_(r)) return '';
  const p = payOf_(r); const paid = Number(p.received != null ? p.received : p.amount) || 0; const f = feeOf_(r);
  const bal = balanceDue_(r);
  if (bal > 0) return 'Balance fee ₹' + bal + ' pending for added member' + (addedNames_(r).length === 1 ? '' : 's') + (addedNames_(r).length ? ': ' + addedNames_(r).join(', ') : '') + (balancePending_(r) ? ' (balance payment waiting for check)' : '');
  return paidTotal_(r) > f.amount ? 'Paid ₹' + paidTotal_(r) + ' earlier; the team now has ' + f.n + ' member' + (f.n === 1 ? '' : 's') + ' (₹' + f.amount + '). Any refund is the admin\u2019s decision.' : '';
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

const mailHtml_ = (title, inner) => '<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;border:1px solid #dde3ee;border-radius:12px;overflow:hidden">' +
  '<div style="background:#0B1530;color:#fff;padding:18px 24px"><div style="font-size:20px;font-weight:bold">SANKALP 2.0 · Hackathon 2027</div><div style="opacity:.8">' + esc_(title) + '</div></div>' +
  '<div style="padding:20px 24px;color:#0B1530;line-height:1.55">' + inner + '</div>' +
  '<div style="background:#f3f6fb;padding:12px 24px;font-size:12px;color:#64748b">' + COLLEGE + ', Vizianagaram · sankalp@mvgrce.edu.in</div></div>';
function mail_(to, subject, title, inner, inline) {
  const list = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (!list.length) return false;
  if (MailApp.getRemainingDailyQuota() < list.length) return false;
  const o = { to: list.join(','), subject: subject, name: 'SANKALP 2.0 — MVGRCE(A)', htmlBody: mailHtml_(title, inner) };
  if (inline && Object.keys(inline).length) o.inlineImages = inline; // e.g. the payment QR code with the exact amount
  MailApp.sendEmail(o);
  return true;
}

/* ======================================================================== EMAIL TEMPLATES (editable in Admin → Emails)
 * Plain text with simple marks: an empty line starts a new paragraph, lines starting "- " are bullets, "1. " numbered,
 * **text** is bold. Placeholders in {curly brackets} are filled for each team. Team details and the member list are
 * added automatically where {teamDetails} and {members} appear.
 */
const EMAIL_DEFAULTS = {
  registration: { label: 'Registration received (to every member)', title: 'Round 1 submission received',
    subject: 'SANKALP 2.0 — Round 1 PPT submitted successfully · {teamId} · {teamName}',
    body: 'Dear team,\n\nYour **Round 1 PPT has been submitted successfully** for **SANKALP 2.0**. This email is sent to every team member.\n\n{teamDetails}\n\nScreening problem: **{problemId}** — {problemTitle}\nRound 1 mentor: {mentor}\n\n{members}\n\nKeep your Team ID safe. Shortlisted teams are announced on **{resultsDate}**; the result is emailed to the **team leader**. Any member can check the status on the website with the Team ID and their email.\n\nNeed to change the team name or one member? The team leader can raise **one** change request on the website; it applies only after the organisers approve it.' },
  shortlisted: { label: 'Round 1 result · Shortlisted (to team leader)', title: 'Round 1 result',
    subject: 'SANKALP 2.0 — Round 1 result: Shortlisted · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nCongratulations! Your team is **shortlisted** for the 24-hour SANKALP 2.0 hackathon on **8–9 January 2027** at MVGR College of Engineering. The judges liked your idea — well done to every member of the team!\n\n{scoreLine}\n\n**Next step: pay the fee to confirm your seat.** Your registration and seat are confirmed only after the fee is paid.\n\n1. Open the **Fee payment** section of the website: {paymentLink}\n2. Enter your Team ID **{teamId}**. The website shows the amount for your team — **{teamFee}** ({memberCount} members × {fee}) — and the payment QR code.\n3. The team leader pays **once for the whole team** by **{payBy}**, then enters the transaction ID and uploads the payment screenshot on the same page.\n4. The organisers check every payment with the account statement. After that, the team leader gets the **payment receipt** and the **official WhatsApp group link** by email.\n\nIf the fee is not paid by {payBy}, the seat is offered to the next team on the waitlist. The event-day problem statements are different from the screening problem and are revealed on 8 January.\n\nPlease share this email with your team members.\n\n{members}' },
  waitlisted: { label: 'Round 1 result · Waitlisted (to team leader)', title: 'Round 1 result',
    subject: 'SANKALP 2.0 — Round 1 result: Waitlisted · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nYour team is on the **waitlist** for SANKALP 2.0.\n\n{scoreLine}\n\nIf a shortlisted team does not pay the fee by **{payBy}**, its seat is offered to the next team on the waitlist, in the order of the Round 1 marks. If your team gets a seat, the team leader gets an email with the payment details. Please keep an eye on your email.\n\nWaitlist WhatsApp group: {waitlistWhatsapp}\n\nPlease share this email with your team members.\n\n{members}' },
  notShortlisted: { label: 'Round 1 result · Not shortlisted (to team leader)', title: 'Round 1 result',
    subject: 'SANKALP 2.0 — Round 1 result · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nThank you for taking part in SANKALP 2.0. After review by the judges, your team is not shortlisted this time.\n\n{scoreLine}\n\nEvery team that submitted in Round 1 receives a participation certificate by email. Keep building — we hope to see you at future events.\n\nPlease share this email with your team members.\n\n{members}' },
  dashboardCode: { label: 'Team dashboard code (resend, to team leader)', title: 'Team dashboard access',
    subject: 'SANKALP 2.0 — Team dashboard access code · {teamId}',
    body: 'Dear team leader,\n\n{teamDetails}\n\n{dashboardAccess}' },
  paymentPending: { label: 'Fee payment · details received, to be verified (to team leader)', title: 'Payment details received',
    subject: 'SANKALP 2.0 — Payment details received · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nWe have received your fee payment details and screenshot:\n\n- Amount: **{amount}** ({memberCount} members × {fee})\n- Transaction ID: **{transactionId}**\n\nThe organisers will verify the payment with the account statement. After verification you will get a **confirmation email** with the payment receipt and the **WhatsApp group link**.' },
  paymentReceipt: { label: 'Fee payment · confirmation + receipt + WhatsApp link (to team leader, sent by the admin)', title: 'Payment received — seat confirmed',
    subject: 'SANKALP 2.0 — Payment received, seat confirmed for the 24-hour hackathon · Receipt {receiptNo} · {teamId} · {teamName}',
    body: 'Dear team leader,\n\nThank you. **Your fee payment is received and your team\u2019s seat for the 24-hour SANKALP 2.0 hackathon (8–9 January 2027, 2 PM to 2 PM) is confirmed.**\n\n{receipt}\n\n**Join the official WhatsApp group now:** {whatsapp}\n\nAll event updates, the reporting time and the venue are shared in this group, so every member should join.\n\n**Next steps**\n\n- Every member gets the **parent consent form** by email. Day scholars: a parent signs it. Hostellers: the hostel warden signs it. Upload the signed form on the website before the event.\n- Bring your college ID card, laptop and charger on **8 January 2027, 2 PM**.\n\nPlease share this receipt and the group link with your team members.\n\n{members}' },
  paymentRejected: { label: 'Fee payment · could not be verified (to team leader)', title: 'Payment not verified',
    subject: 'SANKALP 2.0 — Payment could not be verified · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nWe could not verify the payment with transaction ID **{transactionId}**.\n\nReason: {adminNote}\n\nPlease check your payment app and submit the correct transaction ID again in the **Fee payment** section of the website: {website}. If you need help, contact the help desk on the website.' },
  promoted: { label: 'Waitlist → moved to the shortlist, seat offered (to team leader, sent by the admin)', title: 'Moved from the waitlist to the shortlist',
    subject: 'SANKALP 2.0 — Your team is moved from the waitlist to the shortlist · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nGood news! A seat has become free and your team is **moved from the waitlist to the shortlist** for the 24-hour SANKALP 2.0 hackathon (8–9 January 2027).\n\n**Your registration and seat are confirmed only after the fee is paid.** Open the **Fee payment** section of the website ({paymentLink}) and enter your Team ID **{teamId}**: it shows your amount — **{teamFee}** ({memberCount} members × {fee}) — and the payment QR code. The team leader pays once for the whole team by **{payBy}**, then enters the transaction ID and the screenshot on the same page.\n\nIf the fee is not paid by **{payBy}**, the seat goes to the next team on the waitlist.\n\n{fcfsNote}\n\nPlease share this email with your team members.\n\n{members}' },
  seatReleased: { label: 'Moved to the waitlist — fee not paid in time (to team leader, sent by the admin)', title: 'Moved to the waitlist',
    subject: 'SANKALP 2.0 — Fee not paid in time: team moved to the waitlist · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nThe last date to pay the fee for SANKALP 2.0 was **{payBy}**. We did not receive the payment from your team, so your team is **moved to the end of the waitlist** and the seat is offered to the next team.\n\nPayment is now closed for your team. If there is a genuine reason for the delay, the team leader can open the **Fee payment** section of the website ({paymentLink}), enter Team ID **{teamId}** and send a request with the reason. Payment opens again only if the organisers approve the request, and only while seats are still free.\n\nIf a seat becomes free again, the team leader gets an email.\n\nIf you paid before the last date and this is a mistake, reply to this email with the transaction ID and the screenshot.' },
  balanceDue: { label: 'Members added · balance fee to pay (to the team leader and the added members, sent by the admin)', title: 'Balance fee for added members',
    subject: 'SANKALP 2.0 — Balance fee for added members · {teamId} · {teamName}',
    body: 'Dear team leader and newly added member(s),\n\n{teamDetails}\n\nYour request to add members is **approved**. Added: **{addedMembers}**.\n\nYour team had already paid for the earlier members. **Balance fee to pay now: {balanceFee}** ({fee} per added member).\n\nOpen the **Fee payment** section of the website ({paymentLink}), enter your Team ID **{teamId}** — it shows only the balance amount — pay once, and enter the transaction ID and the screenshot on the same page.\n\nUntil the balance is paid and checked by the organisers, the **seat of the added member(s) is not confirmed**, and your team\'s **lab (venue) is not confirmed** either — it will not be shown in Team status. Once the balance is verified, the lab appears there as usual (after all consent forms are verified).\n\nFor any payment issue, contact the help desk on the website.' },
  latePayApproved: { label: 'Late payment request · approved (to team leader)', title: 'Late payment allowed',
    subject: 'SANKALP 2.0 — Late payment allowed · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nYour request to pay the fee after the last date is **approved**. Open the **Fee payment** section of the website ({paymentLink}) and enter your Team ID **{teamId}**: it shows your amount — **{teamFee}** ({memberCount} members × {fee}) — and the payment QR code. Pay by **{payBy}**, then enter the transaction ID and the screenshot on the same page.\n\nYour registration and seat are confirmed only after the payment is checked by the organisers.' },
  latePayRejected: { label: 'Late payment request · not approved (to team leader)', title: 'Late payment request',
    subject: 'SANKALP 2.0 — Late payment request · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nWe are sorry: your request to pay the fee after the last date could not be approved.\n\nNote from the organisers: {adminNote}' },
  consentForm: { label: 'Consent form · to every member of a paid team (one email per student, form attached)', title: 'Consent form for the 24-hour hackathon',
    subject: 'SANKALP 2.0 — Consent form for {studentName} ({roll}) · {teamId}',
    body: 'Dear {studentName},\n\nYour seat in the **24-hour SANKALP 2.0 hackathon** (8 January 2027, 2 PM to 9 January 2027, 2 PM, on the MVGR campus, with an overnight stay) is confirmed. A **signed consent form** is needed for every student.\n\nYour personal consent form is **attached** to this email (PDF).\n\n1. Print the form. **Day scholars:** your parent or guardian fills in and signs it. **Hostellers:** write your college hostel and room number; the hostel warden signs it.\n2. Open the website → **Register → Team status** → Team ID + your email → **Consent form**: choose day scholar or hosteller, enter your parent’s name and mobile number, and upload a clear photo or scan of the signed form.\n3. Bring the signed paper form with you on 8 January.\n\nLast date to upload: **{consentDue}**.\n\nWebsite: {consentLink}\n\nOur team may call your parent to inform them about the event.' },
  consentReminder: { label: 'Consent form · reminder (only students who have not uploaded it)', title: 'Reminder: consent form',
    subject: 'SANKALP 2.0 — Reminder: upload your signed consent form · {roll} · {teamId}',
    body: 'Dear {studentName},\n\nWe have not received your **signed consent form** for the 24-hour SANKALP 2.0 hackathon yet.\n\nPlease upload it on the website → **Register → Team status** → Team ID + your email → **Consent form**, by **{consentDue}**: {consentLink}\n\nThe form was emailed to you earlier; you can also download it again from the same place. Without the signed form you cannot stay on the campus for the 24 hours.' },
  idResubmit: { label: 'Help desk · ID card to upload again (to the members concerned + leader)', title: 'Please upload your college ID card again',
    subject: 'SANKALP 2.0 — Please upload your college ID card again · {teamId}',
    body: 'Dear student,\n\n{teamDetails}\n\nThe help desk could not verify the college ID card of:\n\n{idList}\n\nPlease upload a **clear photo of the college ID card** (front side, name and roll number readable) again on the website: **Register → Team status** → Team ID + your email → **Upload ID card again**: {website}\n\nThis is needed to enter the campus for the 24-hour hackathon.' },
};
const EMAIL_VARS = ['teamId', 'teamName', 'leaderName', 'problemId', 'problemTitle', 'mentor', 'fee', 'teamFee', 'payBy', 'paymentLink', 'whatsapp', 'waitlistWhatsapp', 'resultsDate', 'website', 'teamDetails', 'members', 'dashboardAccess', 'amount', 'memberCount', 'transactionId', 'receiptNo', 'paidAt', 'receipt', 'adminNote', 'payQr', 'scoreLine', 'idList', 'upiId', 'studentName', 'roll', 'consentLink', 'consentDue'];
function tpl_(key) { const c = (getConfig_().emailTemplates || {})[key] || {}; const d = EMAIL_DEFAULTS[key]; return { title: d.title, subject: c.subject || d.subject, body: c.body || d.body }; }
function emailVars_(r, extra) {
  const s = settings_(); const n = members_(r).length; const fee = Number(s.feePerParticipant || 600);
  const link = (u, label) => (u ? '<a href="' + esc_(u) + '">' + esc_(label || u) + '</a>' : '(link will follow)');
  return Object.assign({
    teamId: esc_(r['Team ID']), teamName: esc_(r['Team name']), leaderName: esc_((members_(r)[0] || {}).name || ''),
    problemId: esc_(r['Problem ID']), problemTitle: esc_(r['Problem title']),
    mentor: r['Mentor'] ? '<b>' + esc_(r['Mentor']) + '</b>' + (r['Mentor dept'] ? ' (' + esc_(r['Mentor dept']) + ')' : '') : 'not requested',
    fee: inr_(fee), teamFee: inr_(fee * n), balanceFee: inr_(r['Payment (JSON)'] !== undefined ? balanceDue_(r) : 0), addedMembers: esc_(r['Payment (JSON)'] !== undefined ? addedNames_(r).join(', ') || '—' : '—'), payBy: fmtDateTime_(payOf_(r).payBy || s.paymentClosesAt, '25 December 2026, 11:59 PM'),
    paymentLink: link(s.paymentLink || SITE_URL + '/#payment', s.paymentLink ? 'payment link' : SITE_URL + '/#payment'),
    whatsapp: link(s.whatsappShortlisted), waitlistWhatsapp: link(s.whatsappWaitlisted), resultsDate: fmtDate_(s.resultsPublishAt, '21 December 2026'),
    website: link(SITE_URL), teamDetails: teamHead_(r), members: memberTable_(r), dashboardAccess: '',
    amount: inr_(fee * n), memberCount: String(n), transactionId: esc_(r['Transaction ID'] || payOf_(r).utr || '—'), receiptNo: receiptNo_(r),
    paidAt: esc_(fmtDateTime_(payOf_(r).confirmedAt || payOf_(r).at, '—')), receipt: receiptHtml_(r), adminNote: esc_(payOf_(r).note || '—'),
    payQr: payQrHtml_(r, !!(extra && extra._preview)), scoreLine: '', idList: idListHtml_(r), upiId: esc_(s.paymentUpiId || ''),
    studentName: esc_((members_(r)[0] || {}).name || ''), roll: esc_((members_(r)[0] || {}).roll || ''), consentLink: link(SITE_URL + '/#register', SITE_URL + '/#register'),
    consentDue: esc_(fmtDateTime_(s.consentDueAt, '6 January 2027, 6 PM')),
    fcfsNote: fcfsNote_(r, (extra && extra._fcfs) || (r['Payment (JSON)'] !== undefined && payOf_(r).fcfs)),
  }, extra || {});
}
/** Seat offer to teams tied on marks when there are fewer seats than teams: first come, first served. */
function fcfsNote_(r, tied) {
  const box = (h) => '<div style="margin:14px 0;padding:12px 14px;border:2px solid #d97706;border-radius:10px;background:#fffbeb;color:#78350f">' + h + '</div>';
  if (!tied) return '<p>Seats are limited and are booked in the order of payment, so please pay early. When all seats are booked, payment closes even before the last date.</p>';
  const sc = r['Round 1 score'] === '' || r['Round 1 score'] == null ? '' : ' (' + esc_(r['Round 1 score']) + '/50)';
  return box('<b>Please note — first come, first served.</b> A few other teams on the waitlist have the same Round 1 marks as your team' + sc + '. To be fair to everyone, all these teams are being offered a seat at the same time. However, the seats left are fewer than the number of teams, so the seats will go to the teams that pay first. Once all the seats are filled, payment will close on its own, even if the last date has not come. <b>So please complete the payment as early as possible.</b>');
}
/** Turns template text into email HTML. */
function renderTpl_(text, vars) {
  const blocks = String(text || '').replace(/\r/g, '').split(/\n\s*\n/);
  const inline = (t) => esc_(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)).replace(/\n/g, '<br>');
  return blocks.map((b) => {
    const t = b.trim(); if (!t) return '';
    if (/^\{(teamDetails|members|dashboardAccess|receipt|payQr|scoreLine|idList|fcfsNote)\}$/.test(t)) return vars[t.slice(1, -1)] || '';
    const lines = t.split('\n');
    if (lines.every((l) => /^\s*-\s+/.test(l))) return '<ul>' + lines.map((l) => '<li>' + inline(l.replace(/^\s*-\s+/, '')) + '</li>').join('') + '</ul>';
    if (lines.every((l) => /^\s*\d+\.\s+/.test(l))) return '<ol>' + lines.map((l) => '<li>' + inline(l.replace(/^\s*\d+\.\s+/, '')) + '</li>').join('') + '</ol>';
    return '<p>' + inline(t) + '</p>';
  }).join('');
}
const plain_ = (h) => String(h).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
function buildEmail_(key, r, extra) {
  const t = tpl_(key); const v = emailVars_(r, extra);
  const subject = String(t.subject).replace(/\{(\w+)\}/g, (m, k) => (k in v ? plain_(v[k]) : m));
  let inner = renderTpl_(t.body, v);
  if (key === 'promoted' && String(t.body).indexOf('{fcfsNote}') < 0 && ((extra && extra._fcfs) || payOf_(r).fcfs)) inner += v.fcfsNote; // an edited template still gets the note
  // the QR code travels inside the email (not as a link), so it shows even when images from the web are blocked
  const inline = null; // no images are attached to emails (the payment QR is shown on the website only)
  return { subject, title: t.title, inner, inline: inline && inline.payqr ? inline : null };
}
/** Admin: preview a template for one team (or a sample team) without sending anything. */
/** Preview with the last date the admin has just chosen (the teams get it only when the offer is made). */
const payByOv_ = (b) => Object.assign(b.payBy && ms_(b.payBy, 0) ? { payBy: fmtDateTime_(b.payBy, '') } : {}, b.fcfs ? { _fcfs: true } : {});
function emailPreview_(b) {
  const key = EMAIL_DEFAULTS[b.key] ? b.key : 'shortlisted';
  const status = { shortlisted: 'Shortlisted', waitlisted: 'Waitlisted', notShortlisted: 'Not shortlisted' }[key];
  const all = regs_(); let r = all.find((x) => x['Team ID'] === b.teamId) || (status ? all.find((x) => x['Status'] === status) : null) || (b.key === 'paymentReceipt' ? all.find(isPaid_) : null) || all[0];
  if (!r) r = { 'Team ID': 'SANKALP201', 'Team name': 'Sample Team', 'Problem ID': 'SK-CSE-01', 'Problem title': 'Sample problem', 'Mentor': '', 'M1 Name': 'Sample Leader', 'M1 Roll no': '23331A0501', 'M1 Branch': 'CSE', 'M1 Email': 'leader@example.com' };
  if (b.subject !== undefined || b.body !== undefined) { // preview of unsaved text
    const v = emailVars_(r, { _preview: true, ...payByOv_(b), scoreLine: scoreLine_(r, key, metricOf_(b)), dashboardAccess: key === 'dashboardCode' ? dashCodeHtml_(r, '123456') : '' });
    const subject = String(b.subject || '').replace(/\{(\w+)\}/g, (m, k) => (k in v ? plain_(v[k]) : m));
    return { ok: true, teamId: r['Team ID'], team: r['Team name'], to: toOf_(key, r), subject, html: mailHtml_(EMAIL_DEFAULTS[key].title, renderTpl_(b.body, v)), recipients: recipientsOf_(key), list: b.withList ? recipientList_(key, b.teamIds, b.toAll) : undefined };
  }
  const e = buildEmail_(key, r, { _preview: true, ...payByOv_(b), scoreLine: scoreLine_(r, key, metricOf_(b)), dashboardAccess: key === 'dashboardCode' ? dashCodeHtml_(r, '123456') : '' });
  return { ok: true, teamId: r['Team ID'], team: r['Team name'], to: b.toAll ? emailsOf_(r).join(', ') : toOf_(key, r), subject: e.subject, html: mailHtml_(e.title, e.inner), recipients: recipientsOf_(key), list: b.withList ? recipientList_(key, b.teamIds, b.toAll) : undefined };
}
/** Who gets this email for one team: the registration email goes to every member, the others to the team leader. */
const addedEmails_ = (r) => { const c = mchg_(r); return members_(r).filter((m) => c['M' + m.index] && c['M' + m.index].added && /@/.test(m.email)).map((m) => m.email); };
const toOf_ = (key, r) => (key === 'balanceDue' ? leaderEmail_(r).concat(addedEmails_(r)).filter((e, i, a) => a.map((x) => String(x).toLowerCase()).indexOf(String(e).toLowerCase()) === i) : key === 'registration' || key === 'consentForm' ? emailsOf_(r) : key === 'consentReminder' ? consentPendingEmails_(r) : key === 'idResubmit' ? idResubmitTo_(r) : leaderEmail_(r)).join(', ');
function recipientsOf_(key) {
  if (key === 'paymentReceipt') { const l = regs_().filter(isPaid_); return { teams: l.length, notYetEmailed: l.filter((r) => String(r['Emailed']).indexOf('Receipt ✓') < 0).length }; }
  const status = { shortlisted: 'Shortlisted', waitlisted: 'Waitlisted', notShortlisted: 'Not shortlisted' }[key];
  if (!status) return null;
  const l = regs_().filter((r) => r['Status'] === status);
  return { teams: l.length, notYetEmailed: l.filter((r) => String(r['Emailed']).indexOf(status + ' ✓') < 0).length };
}
/**
 * Every team this result email goes to, for the check before sending: Team ID, team name, leader, leader email and
 * whether it was already emailed (those are skipped). teamIds (optional) = teams about to get this status.
 */
function recipientList_(key, teamIds, toAll) {
  if (key === 'paymentReceipt') {
    const ids = Array.isArray(teamIds) ? teamIds.map(String) : null;
    return regs_().filter((r) => isPaid_(r) && (!ids || ids.indexOf(String(r['Team ID'])) >= 0)).map((r) => ({ teamId: r['Team ID'], team: r['Team name'], leader: (members_(r)[0] || {}).name || '',
      email: leaderEmail_(r)[0] || '', members: members_(r).length, emailed: String(r['Emailed']).indexOf('Receipt ✓') >= 0 }));
  }
  const status = { shortlisted: 'Shortlisted', waitlisted: 'Waitlisted', notShortlisted: 'Not shortlisted' }[key];
  if (!status) { // any other email: exactly the teams the admin picked
    const ids2 = Array.isArray(teamIds) ? teamIds.map(String) : [];
    const tag = MAIL_TAGS[key] || '';
    return regs_().filter((r) => ids2.indexOf(String(r['Team ID'])) >= 0).map((r) => ({ teamId: r['Team ID'], team: r['Team name'], leader: (members_(r)[0] || {}).name || '',
      email: toAll ? emailsOf_(r).join(', ') : toOf_(key, r), members: members_(r).length, emailed: !!tag && String(r['Emailed']).indexOf(tag) >= 0 }));
  }
  const ids = Array.isArray(teamIds) ? teamIds.map(String) : null;
  return regs_().filter((r) => (ids ? ids.indexOf(String(r['Team ID'])) >= 0 : r['Status'] === status)).map((r) => ({
    teamId: r['Team ID'], team: r['Team name'], leader: (members_(r)[0] || {}).name || '', email: toAll ? emailsOf_(r).join(', ') : leaderEmail_(r)[0] || '', members: members_(r).length,
    emailed: String(r['Emailed']).indexOf(status + ' ✓') >= 0,
  }));
}
function emailTemplates_() {
  const saved = getConfig_().emailTemplates || {};
  return { ok: true, vars: EMAIL_VARS, templates: Object.keys(EMAIL_DEFAULTS).map((k) => ({ key: k, label: EMAIL_DEFAULTS[k].label, defaultSubject: EMAIL_DEFAULTS[k].subject, defaultBody: EMAIL_DEFAULTS[k].body, subject: (saved[k] || {}).subject || '', body: (saved[k] || {}).body || '' })) };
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
/**
 * Cross-check a person who is to join team `teamId` (replacement) against every other registered team:
 * same roll number or college email. Returns the reason to show, or '' when the person is free.
 * A shortlisted team cannot take a member of a waitlisted team (that would let a waitlisted student skip the queue).
 */
/** Was this student removed from another team earlier? Returns that team's ID (shown to the admin), or ''. */
function removedFrom_(m) {
  const roll = String(m.roll || '').toUpperCase();
  const x = regs_().find((t) => (mchg_(t).removed || []).some((y) => String(y.roll).toUpperCase() === roll));
  return x ? x['Team ID'] + ' · ' + x['Team name'] + ' (' + x['Status'] + ')' : '';
}
/** Marks a team as Dropped (not attending). The earlier status is kept so the admin can undo it. Fee details stay as they are; any refund is the admin's decision. */
function dropTeam_(r, reason, by) {
  const d = { from: r['Status'] || 'Submitted', reason: clean_(reason, 300), at: new Date().toISOString(), by: by || 'Admin', paid: isPaid_(r), members: members_(r).length, rank: origRank_(r) };
  setCell_(SH.REG, REG_HEADERS, r._row, 'Drop (JSON)', JSON.stringify(d));
  setCell_(SH.REG, REG_HEADERS, r._row, 'Status', 'Dropped'); r['Status'] = 'Dropped';
  bust_(); return d;
}
/** Drop-out OTP: a 6-digit code mailed to the team leader, valid for 10 minutes, 5 tries, one new code a minute. Only its hash is stored. */
function dropOtp_(b) {
  const s = settings_(); if (!truthy_(s.dropEnabled)) return { ok: false, error: 'Dropping out is not open right now. Please contact the help desk.' };
  const r = findTeam_(b.teamId, b.email);
  if (!r || String(r['M1 Email']).toLowerCase() !== clean_(b.email, 120).toLowerCase()) return { ok: false, error: 'Only the team leader can do this. Enter the Team ID and the team leader’s email.' };
  if (r['Status'] === 'Dropped') return { ok: false, error: 'Your team is already marked as dropped.' };
  const c = CacheService.getScriptCache(); const key = 'dotp:' + r['Team ID'];
  let o = {}; try { o = JSON.parse(c.get(key) || '{}'); } catch (e) { o = {}; }
  if (o.sent && now_() - o.sent < 60000) return { ok: false, error: 'A code was sent less than a minute ago. Please check the leader’s mailbox (and spam), or try again in a minute.' };
  const code = String(Math.floor(100000 + Math.random() * 900000));
  c.put(key, JSON.stringify({ h: hash_(r['Team ID'], code), exp: now_() + 600000, tries: 0, sent: now_() }), 900);
  const to = String(r['M1 Email']);
  mail_(to, 'SANKALP 2.0 — Code to confirm drop out · ' + r['Team ID'], 'Confirm drop out',
    '<p>Dear team leader,</p><p>Someone asked to <b>drop team ' + esc_(r['Team ID']) + ' · ' + esc_(r['Team name']) + '</b> from SANKALP 2.0 (not attending). If this was you, enter this code on the website:</p>' +
    '<p style="font-size:30px;font-weight:700;letter-spacing:8px;margin:18px 0">' + code + '</p><p>The code works for <b>10 minutes</b>. After you send the request, the organisers decide on it.</p>' +
    '<p>If you did <b>not</b> ask for this, ignore this email — nothing changes without this code.</p>');
  const at = to.indexOf('@'); return { ok: true, sentTo: to.slice(0, Math.min(2, at)) + '•••' + to.slice(at) };
}
/** Checks the drop-out OTP. Returns an error text, or '' when the code is right (the code is then used up). */
function dropOtpCheck_(r, otp) {
  const c = CacheService.getScriptCache(); const key = 'dotp:' + r['Team ID'];
  let o = null; try { o = JSON.parse(c.get(key) || 'null'); } catch (e) { o = null; }
  if (!o || !o.h || now_() > o.exp) return 'Get the code first: click “Send code to leader’s email”. A code works for 10 minutes.';
  if (o.tries >= 5) return 'Too many wrong codes. Please ask for a new code.';
  if (hash_(r['Team ID'], String(otp || '').trim()) !== o.h) { o.tries++; c.put(key, JSON.stringify(o), 900); return 'The code is not correct. ' + (5 - o.tries) + ' tries left.'; }
  c.remove(key); return '';
}
/** Admin: drop chosen teams with a reason. */
function adminDrop_(b) {
  const ids = (Array.isArray(b.teamIds) ? b.teamIds : []).map(String); const reason = clean_(b.reason, 300);
  if (!ids.length) return { ok: false, error: 'Choose the team(s) to drop.' }; if (!reason) return { ok: false, error: 'Write the reason for dropping.' };
  let done = 0; regs_().filter((r) => ids.indexOf(String(r['Team ID'])) >= 0 && r['Status'] !== 'Dropped').forEach((r) => { dropTeam_(r, reason, b.by || 'Admin'); done++; });
  return { ok: true, dropped: done };
}
/** Admin: undo a drop — the team gets back its earlier status. */
function undoDrop_(b) {
  const r = regs_().find((x) => x['Team ID'] === clean_(b.teamId, 20)); if (!r) return { ok: false, error: 'Team not found.' };
  if (r['Status'] !== 'Dropped') return { ok: false, error: 'This team is not dropped.' };
  const d = dropOf_(r); const to = STATUSES.indexOf(d.from) >= 0 && d.from !== 'Dropped' ? d.from : 'Waitlisted';
  if (isPaid_(r) || payStateOf_(r) === 'pending') { const st = seatState_(); if (members_(r).length > st.free) return { ok: false, error: 'No seat to bring this paid team back: ' + st.booked + ' of ' + st.cap + ' seats are booked (' + st.free + ' free).' }; }
  setCell_(SH.REG, REG_HEADERS, r._row, 'Status', to);
  d.undoneAt = new Date().toISOString(); d.undoneTo = to; setCell_(SH.REG, REG_HEADERS, r._row, 'Drop (JSON)', JSON.stringify({ history: (d.history || []).concat([d]) }));
  bust_(); return { ok: true, status: to };
}
/** Admin: the separate list of dropped teams. */
function listDropped_() {
  return { ok: true, rows: regs_().filter((r) => r['Status'] === 'Dropped').map((r) => { const d = dropOf_(r); return { teamId: r['Team ID'], team: r['Team name'], leader: (members_(r)[0] || {}).name || '', members: members_(r).length,
    from: d.from || '', reason: d.reason || '', at: d.at || '', by: d.by || '', paid: isPaid_(r), amount: isPaid_(r) ? paidTotal_(r) : 0 }; }) };
}
/** Dropped teams, teams moved up from the waitlist, and teams moved to the waitlist. full = admin (reasons, emails not sent yet);
 *  the help desk and the crew see it only when the admin allows (movesDesk / movesCrew), without reasons and without offers whose email is not sent. */
function movesList_(full, all) {
  all = all || regs_(); const lead = (r) => (members_(r)[0] || {}).name || '';
  const base = (r) => ({ teamId: r['Team ID'], team: r['Team name'], leader: lead(r), members: members_(r).length });
  const dropped = all.filter((r) => r['Status'] === 'Dropped').map((r) => { const d = dropOf_(r); return Object.assign(base(r), { at: d.at || '', from: d.from || '', paid: isPaid_(r) }, full ? { reason: d.reason || '', by: d.by || '' } : {}); });
  const up = all.filter((r) => r['Status'] === 'Shortlisted' && payOf_(r).offeredAt && (full || !payOf_(r).offerPending)).map((r) => { const p = payOf_(r); return Object.assign(base(r), { at: p.offeredAt, payBy: p.offerPending ? '' : (p.payBy || ''), state: payStateOf_(r) }, full ? { mailPending: !!p.offerPending } : {}); });
  const back = all.filter((r) => (r['Status'] === 'Waitlisted' && payOf_(r).movedBack) || r['Status'] === 'Seat released').map((r) => Object.assign(base(r), { at: payOf_(r).movedBack || '', released: r['Status'] === 'Seat released' }));
  const byAt = (a, b) => String(b.at).localeCompare(String(a.at));
  [dropped, up, back].forEach((l) => l.sort(byAt));
  const st = seatState_(settings_(), all);
  return { dropped, movedUp: up, movedBack: back, seats: { cap: st.cap, booked: st.booked, free: st.free, full: st.full } };
}
/** First empty member place (2..4) of a team, or 0. */
function freeSlot_(r) { for (let i = 2; i <= MAX_MEMBERS; i++) if (!String(r['M' + i + ' Name'] || '').trim() && !String(r['M' + i + ' Roll no'] || '').trim()) return i; return 0; }
/** Puts a new person in an empty place of the team (approved "Add members" request). */
function applyAdd_(r, m) {
  const idx = freeSlot_(r); if (!idx) return 0;
  MKEYS.forEach((k, j) => setCell_(SH.REG, REG_HEADERS, r._row, 'M' + idx + ' ' + MF[j], k === 'phone' ? "'" + m[k] : m[k]));
  const rolls = String(r['All roll numbers']).split(',').map((y) => y.trim()).filter(Boolean).concat([m.roll]);
  setCell_(SH.REG, REG_HEADERS, r._row, 'All roll numbers', rolls.join(', '));
  setCell_(SH.REG, REG_HEADERS, r._row, 'Team size', members_(regs_().find((x) => x['Team ID'] === r['Team ID'])).length);
  const mc = mchg_(r); mc['M' + idx] = { tag: 'added', added: true, at: new Date().toISOString() };
  setCell_(SH.REG, REG_HEADERS, r._row, 'Member changes (JSON)', JSON.stringify(mc));
  resetSlot_(r, idx); return idx;
}
/** Money received from a paid team: the first payment plus every verified balance payment. */
function paidTotal_(r) {
  const p = payOf_(r); if (!isPaid_(r)) return 0;
  return (Number(p.received != null ? p.received : p.amount) || 0) + (p.extra || []).filter((x) => x.state === 'paid').reduce((a, x) => a + (Number(x.received != null ? x.received : x.amount) || 0), 0);
}
/** Balance fee of a paid team that has more members now than it paid for (members added later). */
function balanceDue_(r) { if (!isPaid_(r)) return 0; return Math.max(0, feeOf_(r).amount - paidTotal_(r)); }
const balancePending_ = (r) => (payOf_(r).extra || []).some((x) => x.state === 'pending');
const addedNames_ = (r) => { const c = mchg_(r); return members_(r).filter((m) => c['M' + m.index] && c['M' + m.index].added).map((m) => m.name); };
function memberClash_(m, teamId) {
  const roll = String(m.roll || '').toUpperCase(), email = String(m.email || '').toLowerCase();
  const mine = regs_().find((x) => x['Team ID'] === teamId) || {};
  for (const x of regs_()) {
    const same = x['Team ID'] === teamId;
    for (const y of members_(x)) {
      const hit = roll && String(y.roll).toUpperCase() === roll ? 'roll number ' + roll : email && String(y.email).toLowerCase() === email ? 'email ' + email : '';
      if (!hit) continue;
      if (same) return 'This person (' + hit + ') is already in your team.';
      const st = x['Status'] || 'Submitted';
      if (st === 'Waitlisted' && mine['Status'] === 'Shortlisted') return 'Not allowed: this student (' + hit + ') is a member of a waitlisted team. A shortlisted team cannot replace its member with a student from a waitlisted team. Waitlisted teams get seats only in the order of Round 1 marks.';
      if (st === 'Waitlisted') return 'Not allowed: this student (' + hit + ') is a member of a waitlisted team. A student can be in only one team.';
      if (st === 'Shortlisted') return 'Not allowed: this student (' + hit + ') is already a member of another shortlisted team. A student can be in only one team.';
      return 'Not allowed: this student (' + hit + ') is already registered in another team. A student can be in only one team.';
    }
  }
  return '';
}
/** Live check from the change form: leader's Team ID + email, and the new person's roll / email / phone. */
function checkNewMember_(b) {
  const r = findTeam_(b.teamId, b.email);
  if (!r || String(r['M1 Email']).toLowerCase() !== clean_(b.email, 120).toLowerCase()) return { ok: false, error: 'Only the team leader can check this.' };
  const m = cleanMember_(b.member || {});
  const why = memberClash_(m, r['Team ID']);
  return { ok: true, free: !why, reason: why };
}
function memberError_(m, label) {
  if (!m.name || !m.roll || !m.branch || !m.batch || !m.year) return label + ': fill in all details.';
  if (!/^[6-9]\d{9}$/.test(m.phone)) return label + ': enter a valid 10-digit mobile number.';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m.email)) return label + ': enter a valid email.';
  return null;
}

/* ===================================================================== GET */

function doGet(e) {
  CFG_MEMO_ = null; SHOT_FROM_MEMO_ = 0;
  try {
    const a = e.parameter.action || 'config';
    if (a === 'config') return out_(cachedPublicConfig_());
    if (a === 'status') return out_(status_(e.parameter.teamId, e.parameter.email));
    if (a === 'mentors') return out_(mentorInfo_());
    if (a === 'checkName') return out_({ ok: true, taken: nameTaken_(clean_(e.parameter.name, 60)) });
    if (a === 'payLookup') return out_(payLookup_(e.parameter.teamId));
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
function bust_() { try { CacheService.getScriptCache().removeAll(['pubcfg', 'svcfg', 'svboard']); } catch (e) { /* ignore */ } }

function publicConfig_() {
  const cfg = getConfig_();
  const s = cfg.settings || {};
  const pub = {}; Object.keys(s).forEach((k) => { if (PRIVATE_SETTINGS.indexOf(k) < 0) pub[k] = s[k]; });
  if (s.paymentShowQr === false || String(s.paymentShowQr) === 'false') { delete pub.paymentQr; delete pub.paymentQrText; delete pub.paymentUpiId; delete pub.paymentAccounts; }
  if (!(s.paymentShowBank === true || String(s.paymentShowBank) === 'true')) ['paymentBankName', 'paymentBankHolder', 'paymentBankAccount', 'paymentBankIfsc', 'paymentBankBranch'].forEach((k) => delete pub[k]); // bank details only while shown // QR hidden by the admin
  const res = { ok: true, config: { settings: pub } };
  // private keys: never sent to the website (logins, password hashes, duties, assignments, templates)
  const hidden = ['settings', 'dayProblems', 'judgeAssign', 'finalOverride', 'viewers', 'finance', 'helpdesk', 'studentShow', 'emailTemplates', 'survivathon', 'svHosts', 'svBonus', 'svRuns',
    'consentTeam', 'consentText', 'crewAuth', 'crewDuty', 'certs', 'certSigners', 'certDesigns', 'teamAlerts', 'hostelUndertakings',
    'venues', 'facultyCo', 'crewConsent', 'crewConsentText', 'crewStay', 'scoreMail', 'greetRun', 'greetLog'];
  Object.keys(cfg).forEach((k) => { if (hidden.indexOf(k) < 0) res.config[k] = cfg[k]; });
  // Event-day problem statements are never sent to the public website: teams see them only in the team dashboard.
  // student contact numbers are public only when the student agreed (showPhone)
  // Team fields: the admin decides which details appear (config memberFields; older studentShow still honoured).
  const mf = cfg.memberFields || {}; const ss = cfg.studentShow || {};
  const STUD = ['student-organisers', 'student-coordinators', 'volunteers'];
  const isStud = (g) => g.tier === 'students' || STUD.indexOf(g.id) >= 0;
  const hideOf = (tier) => { const h = {}; Object.keys(mf[tier] || {}).forEach((k) => { if (mf[tier][k] && (mf[tier][k].show === false || mf[tier][k].use === false)) h[k] = 1; });
    if (tier === 'students' && !mf.students) Object.keys(ss).forEach((k) => { if (ss[k] === false) h[k] = 1; }); return h; };
  const hideF = hideOf('faculty'), hideS = hideOf('students');
  const custom = Array.isArray(mf.custom) ? mf.custom : [];
  if (Array.isArray(res.config.team)) res.config.team = res.config.team.map((g) => { const st = isStud(g); const hide = st ? hideS : hideF;
    return Object.assign({}, g, { members: (g.members || []).map((m) => {
      const c = Object.assign({}, m);
      Object.keys(hide).forEach((k) => { delete c[k]; });
      if (st) { delete c.website; if (!c.showPhone) delete c.phone; } else { delete c.phone; delete c.email; }
      Object.keys(c).forEach((k) => { if (/^x_/.test(k)) { const f = custom.find((x) => x.key === k); if (!f || f.show === false || (f.tier !== 'all' && f.tier !== (st ? 'students' : 'faculty'))) delete c[k]; } });
      return c;
    }) }); });
  res.config.studentShow = Object.assign({}, ss);
  // Help desk: only the people and the details the admin chose
  const hd = cfg.helpdesk;
  if (hd && hd.enabled !== false && Array.isArray(hd.people) && hd.people.length) {
    const f = Object.assign({ role: true, func: true, dept: false, roll: false, phone: true, email: false }, hd.fields || {});
    res.config.helpdesk = { title: hd.title || '', note: hd.note || '', fields: f, people: hd.people.map((x) => { const o = { name: x.name }; Object.keys(f).forEach((k) => { if (f[k] && x[k]) o[k] = x[k]; }); return o; }) };
  }
  if (truthy_(s.showSubmissions)) {
    res.config.submissions = regs_().map((r) => ({ team: r['Team name'], ps: r['Problem ID'], depts: Array.from(new Set(members_(r).map((m) => m.branch))).join(', '), at: r['Submitted at'] }));
  }
  if (truthy_(s.showEventScores)) {
    // Event-day rounds only. Round 1 (screening) marks are never published.
    res.config.leaderboard = scoreSummary_('overall').rows.filter((x) => x.count > 0).map((x) => ({ team: x.team, ps: x.problemId, parts: x.parts, total: x.average }));
  }
  const mi = mentorInfo_(); res.config.mentorLoad = mi.load;
  if (s.resultsPublished) {
    const sh = resultsShow_(s);
    // Serial number, team name and Team ID only, in the order of the Round 1 marks (the shortlisting order), so the
    // waitlist shows who comes next. No problem statement, leader or marks on the website.
    const all = byRank_(regs_());
    const row = (r, i) => { const o = { sno: i + 1, team: r['Team name'] }; if (sh.teamId) o.teamId = r['Team ID']; if (sh.paid) o.paid = r['Fee paid'] === true; if (sh.rank && origRank_(r)) o.rank = origRank_(r);
      if (sh.late && r['Status'] === 'Shortlisted' && payLate_(r, s)) o.late = 'unpaid';           // last date over, not paid yet (red)
      if (sh.late && r['Status'] === 'Waitlisted' && payOf_(r).movedBack) o.late = 'moved';          // moved to the waitlist for not paying in time (red)
      return o; };
    res.config.resultsShow = sh;
    // A team offered a seat shows in the shortlist only after the admin approves it and sends its email.
    if (sh.shortlist) res.config.shortlist = all.filter((r) => pubStatus_(r) === 'Shortlisted').map(row);
    if (sh.waitlist) res.config.waitlist = all.filter((r) => pubStatus_(r) === 'Waitlisted').map(row);
    // Confirmed seats: shortlisted teams whose fee is verified. Team name and Team ID only; the lab only when the admin
    // allows it, and for each team only after every member's consent form is verified (and any balance fee is paid).
    if (sh.confirmed) {
      const vc = sh.venueList ? venueCfg_() : null;
      res.config.confirmed = all.filter((r) => r['Status'] === 'Shortlisted' && isPaid_(r)).map((r, i) => {
        const o = { sno: i + 1, team: r['Team name'], teamId: r['Team ID'] };
        if (vc) { const lab = venueReleased_(r, vc); o.lab = lab ? placeLabel_(vc, r['Team ID']) : ''; }
        return o; });
    }
  }
  return res;
}

/** Round 1 rank as first given (a team moved to the end of the waitlist keeps its original rank here). */
const origRank_ = (r) => Number(payOf_(r).origRank) || Number(r['Round 1 rank']) || null;
/** Status shown to the public and to the team: a seat offered from the waitlist stays "Waitlisted" until the admin sends its email. */
const pubStatus_ = (r) => (r['Status'] === 'Shortlisted' && payOf_(r).offerPending ? 'Waitlisted' : r['Status']);
/** Shortlisted, fee not paid, nothing waiting for the check, and the time to pay is over. */
function payLate_(r, s) {
  if (r['Status'] !== 'Shortlisted' || isPaid_(r) || payStateOf_(r) === 'pending' || payOf_(r).offerPending) return false;
  const w = payWindow_(r, s); return !!w && !/not open/.test(w);
}
/** Teams in shortlisting order: Round 1 rank saved with the shortlist, then the Round 1 score, then Team ID. */
function byRank_(list) {
  const rk = (r) => Number(r['Round 1 rank']) || 1e9; const sc = (r) => (r['Round 1 score'] === '' || r['Round 1 score'] == null ? -1 : Number(r['Round 1 score']));
  return list.slice().sort((a, b) => rk(a) - rk(b) || sc(b) - sc(a) || String(a['Team ID']).localeCompare(String(b['Team ID'])));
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
  const published = !!s.resultsPublished && resultsShow_(s).teamStatus;
  const st = r['Status'] === 'Dropped' ? 'Dropped' : published ? pubStatus_(r) : 'Submitted';
  const w = pptWindow_(s); const pay = truthy_(s.paymentEnabled);
  const res = { ok: true, team: r['Team name'], teamId: r['Team ID'], problem: r['Problem ID'], status: st, paid: isPaid_(r), published,
    members: members_(r).map((m) => ({ index: m.index, name: m.name, roll: m.roll, branch: m.branch, change: m.change || '' })), modification: String(r['Modification'] || ''), changePending: changePending_(r), memberNote: memberNote_(r),
    leader: String(r['M1 Email']).toLowerCase() === clean_(email, 120).toLowerCase(), pptChange: pptState_(r), pptRequestOpen: w.enabled && now_() <= w.reqClose,
    pptUploadOpen: now_() <= w.upClose, pptUploadUntil: new Date(w.upClose).toISOString(), payState: payStateOf_(r), payOnSite: pay && !payWindow_(r, s),
    idResubmit: idResubmitList_(r), memberChangeOpen: !truthy_(s.memberChangeStopped) && now_() <= ms_(s.changeRequestsCloseAt, ms_('2027-01-05T23:59:59+05:30', 0)),
    consent: published && st === 'Shortlisted' && isPaid_(r) ? consentStatus_(r, clean_(email, 120).toLowerCase()) : null,
    venue: published && st === 'Shortlisted' && isPaid_(r) ? teamVenue_(r, s) : null };
  // The WhatsApp group link is given only after the payment is confirmed AND the admin has cross-checked it.
  if (published && st === 'Shortlisted' && isPaid_(r) && payOf_(r).adminChecked) res.whatsapp = s.whatsappShortlisted || '';
  if (published && st === 'Shortlisted') res.paymentLink = s.paymentLink || (pay ? SITE_URL + '/#payment' : '');
  if (published && st === 'Waitlisted') res.whatsapp = s.whatsappWaitlisted || '';
  if (published && st === 'Waitlisted') { const wl = byRank_(regs_().filter((x) => pubStatus_(x) === 'Waitlisted')); res.waitlistPosition = wl.findIndex((x) => x['Team ID'] === r['Team ID']) + 1; }
  if (published && st === 'Waitlisted' && payOf_(r).movedBack) res.movedBack = { at: payOf_(r).movedBack, closedAt: payOf_(r).payBy || s.paymentClosesAt || '' };
  if (r['Status'] === 'Dropped') res.dropped = { reason: dropOf_(r).reason || '', at: dropOf_(r).at || '' };
  if (published && balanceDue_(r) > 0) res.balance = { due: balanceDue_(r), names: addedNames_(r), pending: balancePending_(r) };
  if (published && st === 'Shortlisted' && !isPaid_(r)) { res.payBy = payOf_(r).payBy || s.paymentClosesAt || ''; res.payLate = payLate_(r, s); }
  const sh = resultsShow_(s);
  if (published && sh.rank && origRank_(r)) { res.rank = origRank_(r); res.rankOf = regs_().filter((x) => Number(x['Round 1 rank'])).length; }
  if (published && sh.marks) {
    const sc = r1Score_(r);
    if (sc != null) res.marks = { total: sc, max: criteria_().round1.items.reduce((a, x) => a + Number(x[1]), 0),
      criteria: sh.criteria ? r1Crit_(r).map((c) => ({ label: c[0], max: Number(c[1]), score: c[2] })) : null };
  }
  return res;
}

/** Admin panel copy of the settings: login lists without password hashes or salts (they never leave the server). */
function noSecrets_(cfg) {
  ['viewers', 'finance', 'consentTeam', 'facultyCo', 'svHosts'].forEach((k) => { if (Array.isArray(cfg[k])) cfg[k] = cfg[k].map((v) => { const o = Object.assign({}, v); delete o.hash; delete o.salt; return o; }); });
  if (cfg.crewAuth && typeof cfg.crewAuth === 'object') { const o = {}; Object.keys(cfg.crewAuth).forEach((r) => { o[r] = { custom: !!cfg.crewAuth[r].hash, blocked: !!cfg.crewAuth[r].blocked }; }); cfg.crewAuth = o; }
  return cfg;
}

/* ==================================================================== POST */

function doPost(e) {
  CFG_MEMO_ = null; SHOT_FROM_MEMO_ = 0;
  const lock = LockService.getScriptLock();
  try {
    const b = JSON.parse(e.postData.contents || '{}');
    const a = b.action;
    // public
    if (a === 'register') { lock.waitLock(25000); return out_(register_(b)); }
    if (a === 'requestChange') { lock.waitLock(25000); return out_(requestChange_(b)); }
    if (a === 'checkNewMember') return out_(checkNewMember_(b));
    if (a === 'payShot') { lock.waitLock(20000); return out_(payShot_(b)); }
    if (a === 'dropOtp') { lock.waitLock(20000); return out_(dropOtp_(b)); }
    if (a === 'requestPpt') { lock.waitLock(25000); return out_(requestPpt_(b)); }
    if (a === 'uploadPpt') { lock.waitLock(25000); return out_(uploadPpt_(b)); }
    if (a === 'paySubmit') { lock.waitLock(25000); return out_(paySubmit_(b)); }
    if (a === 'login') return out_(adminLogin_(b));
    if (a === 'judgeLogin') return out_(judgeLogin_(b));
    if (a === 'teamLogin') return out_(teamLogin_(b));
    if (a === 'viewerLogin') return out_(viewerLogin_(b));
    if (a === 'viewerData') return out_(viewerData_(b));
    if (a === 'financeLogin') return out_(financeLogin_(b));
    if (a === 'financeData') return out_(financeData_(b));
    if (a === 'financeDecide') { lock.waitLock(20000); return out_(financeDecide_(b)); }
    if (a === 'financeSend') { lock.waitLock(25000); return out_(financeSend_(b)); }
    if (a === 'financeFile') { let v; try { v = finUser_(b.token); } catch (e) { return out_({ ok: false, error: e.message, expired: true }); } const r = regs_().find((x) => x['Team ID'] === String(b.teamId)); return out_(r ? fileOut_(payOf_(r).shot, 5) : { ok: false, error: 'Team not found.' }); }
    if (/^sv[A-Z]/.test(a)) return out_({ ok: false, error: 'Survivathon is not part of the SANKALP 2.0 website.' }); // run separately
    if (a === 'teamData') return out_(teamData_(b));
    if (a === 'teamPickProblem') { lock.waitLock(20000); return out_(teamPickProblem_(b)); }
    if (a === 'crewParentCall') { lock.waitLock(20000); return out_(crewParentCall_(b)); }
    // Update 34: payments, jury PDF, help desk ID check, consent forms, crew, certificates (public parts)
    if (a === 'payLateRequest') { lock.waitLock(20000); return out_(payLateRequest_(b)); }
    if (a === 'judgePpt') return out_(judgePpt_(b));
    if (a === 'viewerIdCard') return out_(viewerIdCard_(b));
    if (a === 'viewerIdMark') { lock.waitLock(20000); return out_(viewerIdMark_(b)); }
    if (a === 'viewerChangeReq') { lock.waitLock(20000); return out_(viewerChangeReq_(b)); }
    if (a === 'consentParentEdit') { lock.waitLock(20000); return out_(consentParentEdit_(b)); }
    if (a === 'reuploadId') { lock.waitLock(25000); return out_(reuploadId_(b)); }
    if (a === 'consentDownload') return out_(consentDownload_(b));
    if (a === 'consentSubmit') { lock.waitLock(25000); return out_(consentSubmit_(b)); }
    if (a === 'ctLogin') return out_(ctLogin_(b));
    if (a === 'consentData') return out_(consentData_(b));
    if (a === 'consentFile') return out_(consentFile_(b));
    if (a === 'consentUpdate') { let v; try { v = ctUser_(b.token); } catch (e) { return out_({ ok: false, error: e.message, expired: true }); } lock.waitLock(20000); return out_(consentUpdate_(b, v.name + ' (consent team)')); }
    if (a === 'crewLogin') return out_(crewLogin_(b));
    if (a === 'crewData') return out_(crewData_(b));
    if (a === 'crewConsentDownload') return out_(crewConsentDownload_(b));
    if (a === 'crewConsentSubmit') { lock.waitLock(25000); return out_(crewConsentSubmit_(b)); }
    if (a === 'facLogin') return out_(facLogin_(b));
    if (a === 'facData') return out_(facData_(b));
    if (a === 'facConsentFile') return out_(facConsentFile_(b));
    if (a === 'facConsentForms') return out_(facConsentForms_(b));
    if (a === 'facConsentUpdate') { lock.waitLock(20000); return out_(facConsentUpdate_(b)); }
    if (a === 'certVerify') return out_(certVerify_(b));
    if (a === 'teamUpdate') { lock.waitLock(20000); return out_(teamUpdate_(b)); }
    // jury
    if (a === 'judgeData') return out_(judgeData_(b));
    if (a === 'judgeScore') { lock.waitLock(20000); return out_(judgeScore_(b)); }
    // admin
    checkAdmin_(b.token);
    if (a === 'listRegs') return out_({ ok: true, rows: regs_(), statuses: STATUSES });
    if (a === 'getConfig') return out_({ ok: true, config: noSecrets_(getConfig_()) });
    if (a === 'saveConfig') { lock.waitLock(20000); setConfigKey_(clean_(b.key, 40), b.value); return out_({ ok: true }); }
    if (a === 'setStatus') { lock.waitLock(20000); return out_(setStatus_(b.updates || [])); }
    if (a === 'notify') return out_(notify_(b.status, { teamIds: b.teamIds, metric: metricOf_(b) }));
    if (a === 'applyShortlist') { lock.waitLock(25000); return out_(applyShortlist_(b)); }
    if (a === 'resendRegEmails') return out_(resendRegEmails_());
    if (a === 'uploadImage') return out_(uploadImage_(b));
    if (a === 'uploadDoc') return out_(uploadDoc_(b));
    if (a === 'deleteTeam') { lock.waitLock(20000); return out_(deleteTeam_(b.teamId)); }
    if (a === 'deleteTeams') { lock.waitLock(25000); const ids = (Array.isArray(b.teamIds) ? b.teamIds : []).slice(0, 500); const res = ids.map((id) => deleteTeam_(id)); return out_({ ok: true, deleted: res.filter((x) => x.ok).length, failed: res.filter((x) => !x.ok).map((x) => x.error), next: 'SANKALP' + nextTeamNo_(regs_()) }); }
    if (a === 'nextTeamId') return out_({ ok: true, next: 'SANKALP' + nextTeamNo_(regs_()), count: regs_().length });
    if (a === 'listRequests') return out_({ ok: true, rows: table_(SH.REQ, REQ_HEADERS) });
    if (a === 'decideRequest') { lock.waitLock(20000); return out_(decideRequest_(b)); }
    if (a === 'listPayments') { lock.waitLock(20000); return out_(listPayments_()); }
    if (a === 'decidePayment') { lock.waitLock(20000); return out_(decidePayment_(b)); }
    if (a === 'sendPayConfirm') { lock.waitLock(25000); return out_(sendPayConfirm_(b)); }
    if (a === 'listFinance') return out_(listFinance_());
    if (a === 'saveFinance') { lock.waitLock(20000); return out_(saveFinance_(b)); }
    if (a === 'deleteFinance') { lock.waitLock(20000); return out_(deleteFinance_(b)); }
    if (a === 'listJudges') return out_({ ok: true, rows: table_(SH.JURY, JURY_HEADERS).map((j) => ({ username: j['Username'], name: j['Name'], designation: j['Designation'], rounds: String(j['Rounds']).split(',').filter(Boolean), active: j['Active'] === true, type: jType_(j), locations: jLoc_(j) })) });
    if (a === 'saveJudge') { lock.waitLock(20000); return out_(saveJudge_(b)); }
    if (a === 'listViewers') return out_(listViewers_());
    if (a === 'emailTemplates') return out_(emailTemplates_());
    if (a === 'emailPreview') return out_(emailPreview_(b));
    if (a === 'backupStatus') return out_(backupStatus_());
    if (a === 'backupNow') return out_(Object.assign({ ok: true }, fullBackup_('admin')));
    if (a === 'saveViewer') { lock.waitLock(20000); return out_(saveViewer_(b)); }
    if (a === 'deleteViewer') { lock.waitLock(20000); return out_(deleteViewer_(b)); }
    if (a === 'removeJudge') { lock.waitLock(20000); return out_(removeJudge_(b)); }
    if (a === 'scoreSummary') return out_(scoreSummary_(b.round));
    if (a === 'publishResults') return out_(publishResults_(b));
    if (a === 'sendResults') { lock.waitLock(28000); return out_(sendResults_(b)); }
    if (a === 'syncScoreTabs') { lock.waitLock(25000); return out_(syncScoreTabs_()); }
    if (a === 'listProgress') return out_(listProgress_());
    if (a === 'dayAdmin') return out_(dayAdmin_());
    if (a === 'daySet') { lock.waitLock(20000); return out_(daySet_(b)); }
    if (a === 'sendDashCodes') { lock.waitLock(25000); return out_(sendDashCodes_(b)); }
    if (a === 'reverifyRepos') { lock.waitLock(25000); return out_(reverifyRepos_(b)); }
    if (a === 'passwordOtp') return out_(passwordOtp_(b));
    if (a === 'overview') return out_(overview_());
    if (a === 'autoSeatsRun') { lock.waitLock(25000); return out_(autoSeats_()); }
    if (a === 'saveAutoSeats') { lock.waitLock(20000); const o = {}; if (b.autoMoveUnpaid !== undefined) o.autoMoveUnpaid = b.autoMoveUnpaid === true;
      if (b.autoOfferLeft !== undefined) o.autoOfferLeft = Math.max(0, Math.min(500, Math.floor(Number(b.autoOfferLeft) || 0)));
      if (b.autoOfferHours !== undefined) o.autoOfferHours = Math.max(1, Math.min(168, Math.floor(Number(b.autoOfferHours) || 48)));
      if (b.seatCap !== undefined) o.seatCap = Math.max(0, Math.min(SEAT_MAX, Math.floor(Number(b.seatCap) || 0)));
      ['payStop', 'movesDesk', 'movesCrew'].forEach((k) => { if (b[k] !== undefined) o[k] = b[k] === true; });
      setConfigKey_('settings', Object.assign({}, getConfig_().settings || {}, o)); bust_(); return out_({ ok: true }); }
    if (a === 'releaseSeats') { lock.waitLock(25000); return out_(releaseSeats_(b)); }
    if (a === 'promoteWaitlist') { lock.waitLock(25000); return out_(promoteWaitlist_(b)); }
    if (a === 'dropTeams') { lock.waitLock(25000); return out_(adminDrop_(b)); }
    if (a === 'undoDrop') { lock.waitLock(25000); return out_(undoDrop_(b)); }
    if (a === 'listDropped') return out_(listDropped_());
    if (a === 'decideBalance') { lock.waitLock(25000); return out_(decideBalance_(b)); }
    if (a === 'extendPayBy') { lock.waitLock(25000); return out_(extendPayBy_(b)); }
    if (a === 'sendTemplate') { lock.waitLock(25000); return out_(sendTemplate_(b)); }
    if (a === 'sendAny') { lock.waitLock(28000); return out_(sendAny_(b)); }
    if (a === 'scoreMailGet') return out_(scoreMailGet_());
    if (a === 'scoreMailSave') { lock.waitLock(20000); return out_(scoreMailSave_(b)); }
    if (a === 'scoreMailPreview') return out_(scoreMailPreview_(b));
    if (a === 'scoreMailSend') { lock.waitLock(28000); return out_(scoreMailSend_(b)); }
    if (a === 'adminCheckPay') { lock.waitLock(20000); return out_(adminCheckPay_(b)); }
    if (a === 'emailTest') return out_(emailTest_(b));
    if (a === 'dashTest') return out_(dashTest_(b));
    if (a === 'adminFile') return out_(adminFile_(b));
    if (a === 'preparePdfs') return out_(preparePdfs_());
    if (a === 'consentList') return out_(consentList_());
    if (a === 'consentAdminUpdate') { lock.waitLock(20000); return out_(consentUpdate_(b, 'Admin')); }
    if (a === 'consentPreview') { const r = regs_().find((x) => x['Team ID'] === String(b.teamId)) || regs_().find(consentEligible_) || regs_()[0]; if (!r) return out_({ ok: false, error: 'No team yet.' }); const m = members_(r)[0]; return out_({ ok: true, html: consentHtml_(r, m) }); }
    if (a === 'saveLogin') { lock.waitLock(20000); return out_(saveLogin_(b)); }
    if (a === 'listLogins') return out_(listLogins_(b.kind));
    if (a === 'deleteLogin') { lock.waitLock(20000); return out_(deleteLogin_(b)); }
    if (a === 'crewAdmin') return out_(crewAdmin_());
    if (a === 'crewSetAuth') { lock.waitLock(20000); return out_(crewSetAuth_(b)); }
    if (a === 'venueAdmin') return out_(venueAdmin_());
    if (a === 'venueSave') { lock.waitLock(20000); return out_(venueSave_(b)); }
    if (a === 'teamsExport') return out_(teamsExport_());
    if (a === 'crewConsentAdmin') return out_({ ok: true, rows: crewConsentRows_(), body: crewConsentBody_(), defaultBody: CREW_CONSENT_BODY });
    if (a === 'crewConsentAdminUpdate') { lock.waitLock(20000); return out_(crewConsentUpdate_(b, 'Admin')); }
    if (a === 'crewStaySave') { lock.waitLock(20000); return out_(crewStaySave_(b)); }
    if (a === 'greetGroups') return out_(greetGroups_());
    if (a === 'greetSend') { if (!b.preview) lock.waitLock(25000); return out_(greetSend_(b)); }
    if (a === 'crewFormMail') { if (!b.preview) lock.waitLock(25000); return out_(crewFormMail_(b)); }
    if (a === 'crewConfirm') { if (!b.preview) lock.waitLock(25000); return out_(crewConfirm_(b)); }
    if (a === 'crewConsentForms') return out_(crewFormsPdf_(crewList_().filter((p) => crewStay_()[p.roll] && (!Array.isArray(b.rolls) || b.rolls.map(String).indexOf(p.roll) >= 0) && (!b.dept || p.dept === b.dept)), b.dept || 'All'));
    if (a === 'crewConsentAdminFile') return out_(fileOut_((crewConsentAll_()[clean_(b.roll, 20).toUpperCase()] || {}).file, 8));
    if (a === 'crewConsentPreview') { const p = crewList_()[0] || { roll: '25331A0000', name: 'Sample Student', dept: 'CSE', level: 'Volunteers' }; return out_({ ok: true, html: crewConsentHtml_(p) }); }
    if (a === 'certAdmin') return out_(certAdmin_());
    if (a === 'certSigner') { lock.waitLock(20000); return out_(certSigner_(b)); }
    if (a === 'certPreview') return out_(certPreview_(b));
    if (a === 'certIssue') { lock.waitLock(28000); return out_(certIssue_(b)); }
    if (a === 'certSend') { lock.waitLock(28000); return out_(certSend_(b)); }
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
  try { const fc = cols_(SH.REG, REG_HEADERS)['Fee paid']; sheet_(SH.REG).getRange(at, fc).insertCheckboxes().setValue(false); } catch (e) { /* plain value is fine */ }
  bust_();

  const r = regs_().find((x) => x['Team ID'] === teamId);
  const sent = sendRegEmail_(r);
  return { ok: true, teamId, team, emailed: sent };
}

function sendRegEmail_(r) {
  const em = buildEmail_('registration', r);
  const ok = mail_(emailsOf_(r), em.subject, em.title, em.inner);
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

const REMOVE_TYPE = 'Remove member';
const MULTI_TYPE = 'Member changes';
const ADD_TYPE = 'Add members';
const DROP_TYPE = 'Drop out';          // the team is not attending the hackathon (leader asks with a reason; the admin approves)       // a shortlisted team with free places adds new members (admin approves; a paid team then pays the balance)   // several removals / replacements in one request
const CONTACT_TYPE = 'Contact details';  // raised by the help desk; applied only after the admin approves
const LEADER_TYPE = 'Team leader';       // raised by the help desk (if the admin allows it); applied only after the admin approves
/** Swaps two member slots (all member columns and every per-member record), e.g. to make member i the team leader. */
/** Removes member slot d.memberIndex (same steps as an approved "Remove member" request). */
function applyRemove_(r, d) {
  const all = members_(r);
  MF.forEach((f) => setCell_(SH.REG, REG_HEADERS, r._row, 'M' + d.memberIndex + ' ' + f, ''));
  setCell_(SH.REG, REG_HEADERS, r._row, 'All roll numbers', String(r['All roll numbers']).split(',').map((y) => y.trim()).filter((x) => x && x !== d.oldMember.roll).join(', '));
  setCell_(SH.REG, REG_HEADERS, r._row, 'Team size', all.length - 1);
  const mc = mchg_(r); delete mc['M' + d.memberIndex]; mc.removed = (mc.removed || []).concat([{ name: d.oldMember.name, roll: d.oldMember.roll, at: new Date().toISOString() }]);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Member changes (JSON)', JSON.stringify(mc));
  resetSlot_(r, Number(d.memberIndex));
}
/** Puts d.newMember into slot d.memberIndex (same steps as an approved "Member" request). */
function applyReplace_(r, d) {
  MKEYS.forEach((k, j) => setCell_(SH.REG, REG_HEADERS, r._row, 'M' + d.memberIndex + ' ' + MF[j], k === 'phone' ? "'" + d.newMember[k] : d.newMember[k]));
  setCell_(SH.REG, REG_HEADERS, r._row, 'All roll numbers', String(r['All roll numbers']).split(',').map((y) => y.trim()).map((x) => (x === d.oldMember.roll ? d.newMember.roll : x)).join(', '));
  const mc = mchg_(r); const prev = mc['M' + d.memberIndex];
  mc['M' + d.memberIndex] = { tag: 'new member', replaced: prev && prev.replaced ? prev.replaced : { name: d.oldMember.name, roll: d.oldMember.roll }, at: new Date().toISOString() };
  setCell_(SH.REG, REG_HEADERS, r._row, 'Member changes (JSON)', JSON.stringify(mc));
  resetSlot_(r, Number(d.memberIndex));
}
function swapSlots_(r, a, b) {
  const va = MF.map((f) => r['M' + a + ' ' + f]), vb = MF.map((f) => r['M' + b + ' ' + f]);
  MF.forEach((f, j) => { const x = f === 'Phone' ? (v) => (v ? "'" + String(v).replace(/^'/, '') : '') : (v) => v;
    setCell_(SH.REG, REG_HEADERS, r._row, 'M' + a + ' ' + f, x(vb[j])); setCell_(SH.REG, REG_HEADERS, r._row, 'M' + b + ' ' + f, x(va[j])); });
  [['Consent (JSON)', consentOf_(r)], ['ID check (JSON)', idChecks_(r)], ['Member changes (JSON)', mchg_(r)]].forEach(([col, o]) => {
    const A = o['M' + a], B = o['M' + b]; if (!A && !B) return;
    if (B) o['M' + a] = B; else delete o['M' + a]; if (A) o['M' + b] = A; else delete o['M' + b];
    setCell_(SH.REG, REG_HEADERS, r._row, col, JSON.stringify(o));
  });
}
/** Help desk: propose a new email / phone for a member, or a new team leader. Nothing changes until the admin approves (Change requests). */
/** Which teams the help desk may ask contact changes for: any mix of paid / shortlisted / waitlisted (none ticked = all teams). */
function deskScope_(s) { const o = s.deskEditScope && typeof s.deskEditScope === 'object' ? s.deskEditScope : {}; return { paid: truthy_(o.paid), shortlisted: truthy_(o.shortlisted), waitlisted: truthy_(o.waitlisted) }; }
function deskScopeOk_(r, s) { const o = deskScope_(s); if (!o.paid && !o.shortlisted && !o.waitlisted) return true;
  return (o.paid && isPaid_(r)) || (o.shortlisted && r['Status'] === 'Shortlisted') || (o.waitlisted && r['Status'] === 'Waitlisted'); }
function deskScopeText_(s) { const o = deskScope_(s); return [o.paid && 'paid', o.shortlisted && 'shortlisted', o.waitlisted && 'waitlisted'].filter(Boolean).join(' / ') || 'all'; }
function viewerChangeReq_(b) {
  let v; try { v = viewer_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  const s = settings_(); const r = regs_().find((x) => x['Team ID'] === String(b.teamId)); if (!r) return { ok: false, error: 'Team not found.' };
  const m = members_(r).find((x) => x.index === Number(b.index)); if (!m) return { ok: false, error: 'Member not found.' };
  const reason = clean_(b.reason, 300); if (!reason) return { ok: false, error: 'Write the reason (for example: student says the old email is wrong).' };
  let type, details;
  if (b.kind === 'leader') {
    if (!truthy_(s.deskEditLeader)) return { ok: false, error: 'The admin has not allowed the help desk to change team leaders.' };
    if (m.index === 1) return { ok: false, error: 'This member is already the team leader.' };
    type = LEADER_TYPE; details = { memberIndex: m.index, roll: m.roll, name: m.name, oldLeader: (members_(r)[0] || {}).name || '', byDesk: v.name };
  } else {
    if (!truthy_(s.deskEditContacts) && v.editContacts !== true) return { ok: false, error: 'The admin has not allowed the help desk to change contact details.' };
    if (!deskScopeOk_(r, s)) return { ok: false, error: 'The admin has allowed contact changes only for ' + deskScopeText_(s) + ' teams.' };
    const email = clean_(b.email, 120).toLowerCase(), phone = clean_(b.phone, 15).replace(/\D/g, '');
    if (!email && !phone) return { ok: false, error: 'Enter the new email or the new phone number.' };
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'That email does not look right.' };
    if (phone && !/^[6-9]\d{9}$/.test(phone)) return { ok: false, error: 'Enter a valid 10-digit mobile number.' };
    if (email && email !== String(m.email).toLowerCase() && regs_().some((x) => members_(x).some((y) => String(y.email).toLowerCase() === email))) return { ok: false, error: 'This email is already used by another student. Each student needs their own email.' };
    type = CONTACT_TYPE; details = { memberIndex: m.index, roll: m.roll, name: m.name, email, phone, oldEmail: m.email, oldPhone: m.phone.replace(/^'/, ''), byDesk: v.name };
    if (v.editContacts === true) {
      // The admin gave this login the right to edit email / phone directly: apply now and keep a record in Change requests.
      if (email) setCell_(SH.REG, REG_HEADERS, r._row, 'M' + m.index + ' Email', email);
      if (phone) setCell_(SH.REG, REG_HEADERS, r._row, 'M' + m.index + ' Phone', "'" + phone);
      details.direct = true;
      const id0 = 'REQ-' + r['Team ID'] + '-' + Utilities.getUuid().slice(0, 4).toUpperCase();
      addRow_(SH.REQ, [id0, r['Team ID'], r['Team name'], type, JSON.stringify(details), reason + ' (help desk: ' + v.name + ')', 'Approved', new Date(), new Date(), 'Edited directly by help desk (' + v.name + ')']);
      return { ok: true, requestId: id0, direct: true };
    }
  }
  if (table_(SH.REQ, REQ_HEADERS).some((q) => q['Team ID'] === r['Team ID'] && q['Status'] === 'Pending' && q['Type'] === type)) return { ok: false, error: 'A ' + type.toLowerCase() + ' change for this team is already waiting for the admin.' };
  const id = 'REQ-' + r['Team ID'] + '-' + Utilities.getUuid().slice(0, 4).toUpperCase();
  addRow_(SH.REQ, [id, r['Team ID'], r['Team name'], type, JSON.stringify(details), reason + ' (help desk: ' + v.name + ')', 'Pending', new Date(), '', '']);
  return { ok: true, requestId: id };
}

/** A team may raise more than one team name / member request while requests are open, but only one at a time. */
const changePending_ = (r) => table_(SH.REQ, REQ_HEADERS).some((q) => q['Team ID'] === r['Team ID'] && q['Status'] === 'Pending' && [PPT_TYPE, LATE_TYPE, CONTACT_TYPE, LEADER_TYPE].indexOf(q['Type']) < 0);
/** A new person in member slot idx: the old person's consent form and ID check no longer apply. */
function resetSlot_(r, idx) {
  const c = consentOf_(r); if (c['M' + idx]) { delete c['M' + idx]; setCell_(SH.REG, REG_HEADERS, r._row, 'Consent (JSON)', JSON.stringify(c)); }
  const k = idChecks_(r); if (k['M' + idx]) { delete k['M' + idx]; setCell_(SH.REG, REG_HEADERS, r._row, 'ID check (JSON)', JSON.stringify(k)); }
}
function requestChange_(b) {
  const s = settings_();
  if (truthy_(s.memberChangeStopped) || now_() > ms_(s.changeRequestsCloseAt, ms_('2027-01-05T23:59:59+05:30', 0))) return { ok: false, error: 'Change requests are closed.' };
  const r = findTeam_(b.teamId, b.email);
  if (!r) return { ok: false, error: 'No team found with this Team ID and email.' };
  if (String(r['M1 Email']).toLowerCase() !== clean_(b.email, 120).toLowerCase()) return { ok: false, error: 'Only the team leader can raise a change request (use the leader’s email).' };
  if (changePending_(r)) return { ok: false, error: 'Your team already has a change request waiting for approval. Please wait for the decision.' };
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
    const why = memberClash_(m, r['Team ID']); if (why) return { ok: false, error: why };
    const folder = DriveApp.getFolderById(fileId_(r['Team folder']));
    m.idCard = saveFile_(folder, b.idCard, r['Team ID'] + '_ID_change_' + m.roll, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], MAX_ID_MB).getUrl();
    details = { memberIndex: idx, oldMember: { name: cur.name, roll: cur.roll }, newMember: m };
  } else if (b.type === 'remove') {
    const idx = Number(b.memberIndex); const all = members_(r);
    const cur = all.find((m) => m.index === idx);
    if (!cur || idx === 1) return { ok: false, error: 'Choose a member to remove (the leader cannot be removed).' };
    if (all.length - 1 < MIN_MEMBERS) return { ok: false, error: 'A team needs at least ' + MIN_MEMBERS + ' members, so no one can be removed.' };
    details = { memberIndex: idx, oldMember: { name: cur.name, roll: cur.roll } };
  } else if (b.type === 'multi') {
    // Several member changes in one request (remove some, replace others). At least MIN_MEMBERS must remain.
    const all = members_(r); const list = Array.isArray(b.changes) ? b.changes : [];
    if (!list.length) return { ok: false, error: 'Choose at least one member to remove or replace.' };
    const seen = {}; const used = new Set(regs_().flatMap((x) => String(x['All roll numbers']).split(',').map((y) => y.trim())));
    const changes = []; let removes = 0;
    for (const c of list) {
      const idx = Number(c.memberIndex); const cur = all.find((m) => m.index === idx);
      if (!cur || idx === 1) return { ok: false, error: 'The team leader cannot be removed or replaced here.' };
      if (seen[idx]) return { ok: false, error: 'Each member can be changed only once in a request.' }; seen[idx] = 1;
      if (c.action === 'remove') { removes++; changes.push({ memberIndex: idx, action: 'remove', oldMember: { name: cur.name, roll: cur.roll } }); continue; }
      if (c.action !== 'replace') return { ok: false, error: 'Choose remove or replace for each member.' };
      const m = cleanMember_(c.member || {}); const er = memberError_(m, 'New member in place of ' + cur.name); if (er) return { ok: false, error: er };
      if (!c.idCard || !c.idCard.data) return { ok: false, error: 'Upload the college ID card of the new member in place of ' + cur.name + '.' };
      const why = memberClash_(m, r['Team ID']); if (why) return { ok: false, error: 'In place of ' + cur.name + ': ' + why };
      if (used.has('n:' + m.roll) || used.has('e:' + m.email)) return { ok: false, error: 'The same new person is entered twice.' }; used.add('n:' + m.roll); used.add('e:' + m.email);
      changes.push({ memberIndex: idx, action: 'replace', oldMember: { name: cur.name, roll: cur.roll }, newMember: m, _id: c.idCard });
    }
    if (all.length - removes < MIN_MEMBERS) return { ok: false, error: 'A team needs at least ' + MIN_MEMBERS + ' members. With these removals only ' + (all.length - removes) + ' would remain.' };
    const folder = DriveApp.getFolderById(fileId_(r['Team folder']));
    changes.forEach((c) => { if (c._id) { c.newMember.idCard = saveFile_(folder, c._id, r['Team ID'] + '_ID_change_' + c.newMember.roll, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], MAX_ID_MB).getUrl(); delete c._id; } });
    details = { changes };
  } else if (b.type === 'drop') {
    if (!truthy_(s.dropEnabled)) return { ok: false, error: 'Dropping out is not open right now. Please contact the help desk.' };
    if (r['Status'] === 'Dropped') return { ok: false, error: 'Your team is already marked as dropped.' };
    if (reason.length < 10) return { ok: false, error: 'Please write the reason for not attending in a few words.' };
    const ov = dropOtpCheck_(r, b.otp); if (ov) return { ok: false, error: ov };
    details = { from: r['Status'] || 'Submitted', paid: isPaid_(r), members: members_(r).length };
  } else if (b.type === 'add') {
    if (r['Status'] !== 'Shortlisted' || payOf_(r).offerPending) return { ok: false, error: 'Only a shortlisted team can add members.' };
    const free = MAX_MEMBERS - members_(r).length; const list = Array.isArray(b.adds) ? b.adds : [];
    if (free <= 0) return { ok: false, error: 'Your team already has ' + MAX_MEMBERS + ' members, so no one can be added.' };
    if (!list.length) return { ok: false, error: 'Enter the details of the member to add.' };
    if (list.length > free) return { ok: false, error: 'Your team has only ' + free + ' free place' + (free === 1 ? '' : 's') + '.' };
    const adds = []; const seen = {};
    for (let i = 0; i < list.length; i++) {
      const m = cleanMember_(list[i].member || {}); const er = memberError_(m, 'New member ' + (i + 1)); if (er) return { ok: false, error: er };
      if (!list[i].idCard || !list[i].idCard.data) return { ok: false, error: 'Upload the college ID card of ' + (m.name || 'new member ' + (i + 1)) + '.' };
      if (seen[m.roll] || seen[m.email]) return { ok: false, error: 'The same person is entered twice.' }; seen[m.roll] = seen[m.email] = 1;
      const why = memberClash_(m, r['Team ID']); if (why) return { ok: false, error: m.name + ': ' + why };
      adds.push({ member: m, _id: list[i].idCard, wasIn: removedFrom_(m) });
    }
    const folder = DriveApp.getFolderById(fileId_(r['Team folder']));
    adds.forEach((a) => { a.member.idCard = saveFile_(folder, a._id, r['Team ID'] + '_ID_add_' + a.member.roll, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], MAX_ID_MB).getUrl(); delete a._id; });
    const fee = Number(s.feePerParticipant || 600);
    details = { adds, fee, paid: isPaid_(r), balance: isPaid_(r) ? fee * adds.length : 0 };
  } else return { ok: false, error: 'Choose what to change.' };

  const id = 'REQ-' + r['Team ID'] + '-' + Utilities.getUuid().slice(0, 4).toUpperCase();
  addRow_(SH.REQ, [id, r['Team ID'], r['Team name'], b.type === 'name' ? 'Team name' : b.type === 'remove' ? REMOVE_TYPE : b.type === 'multi' ? MULTI_TYPE : b.type === 'add' ? ADD_TYPE : b.type === 'drop' ? DROP_TYPE : 'Member', JSON.stringify(details), reason, 'Pending', new Date(), '', '']);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Modification', 'Requested (' + id + ')');
  mail_(emailsOf_(r), 'SANKALP 2.0 — Change request received · ' + r['Team ID'], 'Change request received',
    '<p>Dear team,</p>' + teamHead_(r) + '<p>Your request <b>' + id + '</b> (' + (b.type === 'name' ? 'team name → <b>' + esc_(details.newName) + '</b>' : b.type === 'drop' ? '<b>drop out — not attending SANKALP 2.0</b>' : b.type === 'add' ? 'add ' + details.adds.map((a) => '<b>' + esc_(a.member.name) + '</b>').join(', ') + (details.balance ? ' — after approval, balance fee ' + inr_(details.balance) + ' is to be paid' : '') : b.type === 'multi' ? details.changes.map((c) => (c.action === 'remove' ? 'remove <b>' + esc_(c.oldMember.name) + '</b>' : 'replace <b>' + esc_(c.oldMember.name) + '</b> with <b>' + esc_(c.newMember.name) + '</b>')).join(', ') : b.type === 'remove' ? 'remove member <b>' + esc_(details.oldMember.name) + '</b>' : 'replace member ' + esc_(details.oldMember.name) + ' with <b>' + esc_(details.newMember.name) + '</b>') + ') is waiting for approval. Nothing changes until the organisers approve it.</p>');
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
  if (q['Type'] === PPT_TYPE) return decidePpt_(q, r, !!b.approve, note);
  if (q['Type'] === LATE_TYPE) return decideLate_(q, r, !!b.approve, note, b.hours);
  if (b.approve) {
    if (q['Type'] === 'Team name') {
      if (nameTaken_(d.newName, r['Team ID'])) return { ok: false, error: 'That team name is now taken by another team.' };
      setCell_(SH.REG, REG_HEADERS, r._row, 'Team name', d.newName);
      r['Team name'] = d.newName;
    } else if (q['Type'] === DROP_TYPE) {
      dropTeam_(r, q['Reason'] || 'Requested by the team', 'Team request ' + q['Request ID'] + ' (approved by admin)');
    } else if (q['Type'] === ADD_TYPE) {
      const adds = d.adds || [];
      if (MAX_MEMBERS - members_(r).length < adds.length) return { ok: false, error: 'The team does not have ' + adds.length + ' free place(s) now.' };
      for (const a of adds) { const why = memberClash_(a.member, r['Team ID']); if (why) return { ok: false, error: a.member.name + ': ' + why }; }
      if (seatHeld_(r)) { const st = seatState_(); if (adds.length > st.free) return { ok: false, error: 'No seat left: ' + st.booked + ' of ' + st.cap + ' seats are booked (' + st.free + ' free). The limit is ' + st.cap + ' students.' }; }
      adds.forEach((a) => applyAdd_(regs_().find((x) => x['Team ID'] === r['Team ID']), a.member));
      const t = regs_().find((x) => x['Team ID'] === r['Team ID']);
      if (balanceDue_(t) > 0) { const p = payOf_(t); p.balanceMail = 'pending'; setCell_(SH.REG, REG_HEADERS, t._row, 'Payment (JSON)', JSON.stringify(p)); }
    } else if (q['Type'] === MULTI_TYPE) {
      const all = members_(r); const ch = d.changes || [];
      for (const c of ch) { const cur = all.find((m) => m.index === Number(c.memberIndex)); if (!cur || cur.roll !== c.oldMember.roll) return { ok: false, error: c.oldMember.name + ' is no longer in that place in the team.' }; }
      if (all.length - ch.filter((c) => c.action === 'remove').length < MIN_MEMBERS) return { ok: false, error: 'The team would have fewer than ' + MIN_MEMBERS + ' members.' };
      const used = new Set(regs_().filter((x) => x['Team ID'] !== r['Team ID']).flatMap((x) => String(x['All roll numbers']).split(',').map((y) => y.trim())));
      for (const c of ch) if (c.action === 'replace') { const why = memberClash_(c.newMember, r['Team ID']); if (why) return { ok: false, error: c.newMember.name + ': ' + why }; }
      ch.forEach((c) => { const t = regs_().find((x) => x['Team ID'] === r['Team ID']); (c.action === 'remove' ? applyRemove_ : applyReplace_)(t, c); });
    } else if (q['Type'] === CONTACT_TYPE) {
      const m = members_(r).find((x) => x.index === Number(d.memberIndex));
      if (!m || m.roll !== d.roll) return { ok: false, error: 'That member is no longer in the team.' };
      if (d.email) setCell_(SH.REG, REG_HEADERS, r._row, 'M' + m.index + ' Email', d.email);
      if (d.phone) setCell_(SH.REG, REG_HEADERS, r._row, 'M' + m.index + ' Phone', "'" + d.phone);
    } else if (q['Type'] === LEADER_TYPE) {
      const all = members_(r); const m = all.find((x) => x.index === Number(d.memberIndex));
      if (!m || m.roll !== d.roll || m.index === 1) return { ok: false, error: 'That member is not in the team any more, or is already the leader.' };
      swapSlots_(r, 1, m.index);
    } else if (q['Type'] === REMOVE_TYPE) {
      const all = members_(r); const cur = all.find((m) => m.index === Number(d.memberIndex));
      if (!cur || cur.roll !== d.oldMember.roll) return { ok: false, error: 'That member is no longer in the team.' };
      if (all.length - 1 < MIN_MEMBERS) return { ok: false, error: 'The team would have fewer than ' + MIN_MEMBERS + ' members.' };
      MF.forEach((f) => setCell_(SH.REG, REG_HEADERS, r._row, 'M' + d.memberIndex + ' ' + f, ''));
      const rolls = String(r['All roll numbers']).split(',').map((y) => y.trim()).filter((x) => x && x !== d.oldMember.roll);
      setCell_(SH.REG, REG_HEADERS, r._row, 'All roll numbers', rolls.join(', '));
      setCell_(SH.REG, REG_HEADERS, r._row, 'Team size', all.length - 1);
      const mc = mchg_(r); delete mc['M' + d.memberIndex]; mc.removed = (mc.removed || []).concat([{ name: d.oldMember.name, roll: d.oldMember.roll, at: new Date().toISOString() }]);
      setCell_(SH.REG, REG_HEADERS, r._row, 'Member changes (JSON)', JSON.stringify(mc));
      resetSlot_(r, Number(d.memberIndex));
    } else {
      const used = new Set(regs_().filter((x) => x['Team ID'] !== r['Team ID']).flatMap((x) => String(x['All roll numbers']).split(',').map((y) => y.trim())));
      if (used.has(d.newMember.roll)) return { ok: false, error: 'The new roll number is now in another team.' };
      const why = memberClash_(d.newMember, r['Team ID']); if (why) return { ok: false, error: d.newMember.name + ': ' + why };
      MKEYS.forEach((k, j) => setCell_(SH.REG, REG_HEADERS, r._row, 'M' + d.memberIndex + ' ' + MF[j], k === 'phone' ? "'" + d.newMember[k] : d.newMember[k]));
      const rolls = String(r['All roll numbers']).split(',').map((y) => y.trim()).map((x) => (x === d.oldMember.roll ? d.newMember.roll : x));
      setCell_(SH.REG, REG_HEADERS, r._row, 'All roll numbers', rolls.join(', '));
      const mc = mchg_(r); const prev = mc['M' + d.memberIndex];
      mc['M' + d.memberIndex] = { tag: 'new member', replaced: prev && prev.replaced ? prev.replaced : { name: d.oldMember.name, roll: d.oldMember.roll }, at: new Date().toISOString() };
      setCell_(SH.REG, REG_HEADERS, r._row, 'Member changes (JSON)', JSON.stringify(mc));
      resetSlot_(r, Number(d.memberIndex));
    }
  }
  const sh = sheet_(SH.REQ);
  const row = table_(SH.REQ, REQ_HEADERS).find((x) => x['Request ID'] === b.requestId)._row;
  [['Status', b.approve ? 'Approved' : 'Rejected'], ['Decided at', new Date()], ['Admin note', note]].forEach(([h, v]) => { if (REQ_HEADERS.indexOf(h) >= 0) setCell_(SH.REQ, REQ_HEADERS, row, h, v); });
  setCell_(SH.REG, REG_HEADERS, r._row, 'Modification', (b.approve ? 'Approved' : 'Rejected') + ' (' + q['Type'] + ')');
  const fresh = regs_().find((x) => x['Team ID'] === r['Team ID']);
  const to = emailsOf_(fresh);
  mail_(to, 'SANKALP 2.0 — Change request ' + (b.approve ? 'approved' : 'rejected') + ' · ' + r['Team ID'], 'Change request ' + (b.approve ? 'approved' : 'rejected'),
    '<p>Dear team,</p>' + teamHead_(fresh) + '<p>' + (d.byDesk ? 'The change raised for your team at the help desk' : 'Your change request') + ' <b>' + q['Request ID'] + '</b> is <b>' + (b.approve ? 'approved — the change is applied' : 'rejected — no change was made') + '</b>.' + (note ? '<br>Note: ' + esc_(note) : '') + '</p>' +
    (b.approve ? memberTable_(fresh) : '') + (b.approve && q['Type'] !== 'Team name' && isPaid_(fresh) ? '<p>The new team list is used everywhere from now on: payments, help desk, consent forms, ID cards and certificates. A new member must fill in their own consent form on the website.</p>' : '') + '<p>If you need another change, the team leader can raise a new request while change requests are open.</p>');
  return { ok: true };
}

/* ======================================================== PPT RE-UPLOAD (one time)
 * After submitting Round 1, the team leader may ask ONCE to replace the PPT (website → Team status → Change PPT).
 * Admin approves or rejects the request ONCE (Change requests tab). If approved, the leader can upload a new PPT ONCE.
 * The new file REPLACES the old one: it gets the same file name, the sheet's "PPT link" points to it, and the old PPT is
 * deleted automatically (moved to Drive trash — the organisers can restore it for 30 days; the daily backup also keeps
 * a copy of files it saw earlier). Nothing else in the team's row changes.
 * Column "PPT change": Requested (REQ-…) → Approved / Rejected → Re-uploaded …
 * Settings: pptChangeEnabled (default on), pptChangeCloseAt (requests; default = registration close),
 *           pptUploadCloseAt (uploads after approval; default 20 Dec 2026, 9 AM — before screening).
 */
const PPT_TYPE = 'PPT re-upload';
const pptState_ = (r) => String(r['PPT change'] || '');
function pptWindow_(s) {
  // never earlier than registration close: if the admin extends registration, PPT changes stay open as long
  const regClose = ms_(s.registrationCloses, ms_('2026-12-19T23:59:59+05:30', 0));
  const reqClose = Math.max(ms_(s.pptChangeCloseAt, regClose), regClose);
  const upClose = Math.max(ms_(s.pptUploadCloseAt, ms_('2026-12-20T09:00:00+05:30', 0)), reqClose);
  return { enabled: !(s.pptChangeEnabled === false || String(s.pptChangeEnabled) === 'false'), reqClose, upClose };
}
function requestPpt_(b) {
  const s = settings_(); const w = pptWindow_(s);
  if (!w.enabled) return { ok: false, error: 'PPT change requests are not open.' };
  if (now_() > w.reqClose) return { ok: false, error: 'PPT change requests are closed.' };
  const r = findTeam_(b.teamId, b.email);
  if (!r) return { ok: false, error: 'No team found with this Team ID and email.' };
  if (String(r['M1 Email']).toLowerCase() !== clean_(b.email, 120).toLowerCase()) return { ok: false, error: 'Only the team leader can ask to change the PPT (use the leader’s email).' };
  if (pptState_(r) || table_(SH.REQ, REQ_HEADERS).some((q) => q['Team ID'] === r['Team ID'] && q['Type'] === PPT_TYPE)) return { ok: false, error: 'Your team has already used its one PPT change request (' + (pptState_(r) || 'requested') + ').' };
  const reason = clean_(b.reason, 300);
  if (!reason) return { ok: false, error: 'Please give a reason for changing the PPT.' };
  const id = 'REQ-' + r['Team ID'] + '-P' + Utilities.getUuid().slice(0, 3).toUpperCase();
  addRow_(SH.REQ, [id, r['Team ID'], r['Team name'], PPT_TYPE, JSON.stringify({ oldPpt: String(r['PPT link'] || '') }), reason, 'Pending', new Date(), '', '']);
  setCell_(SH.REG, REG_HEADERS, r._row, 'PPT change', 'Requested (' + id + ')');
  mail_(emailsOf_(r), 'SANKALP 2.0 — PPT change request received · ' + r['Team ID'], 'PPT change request received',
    '<p>Dear team,</p>' + teamHead_(r) + '<p>Your request <b>' + id + '</b> to replace the Round 1 PPT is waiting for approval. If it is approved, the team leader can upload the new PPT <b>once</b> on the website. Until then, the PPT you submitted stays as it is.</p>');
  return { ok: true, requestId: id };
}
function decidePpt_(q, r, approve, note) {
  const w = pptWindow_(settings_());
  const row = table_(SH.REQ, REQ_HEADERS).find((x) => x['Request ID'] === q['Request ID'])._row;
  [['Status', approve ? 'Approved' : 'Rejected'], ['Decided at', new Date()], ['Admin note', note]].forEach(([h, v]) => setCell_(SH.REQ, REQ_HEADERS, row, h, v));
  setCell_(SH.REG, REG_HEADERS, r._row, 'PPT change', approve ? 'Approved — waiting for the new PPT' : 'Rejected');
  const until = Utilities.formatDate(new Date(w.upClose), 'Asia/Kolkata', 'd MMMM yyyy, h:mm a');
  mail_(emailsOf_(r), 'SANKALP 2.0 — PPT change request ' + (approve ? 'approved' : 'rejected') + ' · ' + r['Team ID'], 'PPT change request ' + (approve ? 'approved' : 'rejected'),
    '<p>Dear team,</p>' + teamHead_(r) + (approve
      ? '<p>Your request <b>' + q['Request ID'] + '</b> is <b>approved</b>. The team leader can now upload the new PPT <b>once</b>: website → <b>Team status → Change PPT</b> → Team ID + leader email → upload (.pptx, .ppt or .pdf, up to ' + MAX_PPT_MB + ' MB). Use the official template. The new file replaces your current PPT, and the current PPT is deleted. Last time to upload: <b>' + until + '</b>.</p><p><a href="' + SITE_URL + '/#register">' + SITE_URL + '/#register</a></p>'
      : '<p>Your request <b>' + q['Request ID'] + '</b> is <b>rejected</b>. The PPT you submitted earlier stays as your Round 1 submission.</p>') +
    (note ? '<p>Note from the organisers: ' + esc_(note) + '</p>' : '') + '<p>No further PPT change requests are possible for this team.</p>');
  bust_();
  return { ok: true };
}
function uploadPpt_(b) {
  const s = settings_(); const w = pptWindow_(s);
  const r = findTeam_(b.teamId, b.email);
  if (!r) return { ok: false, error: 'No team found with this Team ID and email.' };
  if (String(r['M1 Email']).toLowerCase() !== clean_(b.email, 120).toLowerCase()) return { ok: false, error: 'Only the team leader can upload the new PPT.' };
  if (!/^Approved/.test(pptState_(r))) return { ok: false, error: /^Re-uploaded/.test(pptState_(r)) ? 'The new PPT is already uploaded. It can be changed only once.' : 'A PPT change for your team is not approved.' };
  if (now_() > w.upClose) return { ok: false, error: 'The time to upload the new PPT is over.' };
  let file;
  try {
    const folder = DriveApp.getFolderById(fileId_(r['Team folder']));
    file = saveFile_(folder, b.file, r['Team ID'] + '_' + fileSafe_(r['Team name']), ['ppt', 'pptx', 'pdf'], MAX_PPT_MB); // same name as the original
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (err) { return { ok: false, error: err.message }; }
  const oldId = fileId_(r['PPT link']);
  setCell_(SH.REG, REG_HEADERS, r._row, 'PPT link', file.getUrl());
  const at = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'd MMM yyyy, h:mm a');
  // the old PPT is deleted only after the new one is saved and linked (Drive trash: restorable for 30 days)
  let removed = 'old PPT deleted';
  if (oldId && oldId !== file.getId()) { try { DriveApp.getFileById(oldId).setTrashed(true); } catch (e) { removed = 'old PPT not found'; } }
  setCell_(SH.REG, REG_HEADERS, r._row, 'PPT change', 'Re-uploaded on ' + at + ' (' + removed + ')');
  mail_(emailsOf_(r), 'SANKALP 2.0 — New PPT received · ' + r['Team ID'], 'New PPT received',
    '<p>Dear team,</p>' + teamHead_(r) + '<p>Your <b>new Round 1 PPT</b> was uploaded on ' + at + '. It replaces the earlier PPT, which has been deleted. Only the new file is used for screening. No further PPT changes are possible.</p>');
  bust_();
  return { ok: true, at };
}

/* ======================================================== FEE PAYMENT (website · QR code · manual verification)
 * Shown on the website ONLY when the admin turns it on (Settings → Fee payment), until the last date the admin sets
 * (the admin can extend it any time). Nothing opens by itself when a deadline passes.
 *  1. Team leader enters the Team ID → team name, leader, members and amount appear.
 *  2. Pays with the QR code (shown only if the admin chose to show it).
 *  3. Enters the transaction ID (UTR), the leader email and the payment screenshot (required) → "Pending verification".
 *  4. Admin checks the bank statement → Admin → Payments → Verify (team is marked paid; no email yet).
 *  5. Admin sends the confirmation email (receipt + WhatsApp group link) — one team or all verified teams at once.
 */
/** ₹ with Indian digit grouping: 1800 → ₹1,800 · 120000 → ₹1,20,000 */
const inr_ = (n) => { const x = String(Math.round(Number(n) || 0)); const last = x.slice(-3); const rest = x.slice(0, -3); return '₹' + (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last : last); };
const isPaid_ = (r) => r['Fee paid'] === true || String(r['Fee paid']).toUpperCase() === 'TRUE';
const payOf_ = (r) => { try { return JSON.parse(r['Payment (JSON)'] || '{}') || {}; } catch (e) { return {}; } };
const receiptNo_ = (r) => 'SK2-RCPT-' + String(r['Team ID'] || '').replace(/\D/g, '');
function fmtDateTime_(iso, fb) { const t = Date.parse(iso); return isNaN(t) ? fb : Utilities.formatDate(new Date(t), 'Asia/Kolkata', 'd MMMM yyyy, h:mm a'); }
function feeOf_(r, s) { const fee = Number((s || settings_()).feePerParticipant || 600); const n = members_(r).length; return { fee, n, amount: fee * n }; }
function receiptHtml_(r) {
  const p = payOf_(r); const f = feeOf_(r);
  const row = (k, v) => '<tr><td style="padding:6px 10px;color:#64748b">' + k + '</td><td style="padding:6px 10px"><b>' + v + '</b></td></tr>';
  return '<table cellpadding="0" style="border-collapse:collapse;font-size:14px;border:1px solid #dde3ee;border-radius:8px">' +
    row('Receipt no.', receiptNo_(r)) + row('Team', esc_(r['Team name']) + ' (' + esc_(r['Team ID']) + ')') + row('Team leader', esc_((members_(r)[0] || {}).name || '')) +
    row('Members', f.n + ' × ' + inr_(f.fee)) + row('Amount paid', inr_(paidTotal_(r) || p.amount || f.amount)) + row('Transaction ID', esc_(p.utr || r['Transaction ID'] || '—')) +
    row('Paid on', esc_(fmtDateTime_(p.at, '—'))) + row('Confirmed on', esc_(fmtDateTime_(p.confirmedAt, '—'))) + '</table>';
}
/* ---------- seats: never more than 400 students. A seat is booked when the fee is paid or waiting for verification
 * (first pay, first seat). When every seat is booked, payment closes by itself for teams that have not paid; the admin
 * can also stop new payments by hand (setting payStop). Teams already booked (and balance fees of added members) are not affected. */
const SEAT_MAX = 400;
const seatCap_ = (s) => Math.max(0, Math.min(SEAT_MAX, Math.floor(Number((s || settings_()).seatCap) || SEAT_MAX)));
const seatHeld_ = (r) => r['Status'] !== 'Dropped' && r['Status'] !== 'Seat released' && (isPaid_(r) || payStateOf_(r) === 'pending');
function seatState_(s, all) {
  s = s || settings_(); all = all || regs_(); const cap = seatCap_(s);
  const booked = all.filter(seatHeld_).reduce((a, r) => a + members_(r).length, 0);
  // students of shortlisted teams that may still pay (not paid, not waiting, offer email sent)
  const waiting = all.filter((r) => r['Status'] === 'Shortlisted' && !seatHeld_(r) && !payOf_(r).offerPending).reduce((a, r) => a + members_(r).length, 0);
  return { cap, max: SEAT_MAX, booked, free: Math.max(0, cap - booked), full: booked >= cap, stopped: truthy_(s.payStop), waiting, fcfs: waiting > Math.max(0, cap - booked) };
}
/** Why THIS team (not paid, not waiting for verification) cannot book a seat now, or ''. */
function seatBlock_(r, s, st) {
  if (seatHeld_(r)) return '';
  st = st || seatState_(s); const n = members_(r).length;
  if (st.stopped) return 'New fee payments are stopped by the organisers right now. Please check again later or contact the help desk.';
  if (st.full) return 'All ' + st.cap + ' seats are booked, so payment is closed now. Seats go to the teams that pay first. If a seat becomes free before your last date to pay, payment opens here again.';
  if (n > st.free) return 'Only ' + st.free + ' seat' + (st.free === 1 ? ' is' : 's are') + ' left and your team has ' + n + ' members, so payment is closed for your team now. If more seats become free before your last date to pay, payment opens here again.';
  return '';
}
function payOpen_(s) {
  if (!truthy_(s.paymentEnabled)) return 'Fee payment is not open now.';
  if (now_() > ms_(s.paymentClosesAt, ms_('2026-12-25T23:59:59+05:30', 0))) return 'Fee payment is closed (last date passed).';
  return '';
}
const fmtIst_ = (v) => { const t = ms_(v, 0); return t ? Utilities.formatDate(new Date(t), 'Asia/Kolkata', 'd MMM yyyy, h:mm a') : '—'; };
function payEligible_(r, s) {
  if (!s.resultsPublished) return 'Results are not out yet. Only shortlisted teams pay the fee.';
  if (r['Status'] === 'Shortlisted') return '';
  // Waitlisted teams pay only after the admin offers them a seat (they then become Shortlisted with their own time to pay).
  if (r['Status'] === 'Waitlisted' && payOf_(r).movedBack) return 'Payment is closed for team ' + r['Team ID'] + '. The fee was not paid by the last date (' + fmtIst_(payOf_(r).payBy || s.paymentClosesAt) + '), so the team was moved to the waitlist on ' + fmtIst_(payOf_(r).movedBack) + ' and the seat went to the next team in the order of Round 1 marks. A waitlisted team cannot pay. If a seat is offered to your team again, the team leader will get an email.';
  if (r['Status'] === 'Shortlisted' && payOf_(r).offerPending) return 'Your team is on the waitlist. Payment opens only after the organisers confirm a seat for your team by email.';
  if (r['Status'] === 'Waitlisted') return 'Your team is on the waitlist. If a seat becomes free, the organisers offer it in the order of Round 1 marks and the team leader gets an email; payment opens for your team only then.';
  if (r['Status'] === 'Dropped') return 'Team ' + r['Team ID'] + ' has dropped out of SANKALP 2.0 (not attending), so payment is closed. If this is a mistake, contact the help desk.';
  if (r['Status'] === 'Seat released') return 'The seat of your team was released because the fee was not paid by the last date. If you paid before the last date, contact the help desk with the transaction ID.';
  return 'Only shortlisted teams pay the fee.';
}
/**
 * Can THIS team pay now? The website section must be on. Before the last date every eligible team can pay. After the
 * last date payment is closed automatically for teams that have not paid, unless the admin gave the team its own window
 * (late payment approved, or a seat offered from the waitlist): payment JSON "payBy".
 */
function payWindow_(r, s) {
  if (!truthy_(s.paymentEnabled)) return 'Fee payment is not open now.';
  if (payOf_(r).offerPending) return 'A seat is being offered to your team. The team leader gets an email with the time to pay; payment opens then.';
  const own = ms_(payOf_(r).payBy, 0);
  if (own && now_() <= own) return '';
  if (now_() > ms_(s.paymentClosesAt, ms_('2026-12-25T23:59:59+05:30', 0))) return own ? 'The time given to your team to pay is over. Contact the help desk.' : 'The last date to pay is over, so payment is closed for your team. If you have a valid reason, the team leader can ask the organisers for a late payment below.';
  return '';
}
const payStateOf_ = (r) => (isPaid_(r) ? 'paid' : /^Pending/.test(String(r['Payment status'])) ? 'pending' : /^Rejected/.test(String(r['Payment status'])) ? 'rejected' : 'unpaid');
/** Public: Team ID → name, leader, members, amount and payment state. No phone numbers or emails are returned. */
function payLookup_(teamId) {
  const s = settings_(); if (!truthy_(s.paymentEnabled)) return { ok: false, error: 'Fee payment is not open now.' };
  const id = clean_(teamId, 20).toUpperCase().replace(/\s+/g, '');
  const r = regs_().find((x) => String(x['Team ID']).toUpperCase() === id);
  if (!r) return { ok: false, error: 'No team found with this Team ID.' };
  if (r['Status'] === 'Waitlisted' && payOf_(r).movedBack) { // fee not paid in time: payment only if the admin approves a request with a valid reason
    const p0 = payOf_(r); const f0 = feeOf_(r, s);
    return { ok: true, teamId: r['Team ID'], team: r['Team name'], leader: (members_(r)[0] || {}).name || '', members: f0.n, fee: f0.fee, amount: f0.amount, state: 'unpaid', movedBack: true,
      closed: payEligible_(r, s) + ' Payment is not allowed now. If there is a valid reason, the team leader can ask the organisers below; payment opens only if they approve it, and only while seats are free.',
      payBy: '', lateRequest: p0.lateRequest ? p0.lateRequest.state : '', upi: null };
  }
  const el = payEligible_(r, s); if (el) return { ok: false, error: el };
  const f = feeOf_(r, s); const st = payStateOf_(r); const w = st === 'paid' || st === 'pending' ? '' : payWindow_(r, s); const p = payOf_(r);
  const bal = balanceDue_(r);
  if (bal > 0) { // paid team with members added later: only the balance is paid now (the last date does not apply)
    const names = addedNames_(r);
    return { ok: true, teamId: r['Team ID'], team: r['Team name'], leader: (members_(r)[0] || {}).name || '', members: Math.max(1, Math.round(bal / f.fee)), fee: f.fee, amount: bal,
      state: balancePending_(r) ? 'balancePending' : 'balance', addedNames: names, paidMembers: f.n - names.length, totalMembers: f.n,
      note: ((p.extra || []).filter((x) => x.state === 'rejected').pop() || {}).note || '', closed: '', payBy: '', lateRequest: '', upi: upiOf_(r, s) };
  }
  const seat = st === 'paid' || st === 'pending' || w ? null : seatState_(s);
  const w2 = w || (seat ? seatBlock_(r, s, seat) : '');
  return { ok: true, teamId: r['Team ID'], team: r['Team name'], leader: (members_(r)[0] || {}).name || '', members: f.n, fee: f.fee, amount: f.amount, state: st,
    note: st === 'rejected' ? String(r['Payment status']).replace(/^Rejected:?\s*/, '') : '', closed: w2, seatClosed: !w && !!w2, seatsLeft: seat && seat.fcfs && !w2 ? seat.free : null, payBy: p.payBy || s.paymentClosesAt || '',
    lateRequest: p.lateRequest ? p.lateRequest.state : '', upi: upiOf_(r, s), needShot: st === 'pending' && !p.shot && shotRequired_(p) };
}
/** Public: the leader submits the transaction ID after paying. */
function paySubmit_(b) {
  const s = settings_();
  const id = clean_(b.teamId, 20).toUpperCase().replace(/\s+/g, '');
  const r = regs_().find((x) => String(x['Team ID']).toUpperCase() === id);
  if (!r) return { ok: false, error: 'No team found with this Team ID.' };
  const el = payEligible_(r, s); if (el) return { ok: false, error: el };
  if (!isPaid_(r)) { const w = payWindow_(r, s); if (w) return { ok: false, error: w }; }
  if ((leaderEmail_(r)[0] || '') !== clean_(b.email, 120).toLowerCase()) return { ok: false, error: 'Enter the team leader’s email (the one given at registration). The confirmation email is sent there.' };
  if (isPaid_(r) && balanceDue_(r) > 0) return payBalance_(r, b);
  if (isPaid_(r)) return { ok: true, state: 'paid', receiptNo: receiptNo_(r) };
  if (payStateOf_(r) === 'pending') return { ok: false, error: 'Your payment details are already waiting for verification. After verification the team leader gets the confirmation email.' };
  const sb = seatBlock_(r, s); if (sb) return { ok: false, error: sb, seatsFull: true }; // checked under the script lock: first pay, first seat
  const utr = clean_(b.utr, 30).toUpperCase().replace(/[\s-]+/g, '');
  if (!/^[A-Z0-9]{10,22}$/.test(utr)) return { ok: false, error: b.method === 'bank' ? 'Enter the UTR / reference number of the bank transfer exactly as your bank shows it.' : 'Enter the transaction ID / UTR exactly as shown in your payment app (usually 12 digits).' };
  if (regs_().some((x) => x['Team ID'] !== r['Team ID'] && String(x['Transaction ID']).toUpperCase() === utr)) return { ok: false, error: 'This transaction ID is already used by another team. Please check it.' };
  if (!b.shot || !b.shot.data || String(b.shot.data).length < 2000) return { ok: false, error: 'Upload the payment screenshot (image or PDF) — it is required.' };
  const f = feeOf_(r, s);
  const prev = payOf_(r);
  const method = b.method === 'bank' ? 'bank' : 'upi';
  const pay = { utr, method, amount: f.amount, members: f.n, fee: f.fee, payer: clean_(b.payer, 80), at: new Date().toISOString(), history: (prev.history || []).concat(prev.utr ? [{ utr: prev.utr, at: prev.at, note: prev.note || '' }] : []) };
  ['payBy', 'lateRequest', 'offeredAt', 'movedBack'].forEach((k) => { if (prev[k]) pay[k] = prev[k]; }); // keep the team's own payment window
  try { pay.shot = saveFile_(DriveApp.getFolderById(fileId_(r['Team folder'])), b.shot, r['Team ID'] + '_PAYMENT_' + utr, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], 3).getUrl(); }
  catch (err) { return { ok: false, error: 'Screenshot: ' + err.message }; }
  setCell_(SH.REG, REG_HEADERS, r._row, 'Transaction ID', "'" + utr);
  r['Transaction ID'] = utr;
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(pay)); r['Payment (JSON)'] = JSON.stringify(pay);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment status', 'Pending verification'); r['Payment status'] = 'Pending verification';
  const em = buildEmail_('paymentPending', r); mail_(leaderEmail_(r), em.subject, em.title, em.inner);
  bust_();
  return { ok: true, state: 'pending' };
}
/** The screenshot rule starts the first time this version runs: payments submitted before that (already done or already verified) are left as they are. */
let SHOT_FROM_MEMO_ = 0;
function shotRuleFrom_() { if (SHOT_FROM_MEMO_) return SHOT_FROM_MEMO_; let v = Number(P().getProperty('SHOT_RULE_FROM') || 0); if (!v) { v = now_(); P().setProperty('SHOT_RULE_FROM', String(v)); } SHOT_FROM_MEMO_ = v; return v; }
const shotRequired_ = (p) => !!p.at && ms_(p.at, 0) >= shotRuleFrom_();
/** Team leader adds the missing screenshot to a payment that is waiting for verification. */
function payShot_(b) {
  const r = findTeam_(b.teamId, b.email);
  if (!r || (leaderEmail_(r)[0] || '') !== clean_(b.email, 120).toLowerCase()) return { ok: false, error: 'Only the team leader can do this. Enter the leader’s email.' };
  const p = payOf_(r);
  if (payStateOf_(r) !== 'pending') return { ok: false, error: 'There is no payment waiting for verification for this team.' };
  if (p.shot) return { ok: false, error: 'A screenshot is already uploaded for this payment.' };
  if (!b.shot || !b.shot.data || String(b.shot.data).length < 2000) return { ok: false, error: 'Upload the payment screenshot (image or PDF).' };
  try { p.shot = saveFile_(DriveApp.getFolderById(fileId_(r['Team folder'])), b.shot, r['Team ID'] + '_PAYMENT_' + (p.utr || 'SHOT'), ['jpg', 'jpeg', 'png', 'webp', 'pdf'], 3).getUrl(); }
  catch (err) { return { ok: false, error: 'Screenshot: ' + err.message }; }
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); bust_();
  return { ok: true };
}
/** A paid team pays the balance fee for members added later. The admin checks it (Payments → Balance). */
function payBalance_(r, b) {
  if (balancePending_(r)) return { ok: false, error: 'Your balance payment is already waiting for verification.' };
  const utr = clean_(b.utr, 30).toUpperCase().replace(/[\s-]+/g, '');
  if (!/^[A-Z0-9]{10,22}$/.test(utr)) return { ok: false, error: 'Enter the transaction ID / UTR exactly as shown in your payment app.' };
  const used = regs_().some((x) => String(x['Transaction ID']).toUpperCase() === utr || (payOf_(x).extra || []).some((y) => y.utr === utr && y.state !== 'rejected'));
  if (used) return { ok: false, error: 'This transaction ID is already used. Please check it.' };
  if (!b.shot || !b.shot.data || String(b.shot.data).length < 2000) return { ok: false, error: 'Upload the payment screenshot (image or PDF) — it is required.' };
  const p = payOf_(r); const bal = balanceDue_(r); let shot = '';
  try { shot = saveFile_(DriveApp.getFolderById(fileId_(r['Team folder'])), b.shot, r['Team ID'] + '_BALANCE_' + utr, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], 3).getUrl(); }
  catch (err) { return { ok: false, error: 'Screenshot: ' + err.message }; }
  p.extra = (p.extra || []).concat([{ utr, amount: bal, method: b.method === 'bank' ? 'bank' : 'upi', payer: clean_(b.payer, 80), at: new Date().toISOString(), shot, state: 'pending', for: addedNames_(r) }]);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); bust_();
  return { ok: true, state: 'balancePending' };
}
/** Admin: verify or reject the latest balance payment of a team. */
function decideBalance_(b) {
  const r = regs_().find((x) => x['Team ID'] === clean_(b.teamId, 20)); if (!r) return { ok: false, error: 'Team not found.' };
  const p = payOf_(r); const x = (p.extra || []).filter((y) => y.state === 'pending').pop(); if (!x) return { ok: false, error: 'No balance payment is waiting for this team.' };
  if (b.approve) {
    if (!x.shot) return { ok: false, error: 'No screenshot for this balance payment. It cannot be verified without one.' };
    const rec = b.received === '' || b.received == null ? x.amount : Number(b.received);
    if (!isFinite(rec)) return { ok: false, error: 'Enter the amount received.' };
    if (Math.round(rec) !== Number(x.amount) && !clean_(b.note, 300)) return { ok: false, error: 'The amount received does not match the balance ₹' + x.amount + '. Write the reason to accept it.' };
    x.state = 'paid'; x.received = Math.round(rec); x.confirmedAt = new Date().toISOString(); x.by = b.by || 'Admin'; if (clean_(b.note, 300)) x.note = clean_(b.note, 300);
    delete p.balanceMail;
  } else { x.state = 'rejected'; x.note = clean_(b.note, 300) || 'The transaction could not be found.'; x.rejectedAt = new Date().toISOString(); }
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); bust_();
  return { ok: true };
}
/** Marks the fee paid (no email). A paying waitlisted team becomes Shortlisted. The admin sends the confirmation email next. */
function confirmPay_(r, pay, how, by) {
  pay.confirmedAt = new Date().toISOString(); pay.how = how; pay.by = by || 'Admin'; pay.receipt = receiptNo_(r); delete pay.note; delete pay.rejectedBy; delete pay.rejectMail;
  // a payment verified by the finance team waits for the admin's cross-check before the WhatsApp link is emailed
  pay.adminChecked = !/\(finance\)/.test(pay.by); if (pay.adminChecked) pay.checkedAt = pay.confirmedAt;
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(pay)); r['Payment (JSON)'] = JSON.stringify(pay);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Fee paid', true); r['Fee paid'] = true;
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment status', how === 'manual tick' ? 'Paid (marked by admin)' : 'Paid (verified)');
  if (r['Status'] === 'Waitlisted') { setCell_(SH.REG, REG_HEADERS, r._row, 'Status', 'Shortlisted'); r['Status'] = 'Shortlisted'; }
  bust_();
}
/** Admin: email the payment confirmation (receipt + WhatsApp link). teamIds = these teams (sent again if already sent);
 *  no teamIds = every paid team that has not received it yet. */
function sendPayConfirm_(b) {
  const ids = Array.isArray(b.teamIds) && b.teamIds.length ? b.teamIds.map(String) : null;
  let sent = 0, failed = 0, skipped = 0;
  let notChecked = 0;
  regs_().filter((r) => isPaid_(r) && (ids ? ids.indexOf(String(r['Team ID'])) >= 0 : true)).forEach((r) => {
    const done = String(r['Emailed']).indexOf('Receipt ✓') >= 0;
    if (done && !ids) { skipped++; return; }
    if (!payOf_(r).adminChecked) { notChecked++; return; } // the admin has not cross-checked this payment yet
    const em = buildEmail_('paymentReceipt', r);
    if (mail_(leaderEmail_(r), em.subject, em.title, em.inner, em.inline)) { if (!done) addEmailed_(r, 'Receipt ✓'); sent++; } else failed++;
  });
  return { ok: true, sent, skipped, failed, notChecked, quotaLeft: MailApp.getRemainingDailyQuota() };
}
/** Admin: every team that may pay, with the payment details. */
function listPayments_() {
  try { autoMoveDue_(); ensureSeatsTrigger_(); } catch (e) { Logger.log('auto move: ' + e); }
  const s = settings_();
  const all = regs_();
  const rows = all.filter((r) => r['Status'] === 'Shortlisted' || r['Status'] === 'Waitlisted' || r['Status'] === 'Dropped' || r['Transaction ID'] || r['Payment status'] || isPaid_(r)).map((r) => {
    const p = payOf_(r); const f = feeOf_(r, s);
    return { teamId: r['Team ID'], team: r['Team name'], status: r['Status'], leader: (members_(r)[0] || {}).name || '', email: leaderEmail_(r)[0] || '', phone: String((members_(r)[0] || {}).phone || '').replace(/^'/, ''),
      members: f.n, fee: f.fee, amount: f.amount, submittedAmount: Number(p.amount) || null, received: p.received == null ? null : Number(p.received), receivedNote: p.receivedNote || '', paid: isPaid_(r), state: payStateOf_(r), payStatus: String(r['Payment status'] || ''), utr: String(r['Transaction ID'] || p.utr || ''), method: p.method || '',
      payer: p.payer || '', at: p.at || '', confirmedAt: p.confirmedAt || '', by: p.by || '', rejectedBy: p.rejectedBy || '', shot: p.shot || '', receipt: String(r['Emailed']).indexOf('Receipt ✓') >= 0, history: p.history || [],
      shotRequired: shotRequired_(p), adminChecked: !!p.adminChecked, checkedAt: p.checkedAt || '', payBy: p.payBy || '', rejectMail: p.rejectMail || '', lateRequest: p.lateRequest || null,
      rank: Number(r['Round 1 rank']) || null, origRank: origRank_(r), score: r['Round 1 score'] === '' || r['Round 1 score'] == null ? null : Number(r['Round 1 score']), late: payLate_(r, s), extended: (p.extended || []).length, released: r['Status'] === 'Seat released', windowOpen: !isPaid_(r) && !payWindow_(r, s),
      depts: members_(r).map((m) => String(m.branch || '').trim().toUpperCase() || '—'), offerPending: !!p.offerPending, movedBack: p.movedBack || '', moveMail: p.moveMail || '', memberNote: memberNote_(r), feeNote: feeNote_(r),
      got: isPaid_(r) ? paidTotal_(r) : 0, balance: balanceDue_(r), balancePending: balancePending_(r), balanceMail: p.balanceMail || '', addedNames: addedNames_(r), extra: p.extra || [] };
  });
  let tie = null; try { tie = JSON.parse(P().getProperty('AUTO_SEATS_TIE') || 'null'); } catch (e) { tie = null; }
  return { ok: true, rows, seats: Object.assign(seatState_(s, all), { venue: venueCfg_().labs.reduce((a, l) => a + l.cap, 0) }), share: { desk: truthy_(s.movesDesk), crew: truthy_(s.movesCrew) }, moves: movesList_(true, all), auto: { move: s.autoMoveUnpaid !== false && String(s.autoMoveUnpaid) !== 'false', offersLeft: Number(s.autoOfferLeft) || 0, hours: Number(s.autoOfferHours) || 48, last: lastAuto_(), tie }, open: !payOpen_(s), closedWhy: payOpen_(s), closesAt: s.paymentClosesAt || '2026-12-25T23:59:59+05:30', enabled: truthy_(s.paymentEnabled),
    deadlinePassed: now_() > ms_(s.paymentClosesAt, ms_('2026-12-25T23:59:59+05:30', 0)) };
}
/** Admin: verify (mark paid, no email) or reject (team is emailed and can submit again). Rejecting a paid team un-marks the fee. */
function decidePayment_(b) {
  const r = regs_().find((x) => x['Team ID'] === clean_(b.teamId, 20));
  if (!r) return { ok: false, error: 'Team not found.' };
  const p = payOf_(r); const fin = /\(finance\)/.test(String(b.by || ''));
  if (!b.approve && isPaid_(r) && fin) return { ok: false, error: 'A confirmed payment cannot be undone by the finance team. Ask the admin.' };
  if (b.approve) {
    if (isPaid_(r)) return { ok: false, error: 'This team is already marked paid.' };
    if (!seatHeld_(r) && r['Status'] !== 'Dropped') { const st = seatState_(); if (members_(r).length > st.free) return { ok: false, error: 'No seat for ' + r['Team ID'] + ': ' + st.booked + ' of ' + st.cap + ' seats are booked (' + st.free + ' free, the team has ' + members_(r).length + ' members). The limit is ' + st.cap + ' students.' }; }
    // A payment the team submitted (it has a transaction ID) is verified only with its screenshot. The admin alone may still mark a fee received another way (no transaction ID, e.g. at the desk).
    if (!p.shot && shotRequired_(p)) return { ok: false, error: 'No payment screenshot for ' + r['Team ID'] + '. A payment can be verified only with its screenshot — the team leader can add it on the Pay fee page (Team ID → Upload screenshot).' };
    // Amount check: the amount received (from the bank statement) is compared with the amount worked out for the team
    // (members × fee per person). The finance team can mark paid only when they match and the transaction ID was found;
    // the admin may accept a different amount only with a written reason.
    const expected = feeOf_(r).amount; const rec = b.received === '' || b.received == null ? NaN : Number(b.received);
    const hasUtr = !!(p.utr || r['Transaction ID']);
    if (fin) {
      if (!isFinite(rec)) return { ok: false, error: 'Enter the amount received, as shown in the bank statement.' };
      if (hasUtr && b.utrChecked !== true) return { ok: false, error: 'Tick that the transaction ID was found in the bank statement.' };
      if (Math.round(rec) !== expected) return { ok: false, error: 'Amount received ₹' + rec + ' does not match the fee ₹' + expected + '. Reject it with the reason, or ask the admin.' };
    } else if (isFinite(rec) && Math.round(rec) !== expected && !clean_(b.note, 300)) return { ok: false, error: 'The amount received does not match the fee ₹' + expected + '. Write the reason to accept it.' };
    if (isFinite(rec)) { p.received = Math.round(rec); p.receivedCheckedBy = b.by || 'Admin'; p.receivedNote = Math.round(rec) !== expected ? clean_(b.note, 300) : ''; p.utrChecked = b.utrChecked === true; }
    if (!p.utr && !r['Transaction ID']) { p.utr = ''; p.amount = feeOf_(r).amount; p.at = new Date().toISOString(); }
    confirmPay_(r, p, p.utr || r['Transaction ID'] ? 'verified' : 'manual tick', b.by || 'Admin');
    return { ok: true };
  }
  const note = clean_(b.note, 300) || 'The transaction could not be found.';
  p.note = note; p.rejectedAt = new Date().toISOString(); p.rejectedBy = b.by || 'Admin'; delete p.by; delete p.confirmedAt;
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); r['Payment (JSON)'] = JSON.stringify(p);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment status', 'Rejected: ' + note);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Fee paid', false);
  // the email to the team is sent by the admin after a check (Admin → Payments → Send rejection emails)
  p.rejectMail = 'pending'; delete p.adminChecked; delete p.checkedAt;
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); r['Payment (JSON)'] = JSON.stringify(p);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Transaction ID', ''); // the team can submit a correct ID again
  bust_();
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

/**
 * Result emails to team leaders. opts.teamIds = only these teams; opts.withScore = add each team's Round 1 marks
 * (the admin decides; marks are never shown on the website). Teams already emailed for this status are skipped.
 * The team dashboard code is NOT sent here: the admin sends it later (Progress → Send dashboard codes).
 */
function notify_(status, opts) {
  opts = opts || {};
  if (['Shortlisted', 'Waitlisted', 'Not shortlisted'].indexOf(status) < 0) return { ok: false, error: 'Choose Shortlisted, Waitlisted or Not shortlisted.' };
  const ids = Array.isArray(opts.teamIds) && opts.teamIds.length ? opts.teamIds.map(String) : null;
  let sent = 0, skipped = 0, failed = 0;
  regs_().filter((r) => r['Status'] === status && (!ids || ids.indexOf(String(r['Team ID'])) >= 0)).forEach((r) => {
    const tag = status + ' ✓';
    if (String(r['Emailed']).indexOf(tag) >= 0) { skipped++; return; }
    const key = status === 'Shortlisted' ? 'shortlisted' : status === 'Waitlisted' ? 'waitlisted' : 'notShortlisted';
    const em = buildEmail_(key, r, { scoreLine: scoreLine_(r, key, metricOf_(opts)) });
    if (mail_(leaderEmail_(r), em.subject, em.title, em.inner, em.inline)) { addEmailed_(r, tag); sent++; }
    else failed++;
  });
  return { ok: true, sent, skipped, failed, quotaLeft: MailApp.getRemainingDailyQuota() };
}

/** Admin confirmed a shortlist built from Round 1 marks: set statuses (and keep each team's rank and marks in the
 *  sheet, for the waitlist order), then email the team leaders if asked. */
function applyShortlist_(b) {
  const valid = (x) => (Array.isArray(x) ? x.map(String) : []);
  const sl = valid(b.shortlisted), wl = valid(b.waitlisted), ns = valid(b.notShortlisted);
  const updates = [].concat(sl.map((id) => ({ teamId: id, status: 'Shortlisted' })), wl.map((id) => ({ teamId: id, status: 'Waitlisted' })), ns.map((id) => ({ teamId: id, status: 'Not shortlisted' })));
  if (!updates.length) return { ok: false, error: 'Nothing to apply.' };
  setStatus_(updates);
  if (Array.isArray(b.ranks) && b.ranks.length) {
    const map = {}; b.ranks.forEach((x) => { map[String(x.teamId)] = x; });
    regs_().forEach((r) => { const x = map[r['Team ID']]; if (!x) return;
      setCell_(SH.REG, REG_HEADERS, r._row, 'Round 1 rank', Number(x.rank) || '');
      setCell_(SH.REG, REG_HEADERS, r._row, 'Round 1 score', x.score == null ? '' : Number(x.score)); });
  }
  const mail = {}; const o = { metric: metricOf_(b) };
  if (b.email) {
    if (sl.length) mail.shortlisted = notify_('Shortlisted', Object.assign({ teamIds: sl }, o));
    if (wl.length) mail.waitlisted = notify_('Waitlisted', Object.assign({ teamIds: wl }, o));
    if (ns.length) mail.notShortlisted = notify_('Not shortlisted', Object.assign({ teamIds: ns }, o));
  }
  if (b.publish) publishResults_({ publish: true });
  const cnt = (ids) => regs_().filter((r) => ids.indexOf(String(r['Team ID'])) >= 0).reduce((a, r) => a + members_(r).length, 0);
  return { ok: true, updated: updates.length, mail, students: { shortlisted: cnt(sl), waitlisted: cnt(wl), notShortlisted: cnt(ns) } };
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
  try { syncScoreTabs_(); } catch (e) { Logger.log('Score tab sync: ' + e); }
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
  const type = b.type === 'mentor' ? 'mentor' : 'judge';
  const loc = {}; ['day1', 'day2', 'final'].forEach((r) => { if (rounds.indexOf(r) >= 0 && b.locations && b.locations[r]) loc[r] = clean_(b.locations[r], 60); });
  if (j) {
    setCell_(SH.JURY, JURY_HEADERS, j._row, 'Name', clean_(b.name, 80));
    setCell_(SH.JURY, JURY_HEADERS, j._row, 'Designation', clean_(b.designation, 120));
    setCell_(SH.JURY, JURY_HEADERS, j._row, 'Rounds', rounds.join(','));
    setCell_(SH.JURY, JURY_HEADERS, j._row, 'Active', b.active !== false);
    setCell_(SH.JURY, JURY_HEADERS, j._row, 'Type', type);
    setCell_(SH.JURY, JURY_HEADERS, j._row, 'Locations (JSON)', JSON.stringify(loc));
    if (pw) { if (pw.length < 6) return { ok: false, error: 'Password must have at least 6 characters.' }; const salt = Utilities.getUuid(); setCell_(SH.JURY, JURY_HEADERS, j._row, 'Salt', salt); setCell_(SH.JURY, JURY_HEADERS, j._row, 'Hash', hash_(salt, pw)); }
  } else {
    const salt = Utilities.getUuid();
    addRow_(SH.JURY, [u, clean_(b.name, 80), clean_(b.designation, 120), rounds.join(','), salt, hash_(salt, pw), true, new Date(), type, JSON.stringify(loc)]);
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
  return { username: u, name: j['Name'], rounds: String(j['Rounds']).split(','), type: jType_(j), locations: jLoc_(j) };
}

/** Admin decides which teams each judge evaluates, per round: config judgeAssign = { username: { round: [teamIds] } }. */
const assigned_ = (username, round) => { const a = getConfig_().judgeAssign || {}; return ((a[username] || {})[round] || []).map(String); };
/** Final-round marks need a verified GitHub repository (or an admin override). */
const finalOpen_ = (r) => { const g = ghOf_(r); return g.status === 'verified' || (getConfig_().finalOverride || []).indexOf(r['Team ID']) >= 0; };

function judgeData_(b) {
  const j = judge_(b.token);
  const round = roundOk_(b.round) ? b.round : 'round1';
  if (j.rounds.indexOf(round) < 0) return { ok: false, error: 'You do not have access to this round.' };
  const mineIds = assigned_(j.username, round);
  const teams = regs_().filter((r) => (round === 'round1' ? true : r['Status'] === 'Shortlisted') && mineIds.indexOf(r['Team ID']) >= 0);
  const fin = {}; table_(SH.PROG, PROG_HEADERS).forEach((x) => { if (x['Checkpoint'] === 'final') { try { fin[x['Team ID']] = JSON.parse(x['Data (JSON)']); } catch (e) { /* skip */ } } });
  const mine = {}; table_(SH.SCORES, SCORE_HEADERS).forEach((s) => { if (s['Round'] === round && s['Judge'] === j.username) mine[s['Team ID']] = { scores: JSON.parse(s['Scores (JSON)'] || '{}'), total: s['Total'], comment: s['Comment'] }; });
  const seen = viewedBy_(j.username, round);
  return {
    ok: true, judge: j, round, criteria: criteria_()[round], assignedCount: mineIds.length,
    // Round 2: the event-day problem the team chose (Round 1: the screening problem)
    teams: teams.map((r) => { const ev = round === 'round1' ? {} : dayOf_(r); return { teamId: r['Team ID'], team: r['Team name'], problemId: ev.id || r['Problem ID'], problemTitle: ev.id ? ev.title : r['Problem title'], size: r['Team size'],
      branches: members_(r).map((m) => m.branch), github: (fin[r['Team ID']] || {}).github || '', demo: (fin[r['Team ID']] || {}).demo || '', githubStatus: ghOf_(r).status || 'none', locked: round === 'final' && !finalOpen_(r), ppt: fileId_(r['PPT link']) ? 'inline' : '', viewed: !!seen[r['Team ID']], mine: mine[r['Team ID']] || null }; }),
  };
}

function judgeScore_(b) {
  bust_();
  const j = judge_(b.token);
  const round = roundOk_(b.round) ? b.round : 'round1';
  if (j.rounds.indexOf(round) < 0) return { ok: false, error: 'You do not have access to this round.' };
  const tr = regs_().find((r) => r['Team ID'] === b.teamId);
  if (!tr) return { ok: false, error: 'Team not found.' };
  if (assigned_(j.username, round).indexOf(tr['Team ID']) < 0) return { ok: false, error: 'This team is not assigned to you for this round.' };
  if (round === 'final' && !finalOpen_(tr)) return { ok: false, error: 'Final marks open after the team’s GitHub repository is verified.' };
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
  if (ex) writeRow_(SH.SCORES, ex._row, row); else addRow_(SH.SCORES, row);
  try { syncScoreTab_(SCORE_TABS[round]); } catch (e) { Logger.log('Score tab sync: ' + e); }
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
  const by = {}; const items = criteria_()[round].items;
  const parse = (j) => { try { return JSON.parse(j || '{}'); } catch (e) { return {}; } };
  scores.filter((s) => s['Round'] === round).forEach((s) => { (by[s['Team ID']] = by[s['Team ID']] || []).push({ judge: judges[s['Judge']] || s['Judge'] + ' (removed)', total: Number(s['Total']), comment: s['Comment'], scores: parse(s['Scores (JSON)']) }); });
  const rows = regs_().filter((r) => (round === 'round1' ? true : r['Status'] === 'Shortlisted')).map((r) => {
    const list = by[r['Team ID']] || [];
    const avg = list.length ? list.reduce((a, x) => a + x.total, 0) / list.length : null;
    const crit = {}; items.forEach(([l]) => { const v = list.map((x) => x.scores[l]).filter((n) => n !== undefined && n !== '' && !isNaN(Number(n))).map(Number); if (v.length) crit[l] = r2(v.reduce((a, n) => a + n, 0) / v.length); });
    return { teamId: r['Team ID'], team: r['Team name'], problemId: r['Problem ID'], status: r['Status'], size: members_(r).length, count: list.length, average: r2(avg), crit, judges: list };
  }).sort((a, b2) => (b2.average || -1) - (a.average || -1));
  return { ok: true, round, rows, max, items, judgeCount: Object.keys(judges).length };
}

/* ---------- Round 1 results: (1) statuses (applyShortlist), (2) website, (3) emails — three separate steps, each
 * confirmed by the admin. Help desk and crew see results only when the admin allows it (off by default). */
const RESULTS_SHOW_DEFAULT = { shortlist: true, waitlist: true, teamId: true, paid: false, rank: false, late: true, teamStatus: true, marks: false, criteria: false, confirmed: false, venueList: false };
function resultsShow_(s) { const o = Object.assign({}, RESULTS_SHOW_DEFAULT, (s || settings_()).resultsShow || {}); Object.keys(o).forEach((k) => { o[k] = o[k] === true || String(o[k]) === 'true'; }); return o; }
function publishResults_(b) {
  const cfg = getConfig_(); const st = cfg.settings || {};
  if (typeof b.publish === 'boolean') st.resultsPublished = b.publish;
  if (b.show && typeof b.show === 'object') { const o = {}; Object.keys(RESULTS_SHOW_DEFAULT).forEach((k) => { o[k] = b.show[k] === true; }); st.resultsShow = o; }
  if (typeof b.desk === 'boolean') st.deskResults = b.desk;
  if (typeof b.crew === 'boolean') st.crewTeams = b.crew;
  setConfigKey_('settings', st); bust_();
  return { ok: true, published: !!st.resultsPublished, show: resultsShow_(st), desk: truthy_(st.deskResults), crew: truthy_(st.crewTeams) };
}
function sendResults_(b) {
  const groups = { shortlisted: 'Shortlisted', waitlisted: 'Waitlisted', notShortlisted: 'Not shortlisted' }; const out = {};
  const ids = Array.isArray(b.teamIds) && b.teamIds.length ? b.teamIds.map(String) : null;
  (Array.isArray(b.groups) ? b.groups : []).forEach((g) => { if (groups[g]) out[g] = notify_(groups[g], { teamIds: ids, metric: metricOf_(b) }); });
  if (!Object.keys(out).length) return { ok: false, error: 'Choose at least one group.' };
  return { ok: true, mail: out };
}

/* ---------- Criteria-wise score tabs in the sheet: "Round 1 Scores" and "Round 2 Scores" (2A, 2B and 2C).
 * The "Scores" tab stays the master record (judges write there); these tabs are rebuilt from it after every save,
 * one row per team and judge, with one column per criterion. Do not edit them by hand: edits are replaced. */
const SCORE_TABS = { round1: 'Round 1 Scores', day1: 'Round 2 Scores', day2: 'Round 2 Scores', final: 'Round 2 Scores' };
const RD_TAG = { round1: 'Round 1', day1: '2A Concept Review', day2: '2B Build Review', final: '2C Grand Finale' };
function syncScoreTab_(tab) {
  const rounds = Object.keys(SCORE_TABS).filter((r) => SCORE_TABS[r] === tab); if (!rounds.length) return 0;
  const crit = criteria_(); const multi = rounds.length > 1; const cols = [];
  rounds.forEach((rd) => ((crit[rd] || {}).items || []).forEach((it) => cols.push({ rd: rd, label: it[0], h: (multi ? RD_TAG[rd].slice(0, 2) + ' · ' : '') + it[0] + ' (/' + it[1] + ')' })));
  const head = ['Team ID', 'Team name', 'Problem ID', 'Status', 'Round', 'Judge', 'Judge name'].concat(cols.map((c) => c.h)).concat(['Total', 'Out of', 'Comment', 'Updated']);
  const names = {}; table_(SH.JURY, JURY_HEADERS).forEach((j) => { names[j['Username']] = j['Name']; });
  const teams = {}; regs_().forEach((r) => { teams[r['Team ID']] = r; });
  const max = {}; rounds.forEach((rd) => { max[rd] = ((crit[rd] || {}).items || []).reduce((a, x) => a + Number(x[1]), 0); });
  const rows = table_(SH.SCORES, SCORE_HEADERS).filter((x) => rounds.indexOf(x['Round']) >= 0 && teams[x['Team ID']])
    .sort((a, b) => String(a['Team ID']).localeCompare(String(b['Team ID'])) || rounds.indexOf(a['Round']) - rounds.indexOf(b['Round']) || String(a['Judge']).localeCompare(String(b['Judge'])))
    .map((x) => {
      let sc = {}; try { sc = JSON.parse(x['Scores (JSON)'] || '{}'); } catch (e) { /* bad JSON */ }
      const t = teams[x['Team ID']];
      return [x['Team ID'], t['Team name'], t['Problem ID'], t['Status'] || 'Submitted', RD_TAG[x['Round']], x['Judge'], names[x['Judge']] || x['Judge']]
        .concat(cols.map((c) => (c.rd === x['Round'] && sc[c.label] !== undefined ? Number(sc[c.label]) : '')))
        .concat([Number(x['Total']) || 0, max[x['Round']], String(x['Comment'] || ''), x['Updated'] || '']);
    });
  const ss = ss_(); const sh = ss.getSheetByName(tab) || ss.insertSheet(tab);
  sh.clearContents();
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#1B3A6B').setFontColor('#ffffff').setWrap(true);
  if (rows.length) sh.getRange(2, 1, rows.length, head.length).setValues(rows);
  sh.setFrozenRows(1); sh.setFrozenColumns(2);
  return rows.length;
}
function syncScoreTabs_() { const o = {}; ['Round 1 Scores', 'Round 2 Scores'].forEach((t) => { o[t] = syncScoreTab_(t); }); return { ok: true, rows: o }; }

/* ---------- Shortlisted teams with their Round 2 venues, for the crew dashboard (names only, no phones or emails). */
function crewTeams_() {
  const asg = getConfig_().judgeAssign || {}; const loc = {}; const showLab = truthy_(settings_().venueCrew); const vcC = venueCfg_(); const labOf = vcC.assign;
  table_(SH.JURY, JURY_HEADERS).forEach((j) => { loc[j['Username']] = jLoc_(j); });
  const venue = {}; // teamId -> round -> [labs]
  Object.keys(asg).forEach((u) => EVENT_ROUNDS.forEach((rd) => ((asg[u] || {})[rd] || []).forEach((t) => {
    const l = (loc[u] || {})[rd]; if (!l) return;
    venue[t] = venue[t] || {}; venue[t][rd] = venue[t][rd] || []; if (venue[t][rd].indexOf(l) < 0) venue[t][rd].push(l);
  })));
  return regs_().filter((r) => r['Status'] === 'Shortlisted').map((r) => ({
    teamId: r['Team ID'], team: r['Team name'], problemId: dayOf_(r).id || r['Problem ID'], problemTitle: dayOf_(r).id ? dayOf_(r).title : r['Problem title'], size: members_(r).length, paid: isPaid_(r),
    members: members_(r).map((m) => ({ name: m.name, branch: m.branch, year: m.year, change: m.change || '' })),
    venues: { day1: ((venue[r['Team ID']] || {}).day1 || []).join(', '), day2: ((venue[r['Team ID']] || {}).day2 || []).join(', '), final: ((venue[r['Team ID']] || {}).final || []).join(', ') },
    lab: showLab ? (labOf[r['Team ID']] || '') : undefined, table: showLab ? (tableOf_(vcC, r['Team ID']) || 0) : undefined, tableTo: showLab ? tableToOf_(vcC, r['Team ID']) : undefined,
  })).sort((a, b) => String(a.teamId).localeCompare(String(b.teamId)));
}

/* ======================================================= TEAM DASHBOARD */

/* Dashboard access: only the team leader, with the leader's email and a 6-digit code emailed to them. Admin can resend. */
const ghOf_ = (r) => { try { return JSON.parse(r['GitHub check'] || '{}'); } catch (e) { return {}; } };
function newDashCode_(r) {
  const code = String(Math.floor(100000 + Math.random() * 900000)); const salt = Utilities.getUuid().slice(0, 8);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Dashboard code', salt + ':' + hash_(salt, code));
  return code;
}
function dashCodeHtml_(r, code) {
  return '<p><b>Team dashboard (team leader only)</b><br>Link: <a href="' + SITE_URL + '/team">' + SITE_URL + '/team</a><br>Team ID: <b>' + esc_(r['Team ID']) + '</b><br>Access code: <b style="font-size:18px;letter-spacing:3px">' + code + '</b><br>This code works until <b>' + fmtIst_(new Date(dashUntil_()).toISOString()) + '</b>. Once you log in, you stay logged in on that device until then.</p>' +
    '<p>On 8 January the <b>event-day problem statements</b> open only in this dashboard: choose one within the time given (any department’s problem). The choice is final and cannot be changed. Use the dashboard during the 24 hours to post progress at each checkpoint and to submit your public GitHub repository at the end. The same Team ID and code also open <b>Survivathon</b> (team leader only). Keep the code private; if you lose it, ask the organisers to resend it.</p>';
}
/** Admin: email a (new) dashboard code to the leader of each given shortlisted team, or to every shortlisted team without a code. */
function sendDashCodes_(b) {
  const ids = Array.isArray(b.teamIds) ? b.teamIds.map(String) : null;
  let sent = 0, failed = 0;
  regs_().filter((r) => r['Status'] === 'Shortlisted' && (ids ? ids.indexOf(r['Team ID']) >= 0 : !r['Dashboard code'])).forEach((r) => {
    const code = newDashCode_(r);
    const em = buildEmail_('dashboardCode', r, { dashboardAccess: dashCodeHtml_(r, code) });
    if (mail_(leaderEmail_(r), em.subject, em.title, em.inner)) sent++; else failed++;
  });
  return { ok: true, sent, failed, quotaLeft: MailApp.getRemainingDailyQuota() };
}
/**
 * Team leader credentials, shared by the team dashboard and Survivathon: Team ID (or the leader's email) + the 6-digit
 * dashboard code emailed to the leader. Also accepts the admin's test codes (Progress → Test the team dashboard).
 */
/* Team dashboard codes work from the moment they are sent until the time the admin sets (Settings → "Team dashboard codes
 * work until", default 9 Jan 2027, 2:30 PM IST). The leader stays logged in until then: the session is a signed token
 * (no 6-hour cache limit). Sending a new code to a team ends its earlier sessions. */
const DASH_UNTIL_DEFAULT = '2027-01-09T14:30:00+05:30';
function dashUntil_() { const t = Date.parse(settings_().dashCodeValidUntil || DASH_UNTIL_DEFAULT); return isNaN(t) ? Date.parse(DASH_UNTIL_DEFAULT) : t; }
function dashKey_() { const p = P(); let k = p.getProperty('TEAM_TOKEN_KEY'); if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('TEAM_TOKEN_KEY', k); } return k; }
const dashSig_ = (body) => { const k = dashKey_(); return hash_(k, body + '|' + k).replace(/[^A-Za-z0-9]/g, '').slice(0, 40); };
function teamToken_(teamId, test, ver, exp) { const body = [teamId, test ? 1 : 0, ver, exp].join('|'); return Utilities.base64EncodeWebSafe(body).replace(/=+$/, '') + '.' + dashSig_(body); }
/** Team ID of a valid signed session token, or '' (wrong, ended, or replaced by a newer code). */
function teamFromToken_(token) {
  const m = /^([\w-]+)\.([A-Za-z0-9]{20,})$/.exec(String(token || '')); if (!m) return null;
  let body; try { body = Utilities.newBlob(Utilities.base64DecodeWebSafe(m[1] + '==='.slice((m[1].length + 3) % 4))).getDataAsString(); } catch (e) { return ''; }
  if (dashSig_(body) !== m[2]) return '';
  const [teamId, test, ver, exp] = body.split('|');
  if (test === '1') { const ok = Object.keys(dashTests_()).some((k) => { const t = dashTests_()[k]; return t.teamId === teamId && t.salt === ver && t.exp >= now_(); }); return ok && Number(exp) >= now_() ? 'TEST:' + teamId : ''; }
  if (now_() > dashUntil_()) return '';
  const r = regs_().find((x) => x['Team ID'] === teamId);
  return r && String(r['Dashboard code'] || '').split(':')[0] === ver ? teamId : '';
}
function dashAuth_(who, code) {
  who = clean_(who, 120).toLowerCase().replace(/\s+/g, ''); code = String(code || '').replace(/\D/g, '');
  if (!who || code.length !== 6) return null;
  const byMail = /@/.test(who); const all = regs_();
  const tests = dashTests_();
  const tk = Object.keys(tests).filter((k) => tests[k].exp >= now_() && (byMail ? k === who : String(tests[k].teamId).toLowerCase() === who));
  for (let i = 0; i < tk.length; i++) {
    const t = tests[tk[i]];
    if (hash_(t.salt, code) === t.hash) { const r = all.find((x) => x['Team ID'] === t.teamId); if (r) return { r, test: true, ver: t.salt, exp: t.exp }; }
  }
  const r = all.find((x) => x['Status'] === 'Shortlisted' && (byMail ? (leaderEmail_(x)[0] || '') === who : String(x['Team ID']).toLowerCase() === who));
  const parts = String(r ? r['Dashboard code'] || '' : '').split(':');
  if (!r || !parts[0] || hash_(parts[0], code) !== parts[1]) return null;
  if (now_() > dashUntil_()) return { r, test: false, closed: true };
  return { r, test: false, ver: parts[0], exp: dashUntil_() };
}
function teamLogin_(b) {
  const c = CacheService.getScriptCache(); const fails = Number(c.get('tfails') || 0);
  if (fails >= 30) return { ok: false, error: 'Too many attempts. Try again in 10 minutes.' };
  const a = dashAuth_(b.teamId || b.email, b.code);
  if (a && a.closed) return { ok: false, error: 'Team dashboard access closed on ' + fmtIst_(new Date(dashUntil_()).toISOString()) + '.' };
  if (!a) { c.put('tfails', String(fails + 1), 600); Utilities.sleep(700); return { ok: false, error: 'Wrong Team ID or access code. Only the team leader of a shortlisted team can log in, with the code emailed to the leader. Lost the code? Ask the organisers to resend it.' }; }
  return { ok: true, token: teamToken_(a.r['Team ID'], a.test, a.ver, a.exp), test: a.test || undefined, until: new Date(a.exp).toISOString() };
}
function team_(token) {
  let id = teamFromToken_(token);
  if (id === null) id = token && CacheService.getScriptCache().get('ttok_' + token); // sessions made before this update
  if (!id) throw new Error('Session expired. Please log in again.');
  const test = /^TEST:/.test(id); id = id.replace(/^TEST:/, '');
  const r = regs_().find((x) => x['Team ID'] === id);
  if (!r || (!test && r['Status'] !== 'Shortlisted')) throw new Error('Access closed for this team.');
  if (test) r._test = true; // admin testing: the same view as the team leader
  return r;
}
function teamData_(b) {
  const r = team_(b.token);
  const mine = {}; table_(SH.PROG, PROG_HEADERS).forEach((x) => { if (x['Team ID'] === r['Team ID']) { try { mine[x['Checkpoint']] = { data: JSON.parse(x['Data (JSON)']), updated: x['Updated'], late: x['Late'] === true }; } catch (e) { /* skip */ } } });
  return { ok: true, now: new Date().toISOString(), test: !!r._test, team: { teamId: r['Team ID'], name: r['Team name'], problemId: r['Problem ID'], members: members_(r).map((m) => m.name) }, checkpoints: checkpoints_(), updates: mine, github: ghOf_(r), finalOpen: finalOpen_(r),
    day: dayView_(r), alerts: teamAlerts_(r) };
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
    const check = verifyRepo_(gh);
    if (check.status === 'not-found') return { ok: false, error: check.message };
    data = { github: gh, demo: clean_(d.demo, 300), ai: clean_(d.ai, 1500), notes: clean_(d.notes, 800) };
    setCell_(SH.REG, REG_HEADERS, r._row, 'GitHub check', JSON.stringify(check));
  } else {
    const pct = Math.max(0, Math.min(100, Number(d.percent) || 0));
    if (!clean_(d.done, 10)) return { ok: false, error: 'Write what you have done so far.' };
    data = { percent: pct, done: clean_(d.done, 1200), next: clean_(d.next, 800), blockers: clean_(d.blockers, 600), link: clean_(d.link, 300) };
  }
  const key = r['Team ID'] + '|' + cp.id;
  const row = [key, r['Team ID'], cp.id, JSON.stringify(data), new Date(), false];
  const ex = table_(SH.PROG, PROG_HEADERS).find((x) => x['Key'] === key);
  if (ex) writeRow_(SH.PROG, ex._row, row); else addRow_(SH.PROG, row);
  return { ok: true, github: cp.final ? ghOf_(regs_().find((x) => x['Team ID'] === r['Team ID'])) : undefined };
}
/**
 * Checks a GitHub link with the public GitHub API: the repository must exist, be public, and have commits pushed after
 * the hackathon started. Records the last push time so admin can see pushes after code freeze. If GitHub cannot be
 * reached (rate limit), the link is kept as "pending" and admin can re-check. Optional script property GITHUB_TOKEN raises the limit.
 */
function verifyRepo_(url) {
  const m = String(url).match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
  const at = new Date().toISOString();
  if (!m) return { status: 'not-found', message: 'Use the repository link in the form https://github.com/owner/repo', checkedAt: at };
  const headers = { 'User-Agent': 'SANKALP-2.0', Accept: 'application/vnd.github+json' };
  const tok = P().getProperty('GITHUB_TOKEN'); if (tok) headers.Authorization = 'Bearer ' + tok;
  let res;
  try { res = UrlFetchApp.fetch('https://api.github.com/repos/' + m[1] + '/' + m[2], { muteHttpExceptions: true, headers }); } catch (e) { return { status: 'pending', message: 'GitHub could not be reached; organisers will re-check.', url, checkedAt: at }; }
  const code = res.getResponseCode();
  if (code === 404) return { status: 'not-found', message: 'Repository not found. Make it public and check the link.', checkedAt: at };
  if (code !== 200) return { status: 'pending', message: 'GitHub is busy (' + code + '); organisers will re-check.', url, checkedAt: at };
  const j = JSON.parse(res.getContentText());
  if (j.private) return { status: 'not-found', message: 'The repository is private. Make it public.', checkedAt: at };
  const start = ms_(settings_().start || EVENT_START, 0); const freeze = ms_(settings_().end || EVENT_END, 0);
  const pushed = Date.parse(j.pushed_at || '');
  const st = { url: j.html_url, repo: j.full_name, pushedAt: j.pushed_at, createdAt: j.created_at, size: j.size, checkedAt: at };
  if (!j.size || isNaN(pushed) || pushed < start) return Object.assign(st, { status: 'empty', message: 'No code pushed during the hackathon yet. Push your code, then submit again.' });
  return Object.assign(st, { status: 'verified', afterFreeze: pushed > freeze, message: pushed > freeze ? 'Verified — note: last push was after code freeze.' : 'Verified.' });
}
/** Admin: re-check GitHub links (one team or all shortlisted teams that have a link). */
function reverifyRepos_(b) {
  const fin = {}; table_(SH.PROG, PROG_HEADERS).forEach((x) => { if (x['Checkpoint'] === 'final') { try { fin[x['Team ID']] = JSON.parse(x['Data (JSON)']).github; } catch (e) { /* skip */ } } });
  const out = {};
  regs_().filter((r) => fin[r['Team ID']] && (!b.teamId || r['Team ID'] === b.teamId)).forEach((r) => {
    const c = verifyRepo_(fin[r['Team ID']]); setCell_(SH.REG, REG_HEADERS, r._row, 'GitHub check', JSON.stringify(c)); out[r['Team ID']] = c;
  });
  return { ok: true, results: out };
}

function listProgress_() {
  const rows = table_(SH.PROG, PROG_HEADERS).map((x) => { let d = {}; try { d = JSON.parse(x['Data (JSON)']); } catch (e) { /* skip */ } return { teamId: x['Team ID'], checkpoint: x['Checkpoint'], data: d, updated: x['Updated'] }; });
  const over = getConfig_().finalOverride || [];
  const teams = regs_().filter((r) => r['Status'] === 'Shortlisted').map((r) => ({ teamId: r['Team ID'], team: r['Team name'], problemId: r['Problem ID'], leader: leaderEmail_(r)[0] || '', hasCode: !!r['Dashboard code'], github: ghOf_(r), override: over.indexOf(r['Team ID']) >= 0, event: dayOf_(r) }));
  return { ok: true, checkpoints: checkpoints_(), defaults: DEFAULT_CHECKPOINTS, saved: !!getConfig_().checkpoints, teams, rows };
}

/* ======================================================== EVENT-DAY PROBLEM STATEMENTS (team dashboard only)
 * The admin adds the problems (Admin → Event problems; config "dayProblems", never sent to the public website). At the
 * reveal time (setting dayRevealAt) every shortlisted team sees ALL problems of all departments in its team dashboard
 * and may pick any one, within the selection time set by the admin (setting daySelectMinutes, default 60). The choice
 * is final: once confirmed it is locked, the other problems disappear and the dashboard shows only the chosen problem,
 * its checkpoints and alerts. Only the admin can change or clear a team's problem. Stored in the new column
 * "Event problem (JSON)": { id, title, track, at, by }.
 */
const DAY_REVEAL_DEFAULT = '2027-01-08T14:00:00+05:30';
const dayOf_ = (r) => { try { return JSON.parse(r['Event problem (JSON)'] || '{}') || {}; } catch (e) { return {}; } };
const dayList_ = () => { const l = getConfig_().dayProblems; return Array.isArray(l) ? l.filter((p) => p && p.id) : []; };
function dayWindow_(s) {
  s = s || settings_(); const at = ms_(s.dayRevealAt || DAY_REVEAL_DEFAULT, Infinity);
  const mins = Math.max(5, Math.min(600, Number(s.daySelectMinutes) || 60));
  // optional: teams may READ the problems earlier (setting dayShowAt); choosing still opens only at dayRevealAt
  const show = Math.min(at, ms_(s.dayShowAt || '', at));
  return { revealAt: at, endsAt: at + mins * 60000, minutes: mins, showAt: show };
}
const iso_ = (t) => (isFinite(t) ? new Date(t).toISOString() : '');
const dayMine_ = (r) => (r._test ? (JSON.parse(CacheService.getScriptCache().get('daytest_' + r['Team ID']) || '{}') || {}) : dayOf_(r));
function dayView_(r) {
  const w = dayWindow_(); const t = now_(); const mine = dayMine_(r); const list = dayList_();
  const res = { revealAt: iso_(w.revealAt), endsAt: iso_(w.endsAt), showAt: iso_(w.showAt), minutes: w.minutes, revealed: t >= w.revealAt, open: t >= w.revealAt && t <= w.endsAt,
    preview: t >= w.showAt && t < w.revealAt, chosen: null, problems: null, count: list.length };
  if (mine.id) res.chosen = Object.assign({}, list.find((p) => p.id === mine.id) || { id: mine.id, title: mine.title, track: mine.track }, { at: mine.at, by: mine.by });
  else if (t >= w.showAt) res.problems = list; // all departments; any team may pick any one (from revealAt)
  return res;
}
/** Team leader picks one problem. Final: no change after this (only the admin can change it). */
function teamPickProblem_(b) {
  let r; try { r = team_(b.token); } catch (e) { return { ok: false, error: e.message }; }
  const w = dayWindow_(); const t = now_();
  if (t < w.revealAt) return { ok: false, error: 'Choosing opens on ' + fmtIst_(iso_(w.revealAt)) + '. You can read the problems till then.' };
  if (dayMine_(r).id) return { ok: false, error: 'Your team has already chosen a problem. It is locked and cannot be changed.' };
  if (t > w.endsAt) return { ok: false, error: 'The time to choose a problem is over. Please contact the organisers at the help desk.' };
  const p = dayList_().find((x) => x.id === String(b.problemId || ''));
  if (!p) return { ok: false, error: 'Problem not found. Refresh the page.' };
  if (b.confirm !== true) return { ok: false, error: 'Please confirm your choice.' };
  const rec = { id: p.id, title: p.title || '', track: p.track || '', at: new Date().toISOString(), by: 'team' };
  if (r._test) { CacheService.getScriptCache().put('daytest_' + r['Team ID'], JSON.stringify(rec), 6 * 3600); return { ok: true, chosen: rec, test: true }; }
  setCell_(SH.REG, REG_HEADERS, r._row, 'Event problem (JSON)', JSON.stringify(rec));
  return { ok: true, chosen: rec };
}
/** Admin: problems, the selection window and every shortlisted team's choice. */
function dayAdmin_() {
  const w = dayWindow_(); const list = dayList_(); const count = {};
  const prog = {}; // teamId -> { pct, at, done }
  table_(SH.PROG, PROG_HEADERS).forEach((x) => { const id = x['Team ID']; const p = prog[id] = prog[id] || { pct: 0, at: 0, done: 0 }; p.done++;
    let d = {}; try { d = JSON.parse(x['Data (JSON)']); } catch (e) { /* skip */ }
    const at = ms_(x['Updated'] instanceof Date ? x['Updated'].toISOString() : x['Updated'], 0); if (x['Checkpoint'] !== 'final' && at >= p.at && d.percent !== undefined) { p.pct = Number(d.percent) || 0; p.at = at; } });
  const teams = regs_().filter((r) => r['Status'] === 'Shortlisted').map((r) => { const d = dayOf_(r); if (d.id) count[d.id] = (count[d.id] || 0) + 1;
    return { teamId: r['Team ID'], team: r['Team name'], size: members_(r).length, paid: isPaid_(r), leader: (members_(r)[0] || {}).name || '', branches: Array.from(new Set(members_(r).map((m) => m.branch))).join(', '), chosen: d.id ? d : null,
      progress: (prog[r['Team ID']] || { pct: 0, done: 0 }).pct, updates: (prog[r['Team ID']] || { done: 0 }).done, github: ghOf_(r).status || '' }; });
  return { ok: true, now: now_(), revealAt: iso_(w.revealAt), endsAt: iso_(w.endsAt), minutes: w.minutes, problems: list.map((p) => ({ id: p.id, title: p.title, track: p.track, teams: count[p.id] || 0 })), teams };
}
/** Admin: set, change or clear a team's event-day problem. */
function daySet_(b) {
  const r = regs_().find((x) => x['Team ID'] === clean_(b.teamId, 20).toUpperCase()); if (!r) return { ok: false, error: 'Team not found.' };
  if (!b.problemId) { setCell_(SH.REG, REG_HEADERS, r._row, 'Event problem (JSON)', ''); return { ok: true }; }
  const p = dayList_().find((x) => x.id === String(b.problemId)); if (!p) return { ok: false, error: 'Problem not found.' };
  setCell_(SH.REG, REG_HEADERS, r._row, 'Event problem (JSON)', JSON.stringify({ id: p.id, title: p.title || '', track: p.track || '', at: new Date().toISOString(), by: 'Admin' }));
  return { ok: true };
}
/** Alerts from the admin to team dashboards (config "teamAlerts", private): all teams or the listed Team IDs. */
function teamAlerts_(r) {
  const list = getConfig_().teamAlerts; if (!Array.isArray(list)) return [];
  const t = now_(); const id = r['Team ID'];
  return list.filter((a) => a && a.text && ms_(a.at, 0) <= t && (!Array.isArray(a.teams) || !a.teams.length || a.teams.indexOf(id) >= 0))
    .sort((a, b) => ms_(b.at, 0) - ms_(a.at, 0)).slice(0, 20).map((a) => ({ id: a.id, at: a.at, text: a.text, level: a.level === 'urgent' ? 'urgent' : 'info' }));
}

/* ======================================================== PARENT CALLS BY THE CREW (/crew)
 * Admin → Crew & duties: a crew member can be given the parent-call duty for all teams or for a list or range of Team
 * IDs (e.g. "201-230, SANKALP245"). Only that person sees the parents' names and numbers of those teams (from the
 * consent forms) on /crew and records each call; the admin and the consent team see the same call log.
 */
function crewScope_(spec) {
  spec = String(spec || '').trim().toUpperCase(); if (!spec) return null;
  if (spec === 'ALL') return () => true;
  const parts = spec.split(/[,;\s]+/).filter(Boolean).map((x) => { const m = x.replace(/SANKALP/g, '').match(/^(\d+)(?:-(\d+))?$/); return m ? [Number(m[1]), Number(m[2] || m[1])] : null; }).filter(Boolean);
  if (!parts.length) return null;
  return (teamId) => { const n = Number(String(teamId).replace(/\D/g, '')); return parts.some((p) => n >= Math.min(p[0], p[1]) && n <= Math.max(p[0], p[1])); };
}
function crewParents_(spec) {
  const inScope = crewScope_(spec); if (!inScope) return null;
  const rows = [];
  regs_().filter((r) => consentEligible_(r) && inScope(r['Team ID'])).forEach((r) => { const c = consentOf_(r); members_(r).forEach((m) => { const x = c['M' + m.index] || {};
    rows.push({ teamId: r['Team ID'], team: r['Team name'], index: m.index, name: m.name, change: m.change || '', roll: m.roll, branch: m.branch, year: m.year,
      type: x.type || '', hostel: x.hostel || '', room: x.room || '', parentName: x.parentName || '', relation: x.relation || '', parentPhone: String(x.parentPhone || '').replace(/^'/, ''),
      form: x.state || '', calls: (x.calls || []).map((k) => ({ at: k.at, by: k.by, reached: !!k.reached, note: k.note || '' })) }); }); });
  return rows;
}
function crewParentCall_(b) {
  const roll = CacheService.getScriptCache().get('crtok_' + String(b.token || ''));
  const me = roll && crewList_().find((x) => x.roll === roll);
  if (!me || (crewAuth_()[roll] || {}).blocked) return { ok: false, error: 'Session expired. Please log in again.', expired: true };
  const inScope = crewScope_((crewDuty_()[roll] || {}).calls);
  if (!inScope || !inScope(b.teamId)) return { ok: false, error: 'This team is not in your parent-call list.' };
  return consentUpdate_({ teamId: b.teamId, index: b.index, op: 'call', reached: !!b.reached, note: b.note }, me.name + ' (crew)');
}

/* ======================================================== ADMIN PASSWORD */

/**
 * Changing the admin password needs a one-time code (OTP), sent by email only (free; no SMS service).
 *  1. passwordOtp: checks the current password, emails a 6-digit code (valid 10 minutes) to Script property ADMIN_EMAIL.
 *  2. changePassword: current password + code + new password.
 * The email address is kept in Script properties (not in this file, which is public on GitHub).
 */
function passwordOtp_(b) {
  const c = CacheService.getScriptCache();
  if (String(b.oldPassword || '') !== P().getProperty('ADMIN_PASS')) return { ok: false, error: 'Current password is wrong.' };
  const email = String(P().getProperty('ADMIN_EMAIL') || '').trim();
  if (!/@/.test(email)) return { ok: false, error: 'Add the Script property ADMIN_EMAIL (the email that receives the code) first.' };
  if (c.get('otp_wait')) return { ok: false, error: 'A code was sent less than a minute ago. Please wait.' };
  const code = String(Math.floor(100000 + Math.random() * 900000)); const salt = Utilities.getUuid().slice(0, 8);
  const sent = mail_(email, 'SANKALP 2.0 — admin password change code', 'Password change code',
    '<p>Your one-time code to change the SANKALP 2.0 admin password:</p><p style="font-size:26px;font-weight:bold;letter-spacing:6px">' + code + '</p><p>It is valid for 10 minutes. If you did not ask for it, someone knows the current admin password — change it at once.</p>');
  if (!sent) return { ok: false, error: 'Could not send the email (daily email limit reached?). Try again later.' };
  c.put('otp_pw', salt + ':' + hash_(salt, code), 600); c.put('otp_tries', '0', 600); c.put('otp_wait', '1', 60);
  return { ok: true, sentTo: 'email to ' + email.replace(/^(.{2}).*(@.*)$/, '$1•••$2') };
}
function changePassword_(b) {
  const c = CacheService.getScriptCache();
  const cur = P().getProperty('ADMIN_PASS');
  if (String(b.oldPassword || '') !== cur) return { ok: false, error: 'Current password is wrong.' };
  const stored = c.get('otp_pw'); const tries = Number(c.get('otp_tries') || 0);
  if (!stored) return { ok: false, error: 'Code expired or not requested. Press “Send code” again.' };
  if (tries >= 5) { c.remove('otp_pw'); return { ok: false, error: 'Too many wrong codes. Press “Send code” again.' }; }
  const [salt, h] = stored.split(':');
  if (hash_(salt, String(b.otp || '').replace(/\D/g, '')) !== h) { c.put('otp_tries', String(tries + 1), 600); return { ok: false, error: 'Wrong code.' }; }
  const np = String(b.newPassword || '');
  if (np.length < 8 || !/[A-Za-z]/.test(np) || !/\d/.test(np)) return { ok: false, error: 'New password: at least 8 characters with letters and numbers.' };
  P().setProperty('ADMIN_PASS', np); c.remove('otp_pw');
  return { ok: true };
}

/* ======================================================================== MOVE TO A NEW GOOGLE ACCOUNT
 * Run in the NEW account's Apps Script (e.g. sankalp@mvgrce.edu.in), after the OLD account has shared its Sheet and
 * its two Drive folders with the new account. Copies everything into a Drive folder "SANKALP-2027":
 *   the Registrations sheet (all tabs: teams, settings, judges, marks, requests, progress), every team folder with its
 *   PPT and ID cards, and the website images — then rewrites every link in the sheet to the new copies.
 * Script properties needed: OLD_SHEET_ID, OLD_TEAMS_FOLDER_ID, OLD_ASSETS_FOLDER_ID (copy them from the old script's
 * SHEET_ID, FOLDER_ID, ASSET_FOLDER_ID). If it stops with "run MIGRATE again", just run it again — it continues.
 */
function MIGRATE() {
  const p = P(); const t0 = Date.now(); const BUDGET = 4.5 * 60 * 1000;
  const oldSheet = p.getProperty('OLD_SHEET_ID'); const oldTeams = p.getProperty('OLD_TEAMS_FOLDER_ID'); const oldAssets = p.getProperty('OLD_ASSETS_FOLDER_ID');
  if (!oldSheet || !oldTeams) throw new Error('First add OLD_SHEET_ID and OLD_TEAMS_FOLDER_ID (and OLD_ASSETS_FOLDER_ID) in Project Settings → Script properties.');
  const rootIt = DriveApp.getFoldersByName('SANKALP-2027');
  const root = rootIt.hasNext() ? rootIt.next() : DriveApp.createFolder('SANKALP-2027');
  // progress is kept in a small file inside SANKALP-2027 so a second run continues where the first stopped
  const stIt = root.getFilesByName('migration-progress.json');
  const stFile = stIt.hasNext() ? stIt.next() : root.createFile('migration-progress.json', '{}', 'application/json');
  const st = JSON.parse(stFile.getBlob().getDataAsString() || '{}'); st.map = st.map || {}; st.done = st.done || [];
  const save = () => stFile.setContent(JSON.stringify(st));
  const share = (src, copy) => { try { if (src.getSharingAccess() === DriveApp.Access.ANYONE_WITH_LINK) copy.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { /* keep private */ } };
  const timeUp = () => Date.now() - t0 > BUDGET;

  if (!st.teams) { st.teams = root.createFolder('SANKALP 2.0 — Teams (PPT + ID cards)').getId(); st.map[oldTeams] = st.teams; save(); }
  if (!st.assets) { const a = root.createFolder('SANKALP 2.0 — Website images'); a.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); st.assets = a.getId(); if (oldAssets) st.map[oldAssets] = st.assets; save(); }

  // 1. team folders (PPT + ID cards)
  const teamsNew = DriveApp.getFolderById(st.teams);
  const fit = DriveApp.getFolderById(oldTeams).getFolders();
  while (fit.hasNext()) {
    const f = fit.next(); const fid = f.getId();
    if (st.done.indexOf(fid) >= 0) continue;
    if (timeUp()) { save(); Logger.log('Paused after ' + st.done.length + ' team folders. Run MIGRATE again to continue.'); return 'run MIGRATE again'; }
    const nf = teamsNew.createFolder(f.getName()); st.map[fid] = nf.getId();
    const files = f.getFiles();
    while (files.hasNext()) { const x = files.next(); const c = x.makeCopy(x.getName(), nf); share(x, c); st.map[x.getId()] = c.getId(); }
    st.done.push(fid); save();
  }
  // 2. website images (team photos, posters, judges)
  if (oldAssets && !st.assetsDone) {
    const assetsNew = DriveApp.getFolderById(st.assets); const ait = DriveApp.getFolderById(oldAssets).getFiles();
    while (ait.hasNext()) {
      const x = ait.next(); if (st.map[x.getId()]) continue;
      if (timeUp()) { save(); Logger.log('Paused while copying images. Run MIGRATE again to continue.'); return 'run MIGRATE again'; }
      const c = x.makeCopy(x.getName(), assetsNew); c.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); st.map[x.getId()] = c.getId();
    }
    st.assetsDone = true; save();
  }
  // 3. the sheet, then rewrite every old file/folder ID to the new one in every tab
  if (!st.sheet) { st.sheet = DriveApp.getFileById(oldSheet).makeCopy('SANKALP 2.0 — Registrations', root).getId(); st.map[oldSheet] = st.sheet; save(); }
  if (!st.rewritten) {
    const pairs = Object.keys(st.map).map((k) => [k, st.map[k]]);
    let changed = 0;
    SpreadsheetApp.openById(st.sheet).getSheets().forEach((sh) => {
      if (sh.getLastRow() < 1) return;
      const rng = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()); const vals = rng.getValues(); let any = false;
      for (let i = 0; i < vals.length; i++) for (let j = 0; j < vals[i].length; j++) {
        const v = vals[i][j]; if (typeof v !== 'string' || v.length < 20) continue;
        let n = v; for (let k = 0; k < pairs.length; k++) if (n.indexOf(pairs[k][0]) >= 0) n = n.split(pairs[k][0]).join(pairs[k][1]);
        if (n !== v) { vals[i][j] = n; any = true; changed++; }
      }
      if (any) rng.setValues(vals);
    });
    st.rewritten = true; st.linksChanged = changed; save();
  }
  p.setProperty('SHEET_ID', st.sheet); p.setProperty('FOLDER_ID', st.teams); p.setProperty('ASSET_FOLDER_ID', st.assets);
  bust_();
  const msg = 'MIGRATION COMPLETE. Teams: ' + st.done.length + ' folders, files and images copied: ' + Object.keys(st.map).length + ', links updated: ' + st.linksChanged +
    '. New sheet: ' + SpreadsheetApp.openById(st.sheet).getUrl() + ' — now run setup, then Deploy → New deployment.';
  Logger.log(msg);
  return msg;
}


/* ======================================================================== HELP DESK VIEW-ONLY ACCESS
 * Admin creates view-only logins (config "viewers", private). A viewer can see every registered team with full
 * details on /desk, but cannot change anything. Passwords are stored only as salted hashes.
 */
const viewers_ = () => (getConfig_().viewers || []);
function listViewers_() { return { ok: true, viewers: viewers_().map((v) => ({ username: v.username, name: v.name, active: v.active !== false, created: v.created, editContacts: v.editContacts === true })) }; }
function saveViewer_(b) {
  const u = clean_(b.username, 40).toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (u.length < 3) return { ok: false, error: 'Username: at least 3 letters or numbers.' };
  const list = viewers_(); const ex = list.find((v) => v.username === u);
  if (!ex && String(b.password || '').length < 6) return { ok: false, error: 'Password: at least 6 characters.' };
  const v = ex || { username: u, created: new Date().toISOString() };
  v.name = clean_(b.name, 80) || v.name || u; v.active = b.active !== false;
  if (b.editContacts !== undefined) v.editContacts = truthy_(b.editContacts); // admin-only: this login may edit email / phone directly
  if (b.password) { if (String(b.password).length < 6) return { ok: false, error: 'Password: at least 6 characters.' }; v.salt = Utilities.getUuid().slice(0, 8); v.hash = hash_(v.salt, String(b.password)); }
  if (!ex) list.push(v);
  setConfigKey_('viewers', list);
  return { ok: true };
}
function deleteViewer_(b) { setConfigKey_('viewers', viewers_().filter((v) => v.username !== String(b.username))); return { ok: true }; }
function viewerLogin_(b) {
  const c = CacheService.getScriptCache(); const fails = Number(c.get('vfails') || 0);
  if (fails >= 30) return { ok: false, error: 'Too many attempts. Try again in 10 minutes.' };
  const v = viewers_().find((x) => x.username === String(b.username || '').trim().toLowerCase() && x.active !== false);
  if (!v || hash_(v.salt, String(b.password || '')) !== v.hash) { c.put('vfails', String(fails + 1), 600); Utilities.sleep(700); return { ok: false, error: 'Wrong username or password.' }; }
  const token = Utilities.getUuid(); c.put('vtok_' + token, v.username, 10 * 3600);
  return { ok: true, token, name: v.name };
}
function viewerData_(b) {
  const u = CacheService.getScriptCache().get('vtok_' + String(b.token || ''));
  if (!u || !viewers_().some((v) => v.username === u && v.active !== false)) return { ok: false, error: 'Session expired. Please log in again.', expired: true };
  const sv = settings_(); const show = truthy_(sv.deskResults); // results (status, payment, ID check) are hidden from the help desk until the admin allows
  const labs = truthy_(sv.venueDesk) ? venueCfg_() : null; // team venues (labs): only when the admin allows
  const teams = regs_().map((r) => ({
    teamId: r['Team ID'], team: r['Team name'], submittedAt: r['Submitted at'] instanceof Date ? r['Submitted at'].toISOString() : String(r['Submitted at'] || ''),
    problemId: r['Problem ID'], problemTitle: r['Problem title'], size: r['Team size'], status: show ? (r['Status'] || 'Submitted') : 'Submitted',
    feePaid: show && (r['Fee paid'] === true || String(r['Fee paid']).toUpperCase() === 'TRUE'), mentor: r['Mentor'] || '', mentorDept: r['Mentor dept'] || '',
    ppt: '', folder: '', paid: show && isPaid_(r), idCheck: show ? idChecks_(r) : {}, lab: labs ? (labs.assign[r['Team ID']] || '') : '', table: labs ? (tableOf_(labs, r['Team ID']) || 0) : 0, tableTo: labs ? tableToOf_(labs, r['Team ID']) : 0,
    members: members_(r).map((m) => ({ index: m.index, name: m.name, roll: m.roll, branch: m.branch, batch: m.batch, year: m.year, section: m.section, phone: m.phone.replace(/^'/, ''), email: m.email, idCard: m.idCard ? 'inline' : '', change: m.change || '' })), memberNote: memberNote_(r),
  }));
  const s = settings_(); const me = viewers_().find((v) => v.username === u) || {};
  return { ok: true, name: me.name || u, teams, at: new Date().toISOString(), moves: truthy_(s.movesDesk) ? movesList_(false) : null,
    idCheckEnabled: show && truthy_(s.idCheckEnabled), resultsPublished: !!s.resultsPublished, resultsShown: show, labs: labs ? venueLabs_() : null,
    canEditContacts: truthy_(s.deskEditContacts) || me.editContacts === true, directEdit: me.editContacts === true, canEditLeader: truthy_(s.deskEditLeader), editScope: deskScope_(s),
    pending: table_(SH.REQ, REQ_HEADERS).filter((q) => q['Status'] === 'Pending' && (q['Type'] === CONTACT_TYPE || q['Type'] === LEADER_TYPE)).map((q) => ({ teamId: q['Team ID'], type: q['Type'], details: (() => { try { return JSON.parse(q['Details (JSON)']); } catch (e) { return {}; } })() })) };
}

/* ======================================================================== FINANCE TEAM DASHBOARD (/finance)
 * Admin creates logins for the finance team (Admin → Payments → Finance team logins; config "finance", private,
 * passwords stored only as salted hashes). Finance members see every team that can pay, check the transaction ID and
 * screenshot with the account statement, and Verify (mark paid) or Reject. Their decision is the same as the admin's:
 * "Fee paid" is ticked in the sheet, so it shows at once in Admin → Payments, the shortlist on the website (✓) and the
 * help desk view. Confirmation emails are sent by the admin, unless the admin allows the finance team to send them too.
 */
const finUsers_ = () => (getConfig_().finance || []);
function listFinance_() {
  return { ok: true, users: finUsers_().map((v) => ({ username: v.username, name: v.name, active: v.active !== false, created: v.created })), canEmail: truthy_(settings_().financeCanEmail) };
}
function saveFinance_(b) {
  const u = clean_(b.username, 40).toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (u.length < 3) return { ok: false, error: 'Username: at least 3 letters or numbers.' };
  const list = finUsers_(); const ex = list.find((v) => v.username === u);
  if (!ex && String(b.password || '').length < 6) return { ok: false, error: 'Password: at least 6 characters.' };
  const v = ex || { username: u, created: new Date().toISOString() };
  v.name = clean_(b.name, 80) || v.name || u; v.active = b.active !== false;
  if (b.password) { if (String(b.password).length < 6) return { ok: false, error: 'Password: at least 6 characters.' }; v.salt = Utilities.getUuid().slice(0, 8); v.hash = hash_(v.salt, String(b.password)); }
  if (!ex) list.push(v);
  setConfigKey_('finance', list);
  return { ok: true };
}
function deleteFinance_(b) { setConfigKey_('finance', finUsers_().filter((v) => v.username !== String(b.username))); return { ok: true }; }
function financeLogin_(b) {
  const c = CacheService.getScriptCache(); const fails = Number(c.get('ffails') || 0);
  if (fails >= 20) return { ok: false, error: 'Too many attempts. Try again in 10 minutes.' };
  const v = finUsers_().find((x) => x.username === String(b.username || '').trim().toLowerCase() && x.active !== false);
  if (!v || hash_(v.salt, String(b.password || '')) !== v.hash) { c.put('ffails', String(fails + 1), 600); Utilities.sleep(700); return { ok: false, error: 'Wrong username or password, or access removed.' }; }
  const token = Utilities.getUuid(); c.put('ftok_' + token, v.username, 10 * 3600);
  return { ok: true, token, name: v.name };
}
function finUser_(token) {
  const u = CacheService.getScriptCache().get('ftok_' + String(token || ''));
  const v = u && finUsers_().find((x) => x.username === u && x.active !== false);
  if (!v) { const e = new Error('Session expired. Please log in again.'); e.expired = true; throw e; }
  return v;
}
function financeData_(b) {
  let v; try { v = finUser_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  // the finance team works only on shortlisted teams (a team offered a seat from the waitlist becomes Shortlisted)
  const all = listPayments_(); all.rows = all.rows.filter((x) => x.status === 'Shortlisted');
  return Object.assign(all, { name: v.name, canEmail: truthy_(settings_().financeCanEmail), at: new Date().toISOString() });
}
function financeDecide_(b) {
  let v; try { v = finUser_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  const r = regs_().find((x) => x['Team ID'] === clean_(b.teamId, 20));
  if (!r || r['Status'] !== 'Shortlisted') return { ok: false, error: 'The finance team handles only shortlisted teams. Ask the admin.' };
  return decidePayment_(Object.assign({}, b, { by: v.name + ' (finance)' }));
}
function financeSend_(b) {
  let v; try { v = finUser_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  // The finance team may email only the "payment could not be verified" email (with their reason) to teams they rejected.
  // The confirmation email with the WhatsApp group link is sent only by the admin, after the cross-check.
  if (b.key !== 'paymentRejected') return { ok: false, error: 'Confirmation emails (with the WhatsApp group link) are sent only by the admin, after a cross-check.' };
  const r = regs_().find((x) => x['Team ID'] === clean_(b.teamId, 20));
  if (!r || r['Status'] !== 'Shortlisted' || payStateOf_(r) !== 'rejected') return { ok: false, error: 'This email is only for a payment you rejected.' };
  if (b.preview) { const em = buildEmail_('paymentRejected', r); return { ok: true, to: toOf_('paymentRejected', r), subject: em.subject, html: mailHtml_(em.title, em.inner) }; }
  return sendTemplate_({ key: 'paymentRejected', teamIds: [r['Team ID']], by: v.name + ' (finance)' });
}

/* ======================================================================== SURVIVATHON (puzzle game)
 * A side activity during the 24 hours, the same for every branch: no coding needed. Puzzles live in the new tab
 * "Survivathon Puzzles" (edited from Admin → Survivathon) and every answer is one row in the new tab "Survivathon Answers".
 * The Registrations tab is only READ (Team ID + email at login); nothing in it is changed.
 * Rights: the admin does everything. Organisers (logins made by the admin) can only start, close, reveal and extend a
 * puzzle; they do not see the answer before it is revealed. Points: the fastest correct teams get the most, in the order
 * the server received their answers. Answers are written without the global lock, so many teams can answer at once.
 */
const SV = { PZ: 'Survivathon Puzzles', ANS: 'Survivathon Answers' };
const SV_PZ_HEADERS = ['ID', 'Round', 'Order', 'Type', 'Title', 'Question', 'Memorise', 'Image', 'Options', 'Answer', 'Hint', 'Explanation', 'Time (sec)', 'Points', 'Show for (sec)', 'Double', 'Active'];
const SV_ANS_HEADERS = ['Time', 'At', 'Run', 'Puzzle ID', 'Team ID', 'Team name', 'Kind', 'Answer', 'Correct', 'Attempt'];
const SV_TYPES = ['text', 'choice', 'flash'];
const SV_DEFAULTS = { enabled: false, gameName: 'Survivathon', allow: 'shortlisted', maxAttempts: 3, hintPenalty: 30, rankPoints: [100, 80, 65, 55, 50, 45, 40], othersPct: 30, wrongPenalty: 0, showBoard: true, boardTop: 10 };
const svText_ = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, max || 2000); // keeps line breaks

function svCfg_() {
  const c = CacheService.getScriptCache(); const hit = c.get('svcfg');
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* rebuild */ } }
  const v = Object.assign({}, SV_DEFAULTS, readConfigKey_('survivathon') || {});
  try { c.put('svcfg', JSON.stringify(v), 300); } catch (e) { /* ignore */ }
  return v;
}
/** Creates a Survivathon tab the first time it is needed (no need to run setup). Other tabs are not touched. */
function svSheet_(name, headers) {
  const ss = ss_(); let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#1B3A6B').setFontColor('#ffffff');
    sh.setFrozenRows(1); delete COLS_[name];
  }
  return sh;
}

/* ---------------------------------------------------------------- puzzles */
function svPz_(r) {
  const yes = (v) => v === true || /^(true|yes|y|1)$/i.test(String(v).trim());
  const type = SV_TYPES.indexOf(String(r['Type']).trim()) >= 0 ? String(r['Type']).trim() : 'text';
  return {
    id: String(r['ID']).trim(), round: String(r['Round'] || ''), order: Number(r['Order']) || 0, type, title: String(r['Title'] || ''),
    question: String(r['Question'] || ''), memorise: String(r['Memorise'] || ''), image: String(r['Image'] || ''),
    options: String(r['Options'] || '').split('\n').map((x) => x.trim()).filter(Boolean), answer: String(r['Answer'] || ''),
    hint: String(r['Hint'] || ''), explanation: String(r['Explanation'] || ''), time: Math.max(10, Number(r['Time (sec)']) || 60),
    points: Math.max(0, Number(r['Points']) || 100), showFor: Math.max(0, Number(r['Show for (sec)']) || 0), double: yes(r['Double']),
    active: !(r['Active'] === false || /^(false|no|n|0)$/i.test(String(r['Active']).trim())),
  };
}
function svPuzzles_() {
  const c = CacheService.getScriptCache(); const hit = c.get('svpz');
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* rebuild */ } }
  svSheet_(SV.PZ, SV_PZ_HEADERS);
  const list = table_(SV.PZ, SV_PZ_HEADERS).map(svPz_).sort((a, b) => a.order - b.order);
  try { const t = JSON.stringify(list); if (t.length < 95000) c.put('svpz', t, 600); } catch (e) { /* too large to cache */ }
  return list;
}
function svSavePuzzles_(b) {
  const list = Array.isArray(b.puzzles) ? b.puzzles.slice(0, 400) : null;
  if (!list) return { ok: false, error: 'No puzzles sent.' };
  const used = {}; let n = 0;
  const rows = list.map((p, i) => {
    let id = clean_(p.id, 20).replace(/[^\w-]/g, '');
    if (!id || used[id]) { do { n++; id = 'P' + n; } while (used[id] || list.some((q) => String(q.id) === id)); }
    used[id] = 1;
    const type = SV_TYPES.indexOf(String(p.type)) >= 0 ? String(p.type) : 'text';
    const opts = (Array.isArray(p.options) ? p.options : String(p.options || '').split('\n')).map((x) => clean_(x, 200)).filter(Boolean).slice(0, 8);
    return [id, clean_(p.round, 40), i + 1, type, clean_(p.title, 120), svText_(p.question, 2000), svText_(p.memorise, 1500), clean_(p.image, 500), opts.join('\n'),
      clean_(p.answer, 500), clean_(p.hint, 400), svText_(p.explanation, 800), Math.max(10, Math.min(Number(p.time) || 60, 3600)),
      Math.max(0, Math.min(Number(p.points) || 100, 10000)), Math.max(0, Math.min(Number(p.showFor) || 0, 300)), p.double ? 'Yes' : 'No', p.active === false ? 'No' : 'Yes'];
  });
  const bad = rows.find((r) => !r[9] || (r[3] === 'choice' && r[8].split('\n').length < 2));
  if (bad) return { ok: false, error: 'Puzzle "' + (bad[4] || bad[0]) + '": ' + (!bad[9] ? 'the answer is missing.' : 'a choice puzzle needs at least 2 options.') };
  const sh = svSheet_(SV.PZ, SV_PZ_HEADERS); const map = cols_(SV.PZ, SV_PZ_HEADERS);
  const width = Math.max.apply(null, SV_PZ_HEADERS.map((h) => map[h]));
  const last = sh.getLastRow(); if (last > 1) sh.getRange(2, 1, last - 1, Math.max(width, sh.getLastColumn())).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, width).setValues(rows.map((r) => { const a = new Array(width).fill(''); SV_PZ_HEADERS.forEach((h, i) => { a[map[h] - 1] = r[i]; }); return a; }));
  CacheService.getScriptCache().remove('svpz');
  return { ok: true, count: rows.length };
}
const svPub_ = (p) => ({ id: p.id, round: p.round, type: p.type, title: p.title, question: p.question, memorise: p.memorise, image: p.image, options: p.options, time: p.time, points: p.points, showFor: p.type === 'flash' ? p.showFor : 0, double: p.double, hasHint: !!p.hint });
function svDisplayAnswer_(p) {
  const a = String(p.answer || '').split('|')[0].trim();
  if (p.type === 'choice' && /^[A-Ha-h]$/.test(a)) return p.options['ABCDEFGH'.indexOf(a.toUpperCase())] || a;
  return a;
}
/** Lower case, no spaces or punctuation, accents removed; Indian scripts are kept. "&" counts as "and". */
const svNorm_ = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9\u0900-\u0dff]+/g, '');
function svCorrect_(p, ans) {
  const alts = String(p.answer || '').split('|').map((x) => x.trim()).filter(Boolean);
  if (p.type === 'choice') {
    const i = Number(ans); const picked = p.options[i]; if (picked == null) return false;
    return alts.some((a) => (/^[A-Ha-h]$/.test(a) ? 'ABCDEFGH'.indexOf(a.toUpperCase()) === i : svNorm_(a) === svNorm_(picked)));
  }
  const g = svNorm_(ans); if (!g) return false;
  return alts.some((a) => {
    if (svNorm_(a) === g) return true;
    const x = Number(String(a).replace(/[₹,\s]/g, '')); const y = parseFloat(String(ans).replace(/[₹,]/g, '').trim());
    return /^-?[\d.,\s₹]+$/.test(a) && !isNaN(x) && !isNaN(y) && x === y;
  });
}

/* ------------------------------------------------------------------ state */
function svStateGet_() {
  const c = CacheService.getScriptCache(); const hit = c.get('svstate');
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* rebuild */ } }
  let st = null; try { st = JSON.parse(P().getProperty('SV_STATE') || 'null'); } catch (e) { /* none */ }
  st = st || { status: 'idle', v: 0 };
  try { c.put('svstate', JSON.stringify(st), 21600); } catch (e) { /* ignore */ }
  return st;
}
function svStateSet_(st) {
  st.v = (Number(st.v) || 0) + 1; const t = JSON.stringify(st);
  P().setProperty('SV_STATE', t); CacheService.getScriptCache().put('svstate', t, 21600);
  return st;
}
const svMeKey_ = (run, teamId) => 'svme_' + run + '_' + teamId;
function svMeRaw_(c, key) { try { return Object.assign({ att: 0, solved: false, hint: false, rank: 0 }, JSON.parse(c.get(key) || '{}')); } catch (e) { return { att: 0, solved: false, hint: false, rank: 0 }; } }

/* ------------------------------------------------------------------ teams */
function svAllowed_(r, cfg) {
  if (cfg.allow === 'all') return true;
  if (cfg.allow === 'paid') return isPaid_(r);
  return r['Status'] === 'Shortlisted' || isPaid_(r);
}
function svTeamLogin_(b) {
  const cfg = svCfg_();
  if (!truthy_(cfg.enabled)) return { ok: false, error: (cfg.gameName || 'The game') + ' is not open yet. Wait for the organisers.' };
  const c = CacheService.getScriptCache(); const k = 'svfail_' + clean_(b.teamId, 20).toUpperCase(); const fails = Number(c.get(k) || 0);
  if (fails >= 15) return { ok: false, error: 'Too many attempts. Try again in 10 minutes.' };
  // Team leader only: Team ID + the same 6-digit code that opens the team dashboard.
  let a = dashAuth_(clean_(b.teamId, 20), b.code); if (a && a.closed) a = null;
  if (!a) { c.put(k, String(fails + 1), 600); Utilities.sleep(500); return { ok: false, error: 'Wrong Team ID or access code. Only the team leader can log in, with the team dashboard code emailed to the leader.' }; }
  const r = a.r;
  if (!a.test && !svAllowed_(r, cfg)) return { ok: false, error: 'Only ' + (cfg.allow === 'paid' ? 'teams whose fee is paid' : 'shortlisted teams') + ' can play.' };
  const token = Utilities.getUuid();
  c.put('svtok_' + token, JSON.stringify({ teamId: r['Team ID'], team: r['Team name'] }), 14 * 3600);
  return { ok: true, token, teamId: r['Team ID'], team: r['Team name'] };
}
function svTeam_(token) {
  const t = CacheService.getScriptCache().get('svtok_' + String(token || ''));
  if (!t) { const e = new Error('Session expired. Please log in again.'); e.expired = true; throw e; }
  return JSON.parse(t);
}
/** Polled by teams (every few seconds) and by the projector screen. Reads only the cache, never the sheet. */
function svState_(b) {
  const cfg = svCfg_(); const st = svStateGet_();
  const res = { ok: true, now: now_(), enabled: truthy_(cfg.enabled), name: cfg.gameName, v: st.v || 0, status: st.status, run: st.run || '',
    startedAt: st.startedAt || 0, endsAt: st.endsAt || 0, revealed: !!st.revealed, no: st.no || 0, total: st.total || 0,
    maxAttempts: Number(cfg.maxAttempts) || 0, hintPenalty: Number(cfg.hintPenalty) || 0 };
  if (st.p && st.status !== 'idle') { res.puzzle = svPub_(st.p); res.solved = Number(CacheService.getScriptCache().get('svcnt_' + st.run) || 0); }
  if (st.revealed && st.p && st.status !== 'idle') { res.answer = svDisplayAnswer_(st.p); res.explanation = st.p.explanation; res.top = svTop_(st, 5); }
  if (b && b.token) {
    let tm; try { tm = svTeam_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
    res.teamId = tm.teamId; res.team = tm.team;
    if (st.run) { const me = svMeRaw_(CacheService.getScriptCache(), svMeKey_(st.run, tm.teamId)); res.me = { attempts: me.att, solved: !!me.solved, rank: me.rank || 0, hint: me.hint && st.p ? st.p.hint : '' }; }
  }
  return res;
}
function svAnswer_(b) {
  const t0 = now_();
  let tm; try { tm = svTeam_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  const cfg = svCfg_(); const st = svStateGet_();
  if (st.status !== 'open' || !st.p || String(b.run) !== String(st.run)) return { ok: false, error: 'This puzzle is closed.', closed: true };
  if (t0 < Number(st.startedAt)) return { ok: false, error: 'The puzzle has not started yet.' };
  if (t0 > Number(st.endsAt) + 1500) return { ok: false, error: "Time's up for this puzzle.", closed: true };
  const c = CacheService.getScriptCache(); const key = svMeKey_(st.run, tm.teamId); const me = svMeRaw_(c, key);
  if (me.solved) return { ok: true, correct: true, already: true, rank: me.rank };
  const max = Number(cfg.maxAttempts) || 0;
  if (max && me.att >= max) return { ok: false, error: 'No attempts left for this puzzle.', noMore: true };
  const ans = st.p.type === 'choice' ? String(parseInt(b.answer, 10)) : clean_(b.answer, 200);
  if (ans === '' || ans === 'NaN') return { ok: false, error: st.p.type === 'choice' ? 'Pick an option.' : 'Type an answer.' };
  const ok = svCorrect_(st.p, ans); me.att++;
  if (ok) { me.solved = true; const cnt = Number(c.get('svcnt_' + st.run) || 0) + 1; c.put('svcnt_' + st.run, String(cnt), 21600); me.rank = cnt; }
  c.put(key, JSON.stringify(me), 21600);
  svAppend_([t0, new Date(t0).toISOString(), st.run, st.p.id, tm.teamId, tm.team, 'answer', st.p.type === 'choice' ? (st.p.options[Number(ans)] || ans) : ans, ok, me.att]);
  return { ok: true, correct: ok, rank: me.rank || 0, attemptsLeft: max ? Math.max(0, max - me.att) : null };
}
function svHint_(b) {
  let tm; try { tm = svTeam_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  const st = svStateGet_();
  if (st.status !== 'open' || !st.p || String(b.run) !== String(st.run) || now_() > Number(st.endsAt)) return { ok: false, error: 'This puzzle is closed.' };
  if (!st.p.hint) return { ok: false, error: 'No hint for this puzzle.' };
  const c = CacheService.getScriptCache(); const key = svMeKey_(st.run, tm.teamId); const me = svMeRaw_(c, key);
  if (me.solved) return { ok: false, error: 'Already solved.' };
  if (!me.hint) { me.hint = true; c.put(key, JSON.stringify(me), 21600); svAppend_([now_(), new Date().toISOString(), st.run, st.p.id, tm.teamId, tm.team, 'hint', '', '', '']); }
  return { ok: true, hint: st.p.hint };
}
function svAppend_(vals) {
  const sh = svSheet_(SV.ANS, SV_ANS_HEADERS); const map = cols_(SV.ANS, SV_ANS_HEADERS);
  const width = Math.max.apply(null, SV_ANS_HEADERS.map((h) => map[h])); const a = new Array(width).fill('');
  SV_ANS_HEADERS.forEach((h, i) => { a[map[h] - 1] = vals[i]; });
  sh.appendRow(a); // appendRow is safe when many teams answer at the same moment
}

/* ---------------------------------------------------------------- scoring
 * For every puzzle only its latest run counts (a puzzle started again starts fresh). Correct answers are ranked by the
 * time the server received them: 1st, 2nd, 3rd… get rankPoints % of the puzzle's points, the rest get othersPct %.
 * Double puzzles count twice. A team that opened the hint loses hintPenalty %. Bonus points from the admin are added.
 */
function svScores_() {
  const cfg = svCfg_(); const conf = getConfig_(); const runs = conf.svRuns || {}; const active = {};
  Object.keys(runs).forEach((pid) => { active[runs[pid].run] = Object.assign({ pid }, runs[pid]); });
  svSheet_(SV.ANS, SV_ANS_HEADERS);
  const byRun = {};
  table_(SV.ANS, SV_ANS_HEADERS).forEach((r) => { if (active[r['Run']]) (byRun[r['Run']] = byRun[r['Run']] || []).push(r); });
  const teams = {}; const T = (id, name) => (teams[id] = teams[id] || { teamId: id, team: name || id, points: 0, solved: 0, firsts: 0, hints: 0, wrong: 0, bonus: 0, last: 0 });
  const rp = (Array.isArray(cfg.rankPoints) ? cfg.rankPoints : SV_DEFAULTS.rankPoints).map(Number);
  const others = Number(cfg.othersPct) || 0, hp = Number(cfg.hintPenalty) || 0, wp = Number(cfg.wrongPenalty) || 0;
  const perPuzzle = {};
  Object.keys(byRun).forEach((run) => {
    const info = active[run]; const list = byRun[run].sort((a, b) => Number(a['Time']) - Number(b['Time']));
    const hinted = {}; list.forEach((r) => { if (r['Kind'] === 'hint') hinted[r['Team ID']] = 1; });
    const done = {}; let rank = 0; const solvers = [];
    list.forEach((r) => {
      if (r['Kind'] !== 'answer') return;
      const id = String(r['Team ID']); const t = T(id, r['Team name']); if (done[id]) return;
      if (r['Correct'] === true || String(r['Correct']).toUpperCase() === 'TRUE') {
        done[id] = 1; rank++;
        const pct = rank <= rp.length ? rp[rank - 1] : others;
        let pts = Number(info.points || 0) * pct / 100 * (info.double ? 2 : 1);
        if (hinted[id]) { pts = pts * (100 - hp) / 100; t.hints++; }
        pts = Math.round(pts); t.points += pts; t.solved++; if (rank === 1) t.firsts++; t.last = Math.max(t.last, Number(r['Time']));
        solvers.push({ teamId: id, team: String(r['Team name']), rank, points: pts, secs: Math.max(0, Math.round((Number(r['Time']) - Number(info.startedAt || 0)) / 100) / 10), hint: !!hinted[id] });
      } else { t.wrong++; if (wp) t.points -= wp; }
    });
    perPuzzle[info.pid] = solvers;
  });
  (conf.svBonus || []).forEach((x) => { const t = T(String(x.teamId), x.team); t.points += Number(x.points) || 0; t.bonus += Number(x.points) || 0; });
  const rows = Object.keys(teams).map((k) => teams[k]).sort((a, b) => b.points - a.points || b.firsts - a.firsts || b.solved - a.solved || (a.last || 9e15) - (b.last || 9e15));
  rows.forEach((r, i) => { r.rank = i + 1; });
  return { rows, perPuzzle, runs };
}
function svScoresCached_() {
  const c = CacheService.getScriptCache(); const hit = c.get('svboard');
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* rebuild */ } }
  const s = svScores_();
  try { const t = JSON.stringify(s); if (t.length < 95000) c.put('svboard', t, 8); } catch (e) { /* too large */ }
  return s;
}
function svTop_(st, n) { const s = svScoresCached_(); const run = (s.runs || {})[st.p.id]; return run && run.run === st.run ? (s.perPuzzle[st.p.id] || []).slice(0, n) : []; }
function svPublicBoard_(b) {
  const cfg = svCfg_(); let me = '';
  if (b && b.token) { try { me = svTeam_(b.token).teamId; } catch (e) { /* public view */ } }
  const s = svScoresCached_(); const top = Math.max(3, Math.min(Number(cfg.boardTop) || 10, 50));
  const slim = (r) => ({ rank: r.rank, teamId: r.teamId, team: r.team, points: r.points, solved: r.solved, firsts: r.firsts });
  return { ok: true, show: cfg.showBoard !== false, rows: cfg.showBoard !== false ? s.rows.slice(0, top).map(slim) : [], me: me ? (s.rows.filter((r) => r.teamId === me).map(slim)[0] || null) : null, teams: s.rows.length };
}
function svBoard_() { const s = svScores_(); CacheService.getScriptCache().remove('svboard'); return { ok: true, rows: s.rows, perPuzzle: s.perPuzzle, runs: s.runs }; }

/* -------------------------------------------------------------- control */
function svControl_(b, by) {
  const st = svStateGet_(); const cmd = String(b.cmd || '');
  if (cmd === 'start') {
    const all = svPuzzles_(); const p = all.find((x) => x.id === String(b.puzzleId));
    if (!p) return { ok: false, error: 'Puzzle not found.' };
    const run = Utilities.getUuid().slice(0, 8); const t = now_() + 4000; // 4-second "get ready" on every screen
    const time = Number(b.time) > 0 ? Math.min(Number(b.time), 3600) : p.time;
    const live = all.filter((x) => x.active);
    const ns = { status: 'open', p, run, startedAt: t, endsAt: t + (p.type === 'flash' ? p.showFor * 1000 : 0) + time * 1000, revealed: false, by,
      no: Math.max(1, live.findIndex((x) => x.id === p.id) + 1), total: live.length, v: st.v };
    const runs = readConfigKey_('svRuns') || {}; runs[p.id] = { run, points: p.points, double: p.double, startedAt: t, title: p.title, round: p.round, by };
    setConfigKey_('svRuns', runs);
    svStateSet_(ns);
    return { ok: true };
  }
  if (!st.p) return { ok: false, error: 'No puzzle is running.' };
  if (cmd === 'close') { st.status = 'closed'; st.endsAt = Math.min(Number(st.endsAt), now_()); }
  else if (cmd === 'reveal') { st.status = 'closed'; st.revealed = true; st.endsAt = Math.min(Number(st.endsAt), now_()); }
  else if (cmd === 'extend') { st.status = 'open'; st.revealed = false; st.endsAt = Math.max(Number(st.endsAt), now_()) + Math.max(10, Math.min(Number(b.sec) || 30, 600)) * 1000; }
  else if (cmd === 'idle') { st.status = 'idle'; }
  else return { ok: false, error: 'Unknown command.' };
  st.by = by; svStateSet_(st); CacheService.getScriptCache().remove('svboard');
  return { ok: true };
}
/** Live view for the admin and organisers. The answer is shown to organisers only after it is revealed. */
function svLive_(forHost) {
  const st = svStateGet_(); const s = svScoresCached_();
  const runs = s.runs || {};
  const puzzles = svPuzzles_().map((p) => Object.assign(forHost ? svPub_(p) : p, { active: p.active, played: !!runs[p.id] }));
  const out = { ok: true, now: now_(), state: { status: st.status, run: st.run || '', startedAt: st.startedAt || 0, endsAt: st.endsAt || 0, revealed: !!st.revealed, by: st.by || '', no: st.no || 0, total: st.total || 0, puzzleId: st.p ? st.p.id : '' }, puzzles, board: s.rows.slice(0, 15) };
  if (st.p) {
    out.solvers = (runs[st.p.id] && runs[st.p.id].run === st.run ? s.perPuzzle[st.p.id] : []) || [];
    out.state.puzzle = forHost ? svPub_(st.p) : st.p;
    if (!forHost || st.revealed) out.state.answer = svDisplayAnswer_(st.p);
  }
  return out;
}

/* ------------------------------------------------------- organiser logins */
const svHosts_ = () => (getConfig_().svHosts || []);
function svSaveHost_(b) {
  const u = clean_(b.username, 40).toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (u.length < 3) return { ok: false, error: 'Username: at least 3 letters or numbers.' };
  const list = svHosts_(); const ex = list.find((v) => v.username === u);
  if (!ex && String(b.password || '').length < 6) return { ok: false, error: 'Password: at least 6 characters.' };
  const v = ex || { username: u, created: new Date().toISOString() };
  v.name = clean_(b.name, 80) || v.name || u; v.active = b.active !== false;
  if (b.password) { if (String(b.password).length < 6) return { ok: false, error: 'Password: at least 6 characters.' }; v.salt = Utilities.getUuid().slice(0, 8); v.hash = hash_(v.salt, String(b.password)); }
  if (!ex) list.push(v);
  setConfigKey_('svHosts', list);
  return { ok: true };
}
function svHostLogin_(b) {
  const c = CacheService.getScriptCache(); const fails = Number(c.get('svhfails') || 0);
  if (fails >= 20) return { ok: false, error: 'Too many attempts. Try again in 10 minutes.' };
  const v = svHosts_().find((x) => x.username === String(b.username || '').trim().toLowerCase() && x.active !== false);
  if (!v || hash_(v.salt, String(b.password || '')) !== v.hash) { c.put('svhfails', String(fails + 1), 600); Utilities.sleep(700); return { ok: false, error: 'Wrong username or password, or access removed.' }; }
  const token = Utilities.getUuid(); c.put('svh_' + token, v.username, 14 * 3600);
  return { ok: true, token, name: v.name };
}
function svHost_(token) {
  const u = CacheService.getScriptCache().get('svh_' + String(token || ''));
  const v = u && svHosts_().find((x) => x.username === u && x.active !== false);
  if (!v) { const e = new Error('Session expired. Please log in again.'); e.expired = true; throw e; }
  return v;
}
function svHostData_(b) { let v; try { v = svHost_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; } return Object.assign(svLive_(true), { name: v.name }); }
function svHostControl_(b) { let v; try { v = svHost_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; } return svControl_(b, v.name + ' (organiser)'); }

/* ------------------------------------------------------------------ admin */
function svAdminData_() {
  return { ok: true, settings: svCfg_(), defaults: SV_DEFAULTS, puzzles: svPuzzles_(), hosts: svHosts_().map((v) => ({ username: v.username, name: v.name, active: v.active !== false, created: v.created })),
    bonus: getConfig_().svBonus || [] };
}
/** Starts a fresh game: the answers tab is kept as a renamed copy (nothing is deleted) and a new empty one is made. */
function svReset_(b) {
  if (String(b.confirm) !== 'RESET') return { ok: false, error: 'Type RESET to confirm.' };
  const sh = sheet_(SV.ANS);
  if (sh && sh.getLastRow() > 1) sh.setName(SV.ANS + ' (old ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'd MMM HH:mm') + ')');
  else if (sh) ss_().deleteSheet(sh);
  delete COLS_[SV.ANS]; svSheet_(SV.ANS, SV_ANS_HEADERS);
  setConfigKey_('svRuns', {}); if (b.bonus) setConfigKey_('svBonus', []);
  svStateSet_({ status: 'idle', v: svStateGet_().v });
  CacheService.getScriptCache().remove('svboard');
  return { ok: true };
}

/* ======================================================================== UPDATE 34 — results, seats, payments, jury PDF, help desk ID check, overview
 * Everything below only ADDS to what is above. Existing registrations are never rewritten: new information goes into
 * new columns at the end of the Registrations tab (Round 1 rank, Round 1 score, ID check, PPT view, Consent) or into
 * the JSON of the "Payment (JSON)" column.
 *
 *  • Seats: after the last date to pay, unpaid shortlisted teams cannot pay any more (automatic). The admin releases
 *    their seats (status "Seat released") and offers seats to the next waitlisted teams in Round 1 order — every step
 *    asks the admin first. A team that got a seat from the waitlist has its own time to pay ("payBy").
 *  • Late payment: after the last date, a team leader can ask once with a reason; only the admin approves (own time to pay).
 *  • Payment QR with the exact amount (UPI) in the result email and on the website. Settings → Fee payment → UPI ID.
 *  • Finance team: a verified payment cannot be undone by them; the admin cross-checks before the WhatsApp link is sent.
 *  • Jury and admin see PPTs as PDF through the backend — no Google Drive permission needed. Each view is recorded.
 *  • Help desk: ID cards of shortlisted teams, OK / upload again (turned on by the admin after shortlisting).
 *  • Test emails to any address; test login for the team dashboard; overview numbers for the admin dashboard.
 */
const LATE_TYPE = 'Late payment';
const MAIL_TAGS = { balanceDue: 'Balance due ✓', promoted: 'Seat offered ✓', seatReleased: 'Moved to waitlist ✓', idResubmit: 'ID resubmit ✓', paymentRejected: 'Payment rejected ✓', latePayApproved: 'Late pay ✓', latePayRejected: 'Late pay no ✓' };
const SENDABLE = ['balanceDue', 'promoted', 'seatReleased', 'idResubmit', 'paymentRejected', 'consentForm', 'consentReminder'];

/* ---------- payment QR with the exact amount (UPI) */
function upiOf_(r, s) {
  s = s || settings_(); const upi = String(s.paymentUpiId || '').trim();
  if (!/^[\w.\-]{2,}@[\w.\-]{2,}$/.test(upi)) return '';
  const f = feeOf_(r, s);
  return 'upi://pay?pa=' + upi + '&pn=' + encodeURIComponent(String(s.paymentPayee || 'SANKALP 2.0').slice(0, 40)) +
    '&am=' + f.amount.toFixed(2) + '&cu=INR&tn=' + encodeURIComponent('SANKALP2 ' + r['Team ID']);
}
function qrGif_(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createDataURL(6, 8); }
function payQrBlob_(r) { const u = upiOf_(r); if (!u) return null; return Utilities.newBlob(Utilities.base64Decode(qrGif_(u).split(',')[1]), 'image/gif', 'payment-qr-' + r['Team ID'] + '.gif'); }
function payQrHtml_(r, preview) {
  const s = settings_(); const f = feeOf_(r, s);
  // No QR code in emails (admin's choice): the amount is shown here, the QR only on the website after the Team ID is entered.
  return '<table cellpadding="0" style="border-collapse:collapse;border:2px solid #0B1530;border-radius:12px"><tr><td style="padding:12px 16px;font-size:14px;line-height:1.7">' +
    'Amount to pay: <b style="font-size:22px">' + inr_(f.amount) + '</b> (' + f.n + ' members × ' + inr_(f.fee) + ')<br>' +
    'Pay on the website: <a href="' + SITE_URL + '/#payment"><b>' + SITE_URL + '/#payment</b></a><br>' +
    'Enter Team ID <b>' + esc_(r['Team ID']) + '</b>: the website shows your amount and the payment QR code.</td></tr></table>';
}
function payQrHtmlOld_(r, preview) {
  const s = settings_(); const u = upiOf_(r, s); const f = feeOf_(r, s);
  if (!u) return '<p style="padding:12px;border:1px dashed #94a3b8;border-radius:10px">Pay exactly <b>' + inr_(f.amount) + '</b> with the QR code in the <b>Fee payment</b> section of the website: <a href="' + SITE_URL + '/#payment">' + SITE_URL + '/#payment</a></p>';
  const img = preview ? qrGif_(u) : 'cid:payqr';
  return '<table cellpadding="0" style="border-collapse:collapse;border:2px solid #0B1530;border-radius:12px"><tr>' +
    '<td style="padding:10px;background:#fff"><img src="' + img + '" width="210" height="210" alt="UPI QR code for ' + inr_(f.amount) + '"></td>' +
    '<td style="padding:12px 16px;font-size:14px;line-height:1.6">Amount: <b style="font-size:22px">' + inr_(f.amount) + '</b><br>' + f.n + ' members × ' + inr_(f.fee) + '<br>' +
    'UPI ID: <b>' + esc_(s.paymentUpiId) + '</b>' + (s.paymentPayee ? '<br>Payee: <b>' + esc_(s.paymentPayee) + '</b>' : '') +
    '<br>Note: <b>SANKALP2 ' + esc_(r['Team ID']) + '</b><br><span style="color:#64748b;font-size:12px">The amount is filled in when you scan. Check it before paying.</span></td></tr></table>';
}

/* ---------- Round 1 marks in result emails (only when the admin ticks "include marks") */
function r1Score_(r) {
  if (r['Round 1 score'] !== '' && r['Round 1 score'] != null) return Number(r['Round 1 score']);
  const l = table_(SH.SCORES, SCORE_HEADERS).filter((x) => x['Round'] === 'round1' && x['Team ID'] === r['Team ID']);
  return l.length ? Math.round(l.reduce((a, x) => a + Number(x['Total']), 0) / l.length * 100) / 100 : null;
}
const metricOf_ = (b) => { const m = String((b && b.metric) || ''); return ['none', 'total', 'criteria'].indexOf(m) >= 0 ? m : (b && b.withScore ? 'total' : 'none'); };
/** Average Round 1 marks per criterion for one team (all judges). */
function r1Crit_(r) {
  const items = criteria_().round1.items; const l = table_(SH.SCORES, SCORE_HEADERS).filter((x) => x['Round'] === 'round1' && x['Team ID'] === r['Team ID']);
  return items.map((it) => { const v = l.map((x) => { try { return JSON.parse(x['Scores (JSON)'] || '{}')[it[0]]; } catch (e) { return undefined; } }).filter((n) => n !== undefined && n !== '').map(Number);
    return [it[0], it[1], v.length ? Math.round(v.reduce((a, n) => a + n, 0) / v.length * 100) / 100 : null]; });
}
function scoreLine_(r, key, metric) {
  metric = metric || 'none'; if (metric === 'none') return '';
  const sc = r1Score_(r); if (sc == null) return '';
  const max = criteria_().round1.items.reduce((a, x) => a + Number(x[1]), 0);
  if (metric === 'criteria') {
    const rows = r1Crit_(r).map((c) => '<tr><td style="padding:5px 10px;border-bottom:1px solid #e2e8f0">' + esc_(c[0]) + '</td><td style="padding:5px 10px;border-bottom:1px solid #e2e8f0;text-align:right"><b>' + (c[2] == null ? '—' : c[2]) + '</b> / ' + c[1] + '</td></tr>').join('');
    let pos2 = '';
    if (key === 'waitlisted' && Number(r['Round 1 rank'])) pos2 = '<p>Waitlist position: <b>' + (regs_().filter((x) => x['Status'] === 'Waitlisted' && Number(x['Round 1 rank']) && Number(x['Round 1 rank']) < Number(r['Round 1 rank'])).length + 1) + '</b></p>';
    return '<p><b>Your Round 1 marks</b> (average of the judges)</p><table cellpadding="0" style="border-collapse:collapse;border:1px solid #cbd5e1;font-size:14px">' + rows +
      '<tr style="background:#f1f5f9"><td style="padding:6px 10px"><b>Total</b></td><td style="padding:6px 10px;text-align:right"><b>' + sc + '</b> / ' + max + '</td></tr></table>' + pos2;
  }
  let pos = '';
  if (key === 'waitlisted' && Number(r['Round 1 rank'])) pos = ' · Waitlist position: <b>' + (regs_().filter((x) => x['Status'] === 'Waitlisted' && Number(x['Round 1 rank']) && Number(x['Round 1 rank']) < Number(r['Round 1 rank'])).length + 1) + '</b>';
  return '<p>Your Round 1 score: <b>' + sc + ' / ' + max + '</b>' + pos + '</p>';
}

/* ---------- seats: release unpaid seats, offer seats to the waitlist (admin confirms every step) */
function releaseSeats_(b) {
  const ids = (Array.isArray(b.teamIds) ? b.teamIds : []).map(String); const skipped = []; const go = [];
  regs_().filter((r) => ids.indexOf(String(r['Team ID'])) >= 0).forEach((r) => {
    if (r['Status'] !== 'Shortlisted' || isPaid_(r) || payStateOf_(r) === 'pending') { skipped.push(r['Team ID']); return; }
    go.push(r);
  });
  moveToWaitlistEnd_(go, 'by the admin');
  bust_();
  let mail = null; if (b.email && go.length) mail = sendTemplate_({ key: 'seatReleased', teamIds: go.map((r) => r['Team ID']) });
  return { ok: true, released: go.length, skipped, mail };
}
/** Teams that did not pay in time go to the END of the waitlist (after every team already waiting), in their Round 1 order. */
function moveToWaitlistEnd_(list, how) {
  if (!list.length) return;
  let top = 0; regs_().forEach((r) => { top = Math.max(top, Number(r['Round 1 rank']) || 0); });
  list.slice().sort((a, b) => (Number(a['Round 1 rank']) || 1e9) - (Number(b['Round 1 rank']) || 1e9)).forEach((r) => {
    const p = payOf_(r); if (!p.origRank && Number(r['Round 1 rank'])) p.origRank = Number(r['Round 1 rank']); p.movedBack = new Date().toISOString(); p.moveMail = 'pending'; delete p.offerPending;
    setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); r['Payment (JSON)'] = JSON.stringify(p);
    setCell_(SH.REG, REG_HEADERS, r._row, 'Status', 'Waitlisted'); r['Status'] = 'Waitlisted';
    setCell_(SH.REG, REG_HEADERS, r._row, 'Round 1 rank', ++top);
    setCell_(SH.REG, REG_HEADERS, r._row, 'Notes', ((r['Notes'] ? r['Notes'] + ' · ' : '') + 'Moved to the end of the waitlist ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'd MMM, h:mm a') + ' (fee not paid in time, ' + how + ')').slice(0, 300));
  });
}
/** A shortlisted team whose time to pay is over: not paid, nothing waiting for the check, no seat offer waiting for its email,
 *  no late-payment request waiting for the admin, and both its own last date (if any) and the common last date are past. */
function overdue_(r, s) {
  if (r['Status'] !== 'Shortlisted' || isPaid_(r) || payStateOf_(r) === 'pending') return false;
  const p = payOf_(r); if (p.offerPending || (p.lateRequest && p.lateRequest.state === 'pending')) return false;
  const own = ms_(p.payBy, 0); if (own && now_() <= own) return false;
  return now_() > ms_(s.paymentClosesAt, ms_('2026-12-25T23:59:59+05:30', 0));
}
/** Moves every overdue team to the end of the waitlist at once (admin setting "move automatically", on by default). No email here. */
function autoMoveDue_(s, all) {
  s = s || settings_(); if (s.autoMoveUnpaid === false || String(s.autoMoveUnpaid) === 'false') return [];
  const late = (all || regs_()).filter((r) => overdue_(r, s)); if (!late.length) return [];
  moveToWaitlistEnd_(late, 'automatic'); bust_();
  const ids = late.map((r) => r['Team ID']); P().setProperty('AUTO_SEATS_LAST', JSON.stringify({ at: new Date().toISOString(), moved: ids, offered: [] }));
  return ids;
}
/** Makes sure the 15-minute seat check is scheduled (checked at most once in 6 hours). */
function ensureSeatsTrigger_() { const k = 'SEATS_TRIGGER_CHECK'; if (now_() - Number(P().getProperty(k) || 0) < 6 * 3600000) return; P().setProperty(k, String(now_())); installSeatsTrigger_(); }
const lastAuto_ = () => { try { return JSON.parse(P().getProperty('AUTO_SEATS_LAST') || 'null'); } catch (e) { return null; } };
/**
 * Runs every 15 minutes (and from Admin → Payments → "Run now"). When the time to pay is over for a shortlisted team
 * that has not paid (and has no payment waiting for the check and no late-payment request waiting), the team is moved
 * to the end of the waitlist at once. Then, only if the admin has set "automatic offers" (a number), the next
 * waitlisted teams in Round 1 order get a seat while seats are free, up to that number. No email is sent here: the
 * admin checks the emails (moved to the waitlist / moved to the shortlist) and sends them. An offered team's time to
 * pay starts when the admin sends its email.
 */
function autoSeats_() {
  const s = settings_(); const offered = [];
  const moved = autoMoveDue_(s, regs_()); // after the last date, even when the payment section is hidden
  if (!truthy_(s.paymentEnabled)) return { ok: true, moved, offered: [], note: 'Payment is off.' };
  let left = Number(s.autoOfferLeft) || 0;
  if (left > 0) {
    const venue = venueCfg_().labs.reduce((a, l) => a + l.cap, 0); const cap = venue > 0 ? Math.min(seatCap_(s), venue) : seatCap_(s); // never above the seat limit (400)
    let free = cap - regs_().filter((r) => r['Status'] === 'Shortlisted').reduce((a, r) => a + members_(r).length, 0);
    const wl = regs_().filter((r) => r['Status'] === 'Waitlisted' && !payOf_(r).movedBack).sort((a, b) => (Number(a['Round 1 rank']) || 1e9) - (Number(b['Round 1 rank']) || 1e9));
    const sc = (r) => (r['Round 1 score'] === '' || r['Round 1 score'] == null ? null : Number(r['Round 1 score']));
    for (let i = 0; i < wl.length; i++) {
      const r = wl[i];
      if (left <= 0) break; const n = members_(r).length; if (n > free) break; // strict Round 1 order: stop at the first team that does not fit
      // equal marks: at the start of a group of tied teams, offer the whole group together or none of it (the admin decides then)
      const sameAsPrev = i > 0 && sc(r) != null && sc(wl[i - 1]) === sc(r);
      if (!sameAsPrev) {
        let gi = i; while (gi + 1 < wl.length && sc(r) != null && sc(wl[gi + 1]) === sc(r)) gi++;
        const group = wl.slice(i, gi + 1);
        if (group.length > 1 && (group.length > left || group.reduce((a2, x) => a2 + members_(x).length, 0) > free)) {
          P().setProperty('AUTO_SEATS_TIE', JSON.stringify({ at: new Date().toISOString(), score: sc(r), teams: group.map((x) => x['Team ID']) })); break;
        }
      }
      const p = payOf_(r); p.offerPending = true; p.offerHours = Number(s.autoOfferHours) || 48; p.offeredAt = new Date().toISOString(); delete p.payBy;
      setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p));
      setCell_(SH.REG, REG_HEADERS, r._row, 'Status', 'Shortlisted');
      offered.push(r['Team ID']); free -= n; left--;
    }
    if (offered.length) setConfigKey_('settings', Object.assign({}, getConfig_().settings || {}, { autoOfferLeft: left }));
  }
  if (moved.length || offered.length) { bust_(); P().setProperty('AUTO_SEATS_LAST', JSON.stringify({ at: new Date().toISOString(), moved, offered })); }
  return { ok: true, moved, offered, offersLeft: left };
}
function autoSeatsTick() {
  const l = LockService.getScriptLock(); if (!l.tryLock(20000)) return;
  try { autoSeats_(); } catch (e) { Logger.log('autoSeats: ' + e); } finally { l.releaseLock(); }
}
function installSeatsTrigger_() {
  try { if (!ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === 'autoSeatsTick')) ScriptApp.newTrigger('autoSeatsTick').timeBased().everyMinutes(15).create(); }
  catch (e) { Logger.log('Seat check not scheduled: ' + e); }
}
/** Last date to pay from the admin: an exact date/time (payBy) or a number of hours from now. */
function payByOf_(b) {
  if (b.payBy) { const t = ms_(b.payBy, 0); return t > now_() && t < now_() + 30 * 86400000 ? new Date(t).toISOString() : ''; }
  return new Date(now_() + Math.max(1, Math.min(720, Number(b.hours) || 48)) * 3600000).toISOString();
}
/** Admin: give picked shortlisted teams (not paid yet) their own last date to pay — extend, or set a new one. */
function extendPayBy_(b) {
  const until = payByOf_(b); if (!until) return { ok: false, error: 'Choose a date and time in the future (within 30 days).' };
  const ids = (Array.isArray(b.teamIds) ? b.teamIds : []).map(String); let done = 0; const skipped = [];
  regs_().filter((r) => ids.indexOf(String(r['Team ID'])) >= 0).forEach((r) => {
    if (r['Status'] !== 'Shortlisted' || isPaid_(r) || payOf_(r).offerPending) { skipped.push(r['Team ID']); return; }
    const p = payOf_(r); p.payBy = until; p.extended = (p.extended || []).concat([{ to: until, at: new Date().toISOString() }]);
    setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); done++;
  });
  bust_(); return { ok: true, extended: done, skipped, payBy: until };
}
function promoteWaitlist_(b) {
  const ids = (Array.isArray(b.teamIds) ? b.teamIds : []).map(String);
  const until = payByOf_(b); if (!until) return { ok: false, error: 'Choose a date and time in the future (within 30 days) for the last date to pay.' };
  P().deleteProperty('AUTO_SEATS_TIE');
  let done = 0; const skipped = [];
  regs_().filter((r) => ids.indexOf(String(r['Team ID'])) >= 0).forEach((r) => {
    if (r['Status'] !== 'Waitlisted') { skipped.push(r['Team ID']); return; }
    const p = payOf_(r); p.payBy = until; p.offeredAt = new Date().toISOString(); delete p.offerPending;
    if (b.fcfs) p.fcfs = true; else delete p.fcfs;
    if (p.movedBack) { p.movedBackBefore = p.movedBack; delete p.movedBack; delete p.moveMail; if (p.origRank) setCell_(SH.REG, REG_HEADERS, r._row, 'Round 1 rank', p.origRank); }
    setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); r['Payment (JSON)'] = JSON.stringify(p);
    setCell_(SH.REG, REG_HEADERS, r._row, 'Status', 'Shortlisted');
    done++;
  });
  bust_();
  let mail = null; if (b.email && done) mail = sendTemplate_({ key: 'promoted', teamIds: ids.filter((x) => skipped.indexOf(x) < 0) });
  return { ok: true, promoted: done, skipped, payBy: until, mail };
}

/* ---------- late payment: the leader asks once with a reason; only the admin approves */
function payLateRequest_(b) {
  const s = settings_();
  const r = findTeam_(b.teamId, b.email);
  if (!r) return { ok: false, error: 'No team found with this Team ID and email.' };
  if ((leaderEmail_(r)[0] || '') !== clean_(b.email, 120).toLowerCase()) return { ok: false, error: 'Only the team leader can ask (use the leader’s email).' };
  const back = r['Status'] === 'Waitlisted' && !!payOf_(r).movedBack; // moved to the waitlist for not paying in time
  if (r['Status'] !== 'Shortlisted' && !back) return { ok: false, error: 'Only shortlisted teams (or teams moved to the waitlist for not paying in time) can ask for a late payment.' };
  if (isPaid_(r) || payStateOf_(r) === 'pending') return { ok: false, error: 'Your payment is already received.' };
  if (!back && !payWindow_(r, s)) return { ok: false, error: 'Payment is still open for your team — pay in the Fee payment section.' };
  const p = payOf_(r);
  if (p.lateRequest) return { ok: false, error: 'Your team has already asked (' + p.lateRequest.state + '). Only one request is possible.' };
  const reason = clean_(b.reason, 400); if (reason.length < 10) return { ok: false, error: 'Please explain the reason for the late payment.' };
  const id = 'REQ-' + r['Team ID'] + '-L' + Utilities.getUuid().slice(0, 3).toUpperCase();
  addRow_(SH.REQ, [id, r['Team ID'], r['Team name'], LATE_TYPE, JSON.stringify({ amount: feeOf_(r, s).amount }), reason, 'Pending', new Date(), '', '']);
  p.lateRequest = { id, state: 'pending', at: new Date().toISOString(), reason };
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p));
  return { ok: true, requestId: id };
}
function decideLate_(q, r, approve, note, hours) {
  const p = payOf_(r); const h = Math.max(1, Math.min(168, Number(hours) || 24));
  const back = r['Status'] === 'Waitlisted' && !!p.movedBack;
  if (approve && back) { const st = seatState_(); if (members_(r).length > st.free) return { ok: false, error: 'No seat for ' + r['Team ID'] + ': ' + st.booked + ' of ' + st.cap + ' seats are booked (' + st.free + ' free, the team has ' + members_(r).length + ' members). Approve it when seats are free, or reject it.' }; }
  if (approve) { p.payBy = new Date(now_() + h * 3600000).toISOString(); }
  if (approve && back) { // back to the shortlist in its Round 1 place, with its own time to pay
    p.movedBackBefore = p.movedBack; delete p.movedBack; delete p.moveMail;
    setCell_(SH.REG, REG_HEADERS, r._row, 'Status', 'Shortlisted'); r['Status'] = 'Shortlisted';
    if (p.origRank) setCell_(SH.REG, REG_HEADERS, r._row, 'Round 1 rank', p.origRank);
    setCell_(SH.REG, REG_HEADERS, r._row, 'Notes', ((r['Notes'] ? r['Notes'] + ' · ' : '') + 'Late payment approved ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'd MMM, h:mm a') + ': back to the shortlist').slice(0, 300));
  }
  p.lateRequest = Object.assign({}, p.lateRequest || {}, { state: approve ? 'approved' : 'rejected', decidedAt: new Date().toISOString() });
  if (!approve) p.note = note || 'The request could not be approved.';
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); r['Payment (JSON)'] = JSON.stringify(p);
  const row = table_(SH.REQ, REQ_HEADERS).find((x) => x['Request ID'] === q['Request ID'])._row;
  [['Status', approve ? 'Approved' : 'Rejected'], ['Decided at', new Date()], ['Admin note', approve ? 'Pay within ' + h + ' h' + (note ? ' · ' + note : '') : note]].forEach(([k, v]) => setCell_(SH.REQ, REQ_HEADERS, row, k, v));
  const em = buildEmail_(approve ? 'latePayApproved' : 'latePayRejected', r);
  const ok = mail_(leaderEmail_(r), em.subject, em.title, em.inner, em.inline);
  if (ok) addEmailed_(r, MAIL_TAGS[approve ? 'latePayApproved' : 'latePayRejected']);
  bust_();
  return { ok: true, emailed: ok, payBy: p.payBy };
}

/* ---------- emails the admin sends to picked teams, after the preview (never automatic) */
function sendTemplate_(b) {
  const key = String(b.key || ''); if (SENDABLE.indexOf(key) < 0) return { ok: false, error: 'This email cannot be sent from here.' };
  const ids = (Array.isArray(b.teamIds) ? b.teamIds : []).map(String); if (!ids.length) return { ok: false, error: 'No teams chosen.' };
  let sent = 0, failed = 0;
  regs_().filter((r) => ids.indexOf(String(r['Team ID'])) >= 0).forEach((r) => {
    let to = toOf_(key, r).split(', ').filter(Boolean);
    if (key === 'consentForm' || key === 'consentReminder') return consentMail_(r, key, b) ? sent++ : failed++;
    if (key === 'promoted' && payOf_(r).offerPending) { // automatic offer: the time to pay starts now, when the admin sends the email
      const p = payOf_(r); p.payBy = (b.payBy && payByOf_(b)) || new Date(now_() + (Number(p.offerHours) || 48) * 3600000).toISOString(); delete p.offerPending;
      if (p.movedBack) { p.movedBackBefore = p.movedBack; delete p.movedBack; delete p.moveMail; }
      setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); r['Payment (JSON)'] = JSON.stringify(p);
    }
    if (b.toAll) to = emailsOf_(r);
    const em = buildEmail_(key, r);
    if (!to.length) { failed++; return; }
    if (mail_(to, em.subject, em.title, em.inner, em.inline)) {
      sent++; if (MAIL_TAGS[key]) addEmailed_(r, MAIL_TAGS[key]);
      if (key === 'paymentRejected') { const p = payOf_(r); p.rejectMail = 'sent'; p.rejectMailBy = b.by || 'Admin'; setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); }
      if (key === 'balanceDue') { const p = payOf_(r); p.balanceMail = 'sent'; setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); }
      if (key === 'seatReleased') { const p = payOf_(r); p.moveMail = 'sent'; setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); }
      if (key === 'idResubmit') { const c = idChecks_(r); Object.keys(c).forEach((k) => { if (c[k].state === 'resubmit') c[k].mailed = new Date().toISOString(); }); setCell_(SH.REG, REG_HEADERS, r._row, 'ID check (JSON)', JSON.stringify(c)); }
    } else failed++;
  });
  if (key === 'promoted' || key === 'seatReleased') bust_(); // the website lists change when an offer is confirmed
  return { ok: true, sent, failed, quotaLeft: MailApp.getRemainingDailyQuota() };
}
/** Admin → Emails → Send an email now: any email, to one team, picked teams or a whole group, after the preview.
 *  The WhatsApp link email (paymentReceipt) still goes only to paid teams that the admin has cross-checked. */
function sendAny_(b) {
  const key = String(b.key || ''); if (!EMAIL_DEFAULTS[key]) return { ok: false, error: 'Unknown email.' };
  if (key === 'paymentReceipt') return sendPayConfirm_({ teamIds: b.teamIds });
  if (key === 'consentForm' || key === 'consentReminder' || key === 'promoted' || key === 'seatReleased' || key === 'paymentRejected' || key === 'balanceDue') return sendTemplate_(b);
  const ids = (Array.isArray(b.teamIds) ? b.teamIds : []).map(String); if (!ids.length) return { ok: false, error: 'No teams chosen.' };
  let sent = 0, failed = 0; const t0 = now_();
  regs_().filter((r) => ids.indexOf(String(r['Team ID'])) >= 0).forEach((r) => {
    if (now_() - t0 > 270000) { failed++; return; }
    const to = (b.toAll ? emailsOf_(r) : toOf_(key, r).split(', ')).filter(Boolean); if (!to.length) { failed++; return; }
    const em = buildEmail_(key, r, key === 'dashboardCode' ? { dashboardAccess: dashCodeHtml_(r, newDashCode_(r)) } : {});
    if (mail_(to, em.subject, em.title, em.inner, em.inline)) { sent++; addEmailed_(r, key + ' (sent by admin) ✓'); } else failed++;
  });
  return { ok: true, sent, failed, quotaLeft: MailApp.getRemainingDailyQuota() };
}
/* ======================================================================== MARKS EMAILS (transparency)
 * Admin → Emails → "Send marks to teams": Round 1 (online screening) or Round 2 (the 24-hour hackathon: 2A + 2B + 2C).
 * The admin picks what goes in (total, criteria-wise marks, judges' remarks, rank, result), sees the exact email for
 * any team, and only then sends. Each team gets ONE email addressed to all its members. Judges' names are never shown.
 * Nothing is ever sent automatically. Sent teams are tagged in the Emailed column so a second run can skip them.
 */
const SCORE_MAIL_ROUNDS = { round1: ['round1'], round2: ['day1', 'day2', 'final'] };
const SCORE_MAIL_TAG = { round1: 'Round 1 marks ✓', round2: 'Round 2 marks ✓' };
const SCORE_MAIL_DEFAULTS = {
  round1: { subject: 'SANKALP 2.0 — Your Round 1 marks and judges\u2019 remarks · {teamId}',
    intro: 'Dear {teamName} team,\n\nThank you for taking part in Round 1 (online screening) of SANKALP 2.0. To keep the evaluation open and fair, we are sharing the marks your team got and the remarks from the judges.\n\nPlease read the remarks as friendly feedback. They point out what worked well and what can be done better in your next presentation or hackathon.',
    closing: 'If you have any question about your marks, reply to this email or meet the help desk.\n\nBest wishes,\nTeam SANKALP 2.0',
    show: { total: true, criteria: true, comments: true, rank: false, result: true } },
  round2: { subject: 'SANKALP 2.0 — Your Round 2 marks and judges\u2019 remarks · {teamId}',
    intro: 'Dear {teamName} team,\n\nThank you for building with us through the 24-hour SANKALP 2.0 hackathon. To keep the evaluation open and fair, we are sharing your Round 2 marks for each review and the remarks from the judges.\n\nWe hope the remarks help you take your idea further.',
    closing: 'If you have any question about your marks, reply to this email or meet the help desk.\n\nBest wishes,\nTeam SANKALP 2.0',
    show: { total: true, criteria: true, comments: true, rank: false, result: false } },
};
function scoreMailCfg_(round) {
  const d = SCORE_MAIL_DEFAULTS[round]; const c = (readConfigKey_('scoreMail') || {})[round] || {};
  return { subject: c.subject || d.subject, intro: c.intro || d.intro, closing: c.closing || d.closing, show: Object.assign({}, d.show, c.show || {}) };
}
function scoreMailGet_() {
  return { ok: true, rounds: Object.keys(SCORE_MAIL_DEFAULTS).map((k) => Object.assign({ key: k, defaults: SCORE_MAIL_DEFAULTS[k] }, scoreMailCfg_(k))), quotaLeft: MailApp.getRemainingDailyQuota() };
}
function scoreMailSave_(b) {
  const round = SCORE_MAIL_DEFAULTS[b.round] ? b.round : null; if (!round) return { ok: false, error: 'Unknown round.' };
  const all = readConfigKey_('scoreMail') || {}; const sh = {};
  Object.keys(SCORE_MAIL_DEFAULTS[round].show).forEach((k) => { if (b.show && b.show[k] !== undefined) sh[k] = b.show[k] === true; });
  all[round] = { subject: clean_(b.subject, 200), intro: String(b.intro || '').slice(0, 4000), closing: String(b.closing || '').slice(0, 2000), show: sh };
  setConfigKey_('scoreMail', all);
  return { ok: true };
}
/** Marks of one team for one round group: [{ key, label, max, total, items:[[label,max,avg]], comments:[...] }] (only parts that have marks). */
function scoreParts_(teamId, round, scores) {
  const crit = criteria_(); const parse = (j) => { try { return JSON.parse(j || '{}'); } catch (e) { return {}; } };
  const r2 = (x) => Math.round(x * 100) / 100;
  return SCORE_MAIL_ROUNDS[round].map((rk) => {
    const l = scores.filter((x) => x['Round'] === rk && x['Team ID'] === teamId); if (!l.length) return null;
    const items = (crit[rk] || { items: [] }).items.map((it) => { const v = l.map((x) => parse(x['Scores (JSON)'])[it[0]]).filter((n) => n !== undefined && n !== '' && !isNaN(Number(n))).map(Number);
      return [it[0], Number(it[1]), v.length ? r2(v.reduce((a, n) => a + n, 0) / v.length) : null]; });
    const comments = []; l.forEach((x) => { const t = String(x['Comment'] || '').trim(); if (t && comments.indexOf(t) < 0) comments.push(t); });
    return { key: rk, label: String((crit[rk] || {}).label || rk).replace(/\s*·\s*\d+\s*$/, ''), max: (crit[rk] || { items: [] }).items.reduce((a, x) => a + Number(x[1]), 0),
      total: r2(l.reduce((a, x) => a + Number(x['Total']), 0) / l.length), items, comments, judges: l.length };
  }).filter(Boolean);
}
/** The teams this marks email can go to: Round 1 = every registered team with Round 1 marks; Round 2 = teams with any Round 2 marks. */
function scoreMailTeams_(round, scores) {
  const has = {}; scores.forEach((x) => { if (SCORE_MAIL_ROUNDS[round].indexOf(x['Round']) >= 0) has[x['Team ID']] = true; });
  return regs_().filter((r) => has[r['Team ID']]);
}
function scoreRankMap_(round, teams, scores) {
  const tot = teams.map((r) => ({ id: r['Team ID'], t: scoreParts_(r['Team ID'], round, scores).reduce((a, p) => a + p.total, 0) })).sort((a, b) => b.t - a.t);
  const m = {}; tot.forEach((x, i) => { m[x.id] = i > 0 && x.t === tot[i - 1].t ? m[tot[i - 1].id] : i + 1; }); return { map: m, of: tot.length };
}
function scoreMailHtml_(r, round, cfg, scores, rank) {
  const sh = cfg.show; const parts = scoreParts_(r['Team ID'], round, scores);
  const vars = { teamId: esc_(r['Team ID']), teamName: esc_(r['Team name']), leaderName: esc_((members_(r)[0] || {}).name || '') };
  const td = 'padding:6px 10px;border-bottom:1px solid #e2e8f0';
  let h = renderTpl_(cfg.intro, vars) + teamHead_(r);
  const grand = parts.reduce((a, p) => a + p.total, 0); const gmax = parts.reduce((a, p) => a + p.max, 0);
  const fullMax = SCORE_MAIL_ROUNDS[round].reduce((a, k) => a + (criteria_()[k] || { items: [] }).items.reduce((x, y) => x + Number(y[1]), 0), 0);
  parts.forEach((p) => {
    if (round === 'round2' || sh.criteria) h += '<p style="margin:18px 0 6px"><b>' + esc_(p.label) + '</b>' + (p.judges > 1 ? ' <span style="color:#64748b;font-size:12px">(average of ' + p.judges + ' judges)</span>' : '') + '</p>';
    if (sh.criteria) {
      h += '<table cellpadding="0" style="border-collapse:collapse;border:1px solid #cbd5e1;font-size:14px;width:100%">' +
        '<tr style="background:#0B1530;color:#fff"><td style="padding:6px 10px">Criterion</td><td style="padding:6px 10px;text-align:right">Marks</td></tr>' +
        p.items.map((c) => '<tr><td style="' + td + '">' + esc_(c[0]) + '</td><td style="' + td + ';text-align:right"><b>' + (c[2] == null ? '—' : c[2]) + '</b> / ' + c[1] + '</td></tr>').join('') +
        (sh.total ? '<tr style="background:#f1f5f9"><td style="padding:6px 10px"><b>Total</b></td><td style="padding:6px 10px;text-align:right"><b>' + p.total + '</b> / ' + p.max + '</td></tr>' : '') + '</table>';
    } else if (sh.total) h += '<p style="margin:4px 0">Marks: <b>' + p.total + ' / ' + p.max + '</b></p>';
    if (sh.comments && p.comments.length) h += '<div style="margin-top:10px;background:#FFF8E6;border-left:4px solid #F8B92A;border-radius:6px;padding:10px 14px;font-size:14px"><b>Remarks from the judges</b>' +
      p.comments.map((c) => '<p style="margin:6px 0 0">' + esc_(c) + '</p>').join('') + '</div>';
  });
  if (round === 'round2' && sh.total && parts.length > 1) h += '<p style="margin-top:16px;font-size:16px">Round 2 total: <b>' + (Math.round(grand * 100) / 100) + ' / ' + gmax + '</b>' + (gmax < fullMax ? ' <span style="color:#64748b;font-size:12px">(reviews with marks so far)</span>' : '') + '</p>';
  if (sh.rank && rank) h += '<p>Your position: <b>' + rank.map[r['Team ID']] + '</b> of ' + rank.of + ' teams</p>';
  if (sh.result && round === 'round1' && r['Status']) h += '<p>Round 1 result: <b>' + esc_(r['Status']) + '</b></p>';
  h += renderTpl_(cfg.closing, vars);
  return { subject: String(cfg.subject).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? plain_(vars[k]) : m)), html: h };
}
/** Takes the admin's unsaved text and switches from the request, so the preview shows exactly what would be sent. */
function scoreMailReq_(b) {
  const round = SCORE_MAIL_DEFAULTS[b.round] ? b.round : 'round1'; const cfg = scoreMailCfg_(round);
  if (b.subject !== undefined) cfg.subject = clean_(b.subject, 200) || cfg.subject;
  if (b.intro !== undefined) cfg.intro = String(b.intro).slice(0, 4000);
  if (b.closing !== undefined) cfg.closing = String(b.closing).slice(0, 2000);
  if (b.show) Object.keys(cfg.show).forEach((k) => { if (b.show[k] !== undefined) cfg.show[k] = b.show[k] === true; });
  return { round, cfg };
}
function scoreMailPreview_(b) {
  const { round, cfg } = scoreMailReq_(b); const scores = table_(SH.SCORES, SCORE_HEADERS);
  const teams = scoreMailTeams_(round, scores); const tag = SCORE_MAIL_TAG[round];
  const list = teams.map((r) => ({ teamId: r['Team ID'], team: r['Team name'], status: r['Status'], leader: (members_(r)[0] || {}).name || '', email: emailsOf_(r).join(', '),
    members: members_(r).length, emailed: String(r['Emailed']).indexOf(tag) >= 0 }));
  const r = teams.find((x) => x['Team ID'] === b.teamId) || teams[0];
  if (!r) return { ok: true, round, list, preview: null, quotaLeft: MailApp.getRemainingDailyQuota() };
  const e = scoreMailHtml_(r, round, cfg, scores, cfg.show.rank ? scoreRankMap_(round, teams, scores) : null);
  return { ok: true, round, list, quotaLeft: MailApp.getRemainingDailyQuota(),
    preview: { teamId: r['Team ID'], team: r['Team name'], to: emailsOf_(r).join(', '), subject: e.subject, html: mailHtml_(round === 'round1' ? 'Round 1 marks and remarks' : 'Round 2 marks and remarks', e.html) } };
}
/** Sends to the teams given (the page sends in small groups). b.again = also teams already emailed. */
function scoreMailSend_(b) {
  const { round, cfg } = scoreMailReq_(b); const scores = table_(SH.SCORES, SCORE_HEADERS); const tag = SCORE_MAIL_TAG[round];
  const ids = (Array.isArray(b.teamIds) ? b.teamIds : []).map(String); if (!ids.length) return { ok: false, error: 'No teams chosen.' };
  const teams = scoreMailTeams_(round, scores); const rank = cfg.show.rank ? scoreRankMap_(round, teams, scores) : null;
  let sent = 0, failed = 0, skipped = 0; const done = []; const t0 = now_();
  teams.filter((r) => ids.indexOf(String(r['Team ID'])) >= 0).forEach((r) => {
    if (now_() - t0 > 240000) return; // the page sends the rest in the next call
    if (!b.again && String(r['Emailed']).indexOf(tag) >= 0) { skipped++; done.push(r['Team ID']); return; }
    const to = emailsOf_(r); if (!to.length) { failed++; done.push(r['Team ID']); return; }
    const e = scoreMailHtml_(r, round, cfg, scores, rank);
    if (mail_(to, e.subject, round === 'round1' ? 'Round 1 marks and remarks' : 'Round 2 marks and remarks', e.html)) { sent++; addEmailed_(r, tag); } else failed++;
    done.push(r['Team ID']);
  });
  return { ok: true, sent, failed, skipped, done, quotaLeft: MailApp.getRemainingDailyQuota() };
}
function adminCheckPay_(b) {
  const ids = (Array.isArray(b.teamIds) ? b.teamIds : []).map(String); let n = 0;
  regs_().filter((r) => ids.indexOf(String(r['Team ID'])) >= 0 && isPaid_(r)).forEach((r) => {
    const p = payOf_(r); p.adminChecked = b.checked !== false; p.checkedAt = p.adminChecked ? new Date().toISOString() : '';
    setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); n++;
  });
  return { ok: true, changed: n };
}

/* ---------- testing: any email to any address, and a test login for the team dashboard */
function emailTest_(b) {
  const key = EMAIL_DEFAULTS[b.key] ? b.key : 'shortlisted';
  const to = String(b.to || '').split(/[,\s]+/).map((x) => x.trim().toLowerCase()).filter((x) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)).slice(0, 5);
  if (!to.length) return { ok: false, error: 'Enter at least one valid email address.' };
  const all = regs_(); const r = all.find((x) => x['Team ID'] === clean_(b.teamId, 20).toUpperCase()) || all[0];
  if (!r) return { ok: false, error: 'There is no team to fill the email with yet.' };
  const em = buildEmail_(key, r, { scoreLine: scoreLine_(r, key, metricOf_(b)), dashboardAccess: key === 'dashboardCode' ? dashCodeHtml_(r, '123456') : '' });
  const banner = '<p style="background:#FDE68A;border:1px solid #92400E;border-radius:8px;padding:8px 12px;font-size:13px"><b>TEST EMAIL</b> sent by the admin to check the text. Filled with team ' + esc_(r['Team ID']) + '. The real email goes to: ' + esc_(toOf_(key, r) || '—') + '.</p>';
  if (key === 'consentForm') { // the test carries the same personal PDF the student gets (filled for the first member)
    const m = members_(r)[0]; if (!m) return { ok: false, error: 'That team has no members to fill the form with.' };
    if (MailApp.getRemainingDailyQuota() < to.length) return { ok: false, error: 'Daily email limit reached.' };
    MailApp.sendEmail({ to: to.join(','), subject: '[TEST] ' + em.subject, name: 'SANKALP 2.0 — MVGRCE(A)', htmlBody: mailHtml_(em.title, banner + em.inner), attachments: [consentPdf_(r, m)] });
    return { ok: true, sentTo: to, teamId: r['Team ID'] };
  }
  const ok = mail_(to, '[TEST] ' + em.subject, em.title, banner + em.inner, em.inline);
  return ok ? { ok: true, sentTo: to, teamId: r['Team ID'] } : { ok: false, error: 'Daily email limit reached.' };
}
const dashTests_ = () => { try { return JSON.parse(P().getProperty('DASH_TESTS') || '{}'); } catch (e) { return {}; } };
function dashTest_(b) {
  const email = clean_(b.email, 120).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Enter a valid email address.' };
  const r = regs_().find((x) => x['Team ID'] === clean_(b.teamId, 20).toUpperCase());
  if (!r) return { ok: false, error: 'Team not found.' };
  const code = String(Math.floor(100000 + Math.random() * 900000)); const salt = Utilities.getUuid().slice(0, 8);
  const all = dashTests_(); Object.keys(all).forEach((k) => { if (all[k].exp < now_()) delete all[k]; });
  all[email] = { teamId: r['Team ID'], salt, hash: hash_(salt, code), exp: now_() + 24 * 3600000 };
  P().setProperty('DASH_TESTS', JSON.stringify(all));
  const ok = mail_(email, '[TEST] SANKALP 2.0 — Team dashboard test access · ' + r['Team ID'], 'Team dashboard (test access)',
    '<p style="background:#FDE68A;border-radius:8px;padding:8px 12px;font-size:13px"><b>TEST ACCESS</b> made by the admin. It opens the dashboard of team <b>' + esc_(r['Team ID']) + ' · ' + esc_(r['Team name']) + '</b> for 24 hours.</p>' +
    '<p>Link: <a href="' + SITE_URL + '/team">' + SITE_URL + '/team</a><br>Team ID: <b>' + esc_(r['Team ID']) + '</b> (or this email)<br>Access code: <b style="font-size:18px;letter-spacing:3px">' + code + '</b></p>');
  return ok ? { ok: true, sentTo: email } : { ok: false, error: 'Daily email limit reached.' };
}
function dashTestLogin_(email, code) {
  const t = dashTests_()[email]; if (!t || t.exp < now_()) return null;
  return hash_(t.salt, code) === t.hash ? t.teamId : null;
}

/* ---------- PPT as PDF through the backend (no Drive permission needed). A .ppt/.pptx is converted once (via Google
 * Slides) and the PDF is kept in the team folder; a new PPT upload makes a new PDF. */
function pdfView_(r) {
  const srcId = fileId_(r['PPT link']); if (!srcId) throw new Error('This team has no PPT.');
  const cur = String(r['PPT view (PDF)'] || '').split('|');
  if (cur[0] && cur[1] === srcId) { try { const f = DriveApp.getFileById(cur[0]); if (!f.isTrashed()) return f; } catch (e) { /* make again */ } }
  const src = DriveApp.getFileById(srcId); let pdf;
  if (src.getMimeType() === MimeType.PDF) pdf = src;
  else {
    const tok = ScriptApp.getOAuthToken(); const blob = src.getBlob();
    const init = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', { method: 'post', contentType: 'application/json; charset=UTF-8',
      payload: JSON.stringify({ name: r['Team ID'] + '_tmp_convert', mimeType: 'application/vnd.google-apps.presentation' }),
      headers: { Authorization: 'Bearer ' + tok, 'X-Upload-Content-Type': blob.getContentType() }, muteHttpExceptions: true });
    const loc = init.getHeaders().Location || init.getHeaders().location;
    if (init.getResponseCode() >= 300 || !loc) throw new Error('Could not prepare the PPT for viewing (' + init.getResponseCode() + ').');
    const up = UrlFetchApp.fetch(loc, { method: 'put', payload: blob, contentType: blob.getContentType(), headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true });
    if (up.getResponseCode() >= 300) throw new Error('Could not convert the PPT (' + up.getResponseCode() + ').');
    const tmp = JSON.parse(up.getContentText()).id;
    try {
      const ex = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + tmp + '/export?mimeType=application/pdf', { headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true });
      if (ex.getResponseCode() >= 300) throw new Error('Could not convert the PPT to PDF (' + ex.getResponseCode() + ').');
      pdf = DriveApp.getFolderById(fileId_(r['Team folder'])).createFile(ex.getBlob().setName(r['Team ID'] + '_' + fileSafe_(r['Team name']) + '_view.pdf'));
    } finally { try { DriveApp.getFileById(tmp).setTrashed(true); } catch (e) { /* ignore */ } }
  }
  setCell_(SH.REG, REG_HEADERS, r._row, 'PPT view (PDF)', pdf.getId() + '|' + srcId);
  return pdf;
}
function pdfOut_(r) {
  const f = pdfView_(r); const bytes = f.getBlob().getBytes();
  if (bytes.length > 25 * 1048576) return { ok: false, error: 'The PDF is too large to show here.' };
  return { ok: true, teamId: r['Team ID'], name: f.getName(), data: Utilities.base64Encode(bytes) };
}
const VIEWS_SH = 'Jury views';
function viewsSheet_() { let sh = sheet_(VIEWS_SH); if (!sh) { sh = ss_().insertSheet(VIEWS_SH); sh.getRange(1, 1, 1, 4).setValues([['At', 'Judge', 'Round', 'Team ID']]).setFontWeight('bold'); sh.setFrozenRows(1); } return sh; }
function viewedBy_(username, round) {
  const sh = viewsSheet_(); const out = {}; if (sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().forEach((v) => { if ((!username || v[1] === username) && (!round || v[2] === round)) out[v[3]] = (out[v[3]] || 0) + 1; });
  return out;
}
function judgePpt_(b) {
  const j = judge_(b.token); const round = roundOk_(b.round) ? b.round : 'round1';
  if (j.rounds.indexOf(round) < 0) return { ok: false, error: 'You do not have access to this round.' };
  if (assigned_(j.username, round).indexOf(String(b.teamId)) < 0) return { ok: false, error: 'This team is not assigned to you.' };
  const r = regs_().find((x) => x['Team ID'] === String(b.teamId)); if (!r) return { ok: false, error: 'Team not found.' };
  const out = pdfOut_(r);
  if (out.ok) viewsSheet_().appendRow([new Date(), j.username, round, r['Team ID']]);
  return out;
}
/** Admin: make the PDFs ahead (about 4 minutes per call); call again until left = 0. */
function preparePdfs_() {
  const t0 = now_(); let made = 0, failed = 0; const errors = [];
  const todo = regs_().filter((r) => fileId_(r['PPT link']) && String(r['PPT view (PDF)'] || '').split('|')[1] !== fileId_(r['PPT link']));
  for (let i = 0; i < todo.length; i++) {
    if (now_() - t0 > 240000) break;
    try { pdfView_(todo[i]); made++; } catch (e) { failed++; errors.push(todo[i]['Team ID'] + ': ' + e.message); }
  }
  const left = regs_().filter((r) => fileId_(r['PPT link']) && String(r['PPT view (PDF)'] || '').split('|')[1] !== fileId_(r['PPT link'])).length;
  return { ok: true, made, failed, left, errors: errors.slice(0, 10) };
}

/* ---------- help desk: ID cards of shortlisted teams (view only), OK / upload again */
const idChecks_ = (r) => { try { return JSON.parse(r['ID check (JSON)'] || '{}') || {}; } catch (e) { return {}; } };
function idResubmitList_(r) { const c = idChecks_(r); return members_(r).filter((m) => (c['M' + m.index] || {}).state === 'resubmit').map((m) => ({ index: m.index, name: m.name, roll: m.roll, note: c['M' + m.index].note || '' })); }
function idListHtml_(r) { const l = idResubmitList_(r); return l.length ? '<ul>' + l.map((m) => '<li><b>' + esc_(m.name) + '</b> (' + esc_(m.roll) + ')' + (m.note ? ' — ' + esc_(m.note) : '') + '</li>').join('') + '</ul>' : '<p>(no ID card is marked)</p>'; }
function idResubmitTo_(r) { const l = idResubmitList_(r).map((m) => m.index); const out = members_(r).filter((m) => l.indexOf(m.index) >= 0 || m.index === 1).map((m) => m.email).filter((e) => /@/.test(e)); return out.filter((e, i) => out.indexOf(e) === i); }
function viewer_(token) {
  const u = CacheService.getScriptCache().get('vtok_' + String(token || ''));
  const v = u && viewers_().find((x) => x.username === u && x.active !== false);
  if (!v) { const e = new Error('Session expired. Please log in again.'); throw e; }
  return v;
}
function fileOut_(url, maxMb) {
  const id = fileId_(url); if (!id) return { ok: false, error: 'No file.' };
  const f = DriveApp.getFileById(id); const bl = f.getBlob(); const bytes = bl.getBytes();
  if (bytes.length > (maxMb || 8) * 1048576) return { ok: false, error: 'The file is too large to show here.' };
  return { ok: true, name: f.getName(), mime: bl.getContentType(), data: Utilities.base64Encode(bytes) };
}
function viewerIdCard_(b) {
  let v; try { v = viewer_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  const r = regs_().find((x) => x['Team ID'] === String(b.teamId)); if (!r) return { ok: false, error: 'Team not found.' };
  const m = members_(r).find((x) => x.index === Number(b.index)); if (!m) return { ok: false, error: 'Member not found.' };
  return fileOut_(m.idCard, 8);
}
function viewerIdMark_(b) {
  let v; try { v = viewer_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  if (!truthy_(settings_().idCheckEnabled)) return { ok: false, error: 'ID card checking is not turned on by the admin yet.' };
  const r = regs_().find((x) => x['Team ID'] === String(b.teamId)); if (!r) return { ok: false, error: 'Team not found.' };
  if (r['Status'] !== 'Shortlisted') return { ok: false, error: 'Only shortlisted teams are checked.' };
  const m = members_(r).find((x) => x.index === Number(b.index)); if (!m) return { ok: false, error: 'Member not found.' };
  const c = idChecks_(r); const state = b.state === 'ok' ? 'ok' : b.state === 'resubmit' ? 'resubmit' : '';
  if (!state) delete c['M' + m.index];
  else c['M' + m.index] = { state, note: clean_(b.note, 200), by: v.name, at: new Date().toISOString() };
  setCell_(SH.REG, REG_HEADERS, r._row, 'ID check (JSON)', JSON.stringify(c));
  return { ok: true, idCheck: c };
}
/** Public: a member asked to upload the ID card again does it on the website (Team status). */
function reuploadId_(b) {
  const r = findTeam_(b.teamId, b.email); if (!r) return { ok: false, error: 'No team found with this Team ID and email.' };
  const c = idChecks_(r); const idx = Number(b.index); const m = members_(r).find((x) => x.index === idx);
  if (!m || (c['M' + idx] || {}).state !== 'resubmit') return { ok: false, error: 'This ID card is not asked to be uploaded again.' };
  const em = clean_(b.email, 120).toLowerCase(); if (em !== m.email.toLowerCase() && em !== (leaderEmail_(r)[0] || '')) return { ok: false, error: 'Use the email of this member or of the team leader.' };
  if (!b.file || !b.file.data) return { ok: false, error: 'Choose the photo of the ID card.' };
  let f; try { f = saveFile_(DriveApp.getFolderById(fileId_(r['Team folder'])), b.file, r['Team ID'] + '_ID_M' + idx + '_' + m.roll + '_again', ['jpg', 'jpeg', 'png', 'webp', 'pdf'], MAX_ID_MB); } catch (e) { return { ok: false, error: e.message }; }
  setCell_(SH.REG, REG_HEADERS, r._row, 'M' + idx + ' ID card', f.getUrl());
  c['M' + idx] = Object.assign({}, c['M' + idx], { state: 'resubmitted', at: new Date().toISOString() });
  setCell_(SH.REG, REG_HEADERS, r._row, 'ID check (JSON)', JSON.stringify(c));
  return { ok: true };
}
function adminFile_(b) {
  const r = regs_().find((x) => x['Team ID'] === String(b.teamId)); if (!r) return { ok: false, error: 'Team not found.' };
  if (b.what === 'ppt') return pdfOut_(r);
  if (b.what === 'pay') return fileOut_(payOf_(r).shot, 5);
  if (b.what === 'consent') return fileOut_((consentOf_(r)['M' + Number(b.index)] || {}).file, 8);
  const m = members_(r).find((x) => x.index === Number(b.index)); if (!m) return { ok: false, error: 'Member not found.' };
  return fileOut_(m.idCard, 8);
}

/* ---------- overview numbers for the admin dashboard */
function overview_() {
  const all = regs_(); const s = settings_(); const cfg = getConfig_();
  const norm = (b) => String(b || '').trim().toUpperCase() || '—';
  const by = (list) => { const o = {}; list.forEach((r) => members_(r).forEach((m) => { const k = norm(m.branch); o[k] = (o[k] || 0) + 1; })); return o; };
  const byYear = (list) => { const o = {}; list.forEach((r) => members_(r).forEach((m) => { const k = String(m.year || '—').trim() || '—'; o[k] = (o[k] || 0) + 1; })); return o; };
  const st = (x) => all.filter((r) => r['Status'] === x);
  const students = (list) => list.reduce((a, r) => a + members_(r).length, 0);
  const sl = st('Shortlisted'); const paid = all.filter(isPaid_);
  const statuses = {}; STATUSES.forEach((x) => { statuses[x] = { teams: st(x).length, students: students(st(x)) }; });
  { const mb = all.filter((r) => r['Status'] === 'Waitlisted' && payOf_(r).movedBack); statuses['Moved back'] = { teams: mb.length, students: students(mb) }; }
  // evaluation progress
  const judges = table_(SH.JURY, JURY_HEADERS); const scores = table_(SH.SCORES, SCORE_HEADERS); const asg = cfg.judgeAssign || {};
  const views = viewsSheet_().getLastRow() > 1 ? viewsSheet_().getRange(2, 1, viewsSheet_().getLastRow() - 1, 4).getValues() : [];
  const rounds = ['round1'].concat(EVENT_ROUNDS).map((rd) => {
    const per = judges.filter((j) => String(j['Rounds']).split(',').indexOf(rd) >= 0).map((j) => {
      const a = ((asg[j['Username']] || {})[rd] || []).map(String);
      const done = scores.filter((x) => x['Round'] === rd && x['Judge'] === j['Username'] && a.indexOf(String(x['Team ID'])) >= 0).length;
      const seen = {}; views.forEach((v) => { if (v[1] === j['Username'] && v[2] === rd) seen[v[3]] = 1; });
      return { judge: j['Name'], username: j['Username'], active: j['Active'] === true, assigned: a.length, scored: done, viewed: a.filter((t) => seen[t]).length };
    });
    const pool = rd === 'round1' ? all : sl;
    const scored = {}; scores.filter((x) => x['Round'] === rd).forEach((x) => { scored[x['Team ID']] = 1; });
    const assignedTeams = {}; Object.keys(asg).forEach((u) => ((asg[u] || {})[rd] || []).forEach((t) => { assignedTeams[t] = 1; }));
    return { round: rd, label: (criteria_()[rd] || {}).label || rd, teams: pool.length, assigned: pool.filter((r) => assignedTeams[r['Team ID']]).length,
      scored: pool.filter((r) => scored[r['Team ID']]).length, judges: per };
  });
  const pays = { paid: paid.length, paidStudents: students(paid), pending: all.filter((r) => payStateOf_(r) === 'pending').length, rejected: all.filter((r) => payStateOf_(r) === 'rejected').length,
    unpaidShortlisted: sl.filter((r) => !isPaid_(r) && payStateOf_(r) !== 'pending').length, checked: paid.filter((r) => payOf_(r).adminChecked).length,
    receipts: paid.filter((r) => String(r['Emailed']).indexOf('Receipt ✓') >= 0).length, amount: paid.reduce((a, r) => a + paidTotal_(r), 0), // money actually received: first payment + verified balance payments
    deadline: s.paymentClosesAt || '', deadlinePassed: now_() > ms_(s.paymentClosesAt, ms_('2026-12-25T23:59:59+05:30', 0)) };
  const reqs = {}; table_(SH.REQ, REQ_HEADERS).filter((q) => q['Status'] === 'Pending').forEach((q) => { reqs[q['Type']] = (reqs[q['Type']] || 0) + 1; });
  const ids = { ok: 0, resubmit: 0, resubmitted: 0, unchecked: 0 };
  sl.forEach((r) => { const c = idChecks_(r); members_(r).forEach((m) => { const x = (c['M' + m.index] || {}).state; ids[x || 'unchecked'] = (ids[x || 'unchecked'] || 0) + 1; }); });
  return { ok: true, at: new Date().toISOString(), teams: all.length, students: students(all), statuses,
    dept: { registered: by(all), shortlisted: by(sl), paid: by(paid) }, year: { registered: byYear(all), shortlisted: byYear(sl) },
    sizes: [2, 3, 4].map((n) => { const l = all.filter((r) => members_(r).length === n); return { size: n, teams: l.length, students: l.length * n,
      shortlisted: l.filter((r) => r['Status'] === 'Shortlisted').length,
      list: l.map((r) => ({ teamId: r['Team ID'], team: r['Team name'], problemId: r['Problem ID'], status: r['Status'] || 'Submitted', paid: isPaid_(r), leader: (members_(r)[0] || {}).name || '' })) }; }),
    rounds, pays, requests: reqs, ids, idCheckEnabled: truthy_(s.idCheckEnabled), consent: consentSummary_(), resultsPublished: !!s.resultsPublished };
}

/* ======================================================================== CONSENT FORMS (students of paid, shortlisted teams)
 * The admin writes the consent form text (Admin → Consent forms; placeholders are filled for each student). Every
 * student gets a personal PDF by email (sent by the admin after the preview), fills in on the website whether they are
 * a day scholar (parent signs) or a hosteller (hostel + room, the warden signs), the parent's name and mobile number,
 * and uploads the signed form. A consent team (logins made by the admin, /consent) checks each form, calls parents and
 * records the calls. Stored in the new column "Consent (JSON)": { M1: { type, parentName, relation, parentPhone, hostel,
 * room, file, uploadedAt, state: submitted | verified | redo, note, by, calls: [...], mailedAt }, ... }.
 */
const CONSENT_DEFAULT = {
  title: 'Parent / Guardian Consent Form',
  intro: 'SANKALP 2.0 — 24-hour Innovation Hackathon · 8 January 2027, 2:00 PM to 9 January 2027, 2:00 PM · MVGR College of Engineering (Autonomous), Vizianagaram',
  body: 'I, ______________________________ (name of parent / guardian), am the parent / guardian of {studentName}, Roll No. {roll}, {branch}, Year {year}, a student of MVGR College of Engineering (A).\n\nI give my consent for my ward to take part in SANKALP 2.0, a 24-hour hackathon held on the college campus from 8 January 2027, 2:00 PM to 9 January 2027, 2:00 PM, including the overnight stay on the campus. I understand that the college arranges food, a supervised stay with faculty, and separate rest rooms for women participants.\n\nI understand that my ward must follow the rules of the event and of the college, and must stay inside the event area during the 24 hours.',
  hostel: 'FOR HOSTELLERS ONLY: My ward stays in the college hostel ______________________, Room No. ________. The hostel warden is informed about the overnight stay.',
  parentSign: 'Signature of parent / guardian: ____________________   Name: ____________________   Mobile: ______________   Date: __________',
  wardenSign: 'For hostellers — Signature of hostel warden: ____________________   Name: ____________________   Date: __________',
  studentSign: 'Signature of student: ____________________   Date: __________',
  medical: 'Medicines and health: If my ward is taking any medicines or has any health condition, it is completely my responsibility as the parent / guardian to make sure my ward carries the medicines and takes them on time during the 24 hours. For any help during the event, my ward or I can contact the help desk team (numbers below).',
  parentContact: 'Parent / guardian mobile number (the organising team may call this number during the event): ______________________',
};
const consentOf_ = (r) => { try { return JSON.parse(r['Consent (JSON)'] || '{}') || {}; } catch (e) { return {}; } };
const consentText_ = () => Object.assign({}, CONSENT_DEFAULT, readConfigKey_('consentText') || {});
/** Small PNG logos for the consent PDF, read once from the website and kept for 6 hours (the PDF maker needs them inline). */
function pdfLogo_(name) {
  const c = CacheService.getScriptCache(); const k = 'pdflogo_' + name; const hit = c.get(k); if (hit) return hit === '-' ? '' : hit;
  let d = '';
  try { const res = UrlFetchApp.fetch(SITE_URL + '/logos/' + name, { muteHttpExceptions: true }); if (res.getResponseCode() === 200) d = 'data:image/png;base64,' + Utilities.base64Encode(res.getContent()); } catch (e) { d = ''; }
  try { c.put(k, d && d.length < 95000 ? d : '-', d ? 21600 : 600); } catch (e) { /* too big to keep */ }
  return d;
}
/** Help desk names and numbers for the consent form: the people and details the admin shows on the website. */
function helpdeskLines_() {
  const hd = getConfig_().helpdesk; if (!hd || hd.enabled === false || !Array.isArray(hd.people)) return [];
  const f = Object.assign({ role: true, phone: true }, hd.fields || {});
  return hd.people.filter((x) => x && x.name).slice(0, 8).map((x) => esc_(x.name) + (f.role && x.role ? ' (' + esc_(x.role) + ')' : '') + (f.phone && x.phone ? ' — <b>' + esc_(String(x.phone).replace(/^'/, '')) + '</b>' : ''));
}
function consentHtml_(r, m) {
  const t = consentText_(); const fill = (x) => esc_(x).replace(/\{(\w+)\}/g, (k, n) => esc_({ studentName: m.name, roll: m.roll, branch: m.branch, year: m.year, section: m.section, teamId: r['Team ID'], teamName: r['Team name'] }[n] || k)).replace(/\n/g, '<br>');
  const mv = pdfLogo_('mvgr-logo-pdf.png'), sk = pdfLogo_('sankalp-logo-pdf.png'); const hd = helpdeskLines_();
  return '<html><body style="font-family:Arial,sans-serif;font-size:11.5pt;line-height:1.5;color:#111;margin:30px">' +
    '<table style="width:100%;border-collapse:collapse"><tr>' +
    '<td style="width:22%;text-align:left;vertical-align:middle">' + (mv ? '<img src="' + mv + '" style="height:70px" alt="MVGR">' : '') + '</td>' +
    '<td style="text-align:center;vertical-align:middle;font-size:11pt"><b>' + esc_(COLLEGE) + '</b><br>Vizianagaram</td>' +
    '<td style="width:22%;text-align:right;vertical-align:middle">' + (sk ? '<img src="' + sk + '" style="height:70px" alt="SANKALP 2.0">' : '') + '</td></tr></table>' +
    '<h2 style="text-align:center;margin:10px 0 4px">' + esc_(t.title) + '</h2><div style="text-align:center;font-size:10pt;color:#333">' + esc_(t.intro) + '</div>' +
    '<table style="margin:14px 0;border-collapse:collapse;font-size:11pt" cellpadding="6" border="1"><tr><td>Student</td><td><b>' + esc_(m.name) + '</b></td><td>Roll No.</td><td><b>' + esc_(m.roll) + '</b></td></tr>' +
    '<tr><td>Branch / Year</td><td>' + esc_(m.branch) + ' · ' + esc_(m.year) + '</td><td>Team</td><td>' + esc_(r['Team ID']) + ' · ' + esc_(r['Team name']) + '</td></tr></table>' +
    '<p>' + fill(t.body) + '</p>' +
    (t.medical ? '<p style="border:1px solid #999;padding:8px;background:#f6f6f6">' + fill(t.medical) + '</p>' : '') +
    '<p style="border:1px solid #999;padding:8px">' + fill(t.hostel) + '</p>' +
    (t.parentContact ? '<p style="margin-top:14px">' + fill(t.parentContact) + '</p>' : '') +
    '<p style="margin-top:24px">' + fill(t.parentSign) + '</p><p style="margin-top:20px">' + fill(t.wardenSign) + '</p><p style="margin-top:20px">' + fill(t.studentSign) + '</p>' +
    (hd.length ? '<div style="margin-top:18px;border:1px solid #1B3A6B;border-radius:6px;padding:8px 10px;font-size:10pt"><b>SANKALP 2.0 help desk</b> (questions, health or any help during the event):<br>' + hd.join('<br>') + '</div>' : '') +
    '<p style="margin-top:16px;font-size:9pt;color:#555">Upload a photo or scan of this signed form on ' + SITE_URL + ' (Register → Team status → Consent form) and bring the paper form on 8 January.</p></body></html>';
}
function consentPdf_(r, m) { return Utilities.newBlob(consentHtml_(r, m), 'text/html', 'consent.html').getAs('application/pdf').setName('SANKALP2_Consent_' + m.roll + '.pdf'); }
const consentEligible_ = (r) => r['Status'] === 'Shortlisted' && isPaid_(r);
/** Setting hostelSingleUndertaking (default on): hostellers need no form of their own; the hostel in-charge signs one. */
const hostelSingle_ = () => { const v = settings_().hostelSingleUndertaking; return !(v === false || String(v) === 'false'); };
const undertakings_ = () => { const u = getConfig_().hostelUndertakings; return u && typeof u === 'object' ? u : {}; };
/** A student's consent is complete: own form verified, or a hosteller covered by the received undertaking of their hostel. */
const consentDone_ = (x) => x.state === 'verified' || (x.type === 'hostel' && !!(undertakings_()[x.hostelFor] || {}).received);
function consentPendingEmails_(r) { const c = consentOf_(r); return members_(r).filter((m) => ['submitted', 'verified', 'hostel'].indexOf((c['M' + m.index] || {}).state) < 0).map((m) => m.email).filter((e) => /@/.test(e)); }
/** One email per student, with the personal PDF attached (consentForm) or a reminder (consentReminder). */
function consentMail_(r, key, b) {
  if (!consentEligible_(r)) return false;
  const c = consentOf_(r); let any = false;
  members_(r).forEach((m) => {
    const st = (c['M' + m.index] || {}).state;
    if (key === 'consentReminder' && (st === 'submitted' || st === 'verified' || st === 'hostel')) return;
    if (!/@/.test(m.email)) return;
    const em = buildEmail_(key, r, { studentName: esc_(m.name), roll: esc_(m.roll) });
    const o = { to: m.email, subject: em.subject, name: 'SANKALP 2.0 — MVGRCE(A)', htmlBody: mailHtml_(em.title, em.inner) };
    if (key === 'consentForm') o.attachments = [consentPdf_(r, m)];
    if (MailApp.getRemainingDailyQuota() < 1) return;
    MailApp.sendEmail(o); any = true;
    c['M' + m.index] = Object.assign({}, c['M' + m.index], key === 'consentForm' ? { mailedAt: new Date().toISOString() } : { remindedAt: new Date().toISOString() });
  });
  setCell_(SH.REG, REG_HEADERS, r._row, 'Consent (JSON)', JSON.stringify(c));
  return any;
}
/** Website (Team status): the consent part for the member who logged in with their own email. */
function consentStatus_(r, email) {
  const m = members_(r).find((x) => x.email.toLowerCase() === email); if (!m) return null;
  const s = settings_(); if (!truthy_(s.consentEnabled)) return null;
  const x = consentOf_(r)['M' + m.index] || {};
  return { index: m.index, name: m.name, roll: m.roll, type: x.type || '', parentName: x.parentName || '', relation: x.relation || '', parentPhone: x.parentPhone || '', parentPhone2: x.parentPhone2 || '', parentEdit: truthy_(s.consentParentEdit), paid: isPaid_(r),
    hostel: x.hostel || '', room: x.room || '', hostelFor: x.hostelFor || '', state: x.state || '', note: x.state === 'redo' ? x.note || '' : '', uploadedAt: x.uploadedAt || '', due: s.consentDueAt || '',
    hostelSingle: hostelSingle_(), done: consentDone_(x) };
}
function consentFind_(b) {
  const r = findTeam_(b.teamId, b.email); if (!r) throw new Error('No team found with this Team ID and email.');
  if (!consentEligible_(r)) throw new Error('Consent forms are for students of shortlisted teams whose fee is paid.');
  if (!truthy_(settings_().consentEnabled)) throw new Error('Consent forms are not open yet.');
  const m = members_(r).find((x) => x.email.toLowerCase() === clean_(b.email, 120).toLowerCase());
  if (!m) throw new Error('Use your own email (each student submits their own consent form).');
  return { r, m };
}
function consentDownload_(b) { let f; try { f = consentFind_(b); } catch (e) { return { ok: false, error: e.message }; } const pdf = consentPdf_(f.r, f.m); return { ok: true, name: pdf.getName(), data: Utilities.base64Encode(pdf.getBytes()) }; }
function consentSubmit_(b) {
  let f; try { f = consentFind_(b); } catch (e) { return { ok: false, error: e.message }; }
  const { r, m } = f; const c = consentOf_(r); const cur = c['M' + m.index] || {};
  if (cur.state === 'verified') return { ok: false, error: 'Your consent form is already verified. Nothing more to do.' };
  const type = b.type === 'hostel' ? 'hostel' : b.type === 'day' ? 'day' : '';
  if (!type) return { ok: false, error: 'Choose day scholar or hosteller.' };
  const parentName = clean_(b.parentName, 80), relation = clean_(b.relation, 30), phone = clean_(b.parentPhone, 15).replace(/\D/g, '');
  if (!parentName || !relation) return { ok: false, error: 'Enter your parent’s / guardian’s name and relation.' };
  if (!/^[6-9]\d{9}$/.test(phone)) return { ok: false, error: 'Enter a valid 10-digit mobile number of your parent / guardian.' };
  const phone2 = clean_(b.parentPhone2, 15).replace(/\D/g, '');
  if (phone2 && !/^[6-9]\d{9}$/.test(phone2)) return { ok: false, error: 'The second parent / guardian number is not a valid 10-digit mobile number. Leave it empty if there is none.' };
  const hostel = clean_(b.hostel, 60), room = clean_(b.room, 20); const hostelFor = b.hostelFor === 'girls' ? 'girls' : b.hostelFor === 'boys' ? 'boys' : '';
  if (type === 'hostel' && (!hostel || !room || !hostelFor)) return { ok: false, error: 'Hostellers: choose boys or girls hostel and enter the hostel name and room number.' };
  // Hostellers are covered by ONE undertaking signed by the hostel in-charge (boys and girls separately), so their own form is optional.
  const single = type === 'hostel' && hostelSingle_();
  if (!single && (!b.file || !b.file.data)) return { ok: false, error: 'Upload a photo or scan of the signed consent form.' };
  let file = null;
  if (b.file && b.file.data) { try { file = saveFile_(DriveApp.getFolderById(fileId_(r['Team folder'])), b.file, r['Team ID'] + '_CONSENT_M' + m.index + '_' + m.roll, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], 5); } catch (e) { return { ok: false, error: e.message }; } }
  c['M' + m.index] = Object.assign({}, cur, { type, parentName, relation, parentPhone: phone, parentPhone2: phone2, hostel: type === 'hostel' ? hostel : '', room: type === 'hostel' ? room : '', hostelFor: type === 'hostel' ? hostelFor : '',
    file: file ? file.getUrl() : (single ? '' : cur.file || ''), uploadedAt: new Date().toISOString(), state: file ? 'submitted' : 'hostel', note: '' });
  setCell_(SH.REG, REG_HEADERS, r._row, 'Consent (JSON)', JSON.stringify(c));
  return { ok: true };
}
/** Student: correct the parent / guardian details after submitting (only while the admin allows it). The consent team sees that they changed. */
function consentParentEdit_(b) {
  let f; try { f = consentFind_(b); } catch (e) { return { ok: false, error: e.message }; }
  if (!truthy_(settings_().consentParentEdit)) return { ok: false, error: 'Changing parent details is not open now. Please contact the help desk.' };
  const { r, m } = f; const c = consentOf_(r); const x = c['M' + m.index] || {};
  if (!x.type) return { ok: false, error: 'Submit your consent form first.' };
  const parentName = clean_(b.parentName, 80), relation = clean_(b.relation, 30), phone = clean_(b.parentPhone, 15).replace(/\D/g, ''), phone2 = clean_(b.parentPhone2, 15).replace(/\D/g, '');
  if (!parentName || !relation) return { ok: false, error: 'Enter your parent’s / guardian’s name and relation.' };
  if (!/^[6-9]\d{9}$/.test(phone)) return { ok: false, error: 'Enter a valid 10-digit mobile number of your parent / guardian.' };
  if (phone2 && !/^[6-9]\d{9}$/.test(phone2)) return { ok: false, error: 'The second number is not a valid 10-digit mobile number.' };
  x.history = (x.history || []).concat([{ at: new Date().toISOString(), parentName: x.parentName, relation: x.relation, parentPhone: x.parentPhone, parentPhone2: x.parentPhone2 || '' }]).slice(-10);
  Object.assign(x, { parentName, relation, parentPhone: phone, parentPhone2: phone2, parentEditedAt: new Date().toISOString() });
  c['M' + m.index] = x; setCell_(SH.REG, REG_HEADERS, r._row, 'Consent (JSON)', JSON.stringify(c));
  return { ok: true };
}
function consentSummary_() {
  const o = { students: 0, mailed: 0, submitted: 0, verified: 0, redo: 0, notYet: 0, hostel: 0, day: 0, called: 0, boys: 0, girls: 0, covered: 0, done: 0 };
  regs_().filter(consentEligible_).forEach((r) => { const c = consentOf_(r); members_(r).forEach((m) => { const x = c['M' + m.index] || {}; o.students++;
    if (x.mailedAt) o.mailed++; if (x.state === 'submitted') o.submitted++; else if (x.state === 'verified') o.verified++; else if (x.state === 'redo') o.redo++; else if (x.state === 'hostel') o.covered++; else o.notYet++;
    if (x.type === 'hostel') o.hostel++; if (x.type === 'day') o.day++; if (x.hostelFor === 'boys') o.boys++; if (x.hostelFor === 'girls') o.girls++; if ((x.calls || []).length) o.called++; if (consentDone_(x)) o.done++; }); });
  return o;
}
/* consent team logins (admin makes them; /consent) */
const ctUsers_ = () => (getConfig_().consentTeam || []);
function ctUser_(token) {
  const u = CacheService.getScriptCache().get('ctok_' + String(token || ''));
  const v = u && ctUsers_().find((x) => x.username === u && x.active !== false);
  if (!v) throw new Error('Session expired. Please log in again.');
  return v;
}
function ctLogin_(b) {
  const c = CacheService.getScriptCache(); const fails = Number(c.get('cfails') || 0);
  if (fails >= 20) return { ok: false, error: 'Too many attempts. Try again in 10 minutes.' };
  const v = ctUsers_().find((x) => x.username === String(b.username || '').trim().toLowerCase() && x.active !== false);
  if (!v || hash_(v.salt, String(b.password || '')) !== v.hash) { c.put('cfails', String(fails + 1), 600); Utilities.sleep(700); return { ok: false, error: 'Wrong username or password, or access removed.' }; }
  const token = Utilities.getUuid(); c.put('ctok_' + token, v.username, 10 * 3600);
  return { ok: true, token, name: v.name };
}
function consentList_() {
  const rows = [];
  regs_().filter(consentEligible_).forEach((r) => { const c = consentOf_(r); members_(r).forEach((m) => { const x = c['M' + m.index] || {};
    rows.push({ teamId: r['Team ID'], team: r['Team name'], index: m.index, name: m.name, roll: m.roll, branch: m.branch, year: m.year, phone: m.phone.replace(/^'/, ''), email: m.email,
      type: x.type || '', parentName: x.parentName || '', relation: x.relation || '', parentPhone: String(x.parentPhone || '').replace(/^'/, ''), parentPhone2: String(x.parentPhone2 || ''), parentEditedAt: x.parentEditedAt || '', hostel: x.hostel || '', room: x.room || '',
      hostelFor: x.hostelFor || '', state: x.state || '', note: x.note || '', by: x.by || '', uploadedAt: x.uploadedAt || '', mailedAt: x.mailedAt || '', remindedAt: x.remindedAt || '', hasFile: !!x.file, calls: x.calls || [], done: consentDone_(x) }); }); });
  return { ok: true, rows, summary: consentSummary_(), due: settings_().consentDueAt || '', undertakings: undertakings_(), hostelSingle: hostelSingle_() };
}
function consentData_(b) { let v; try { v = ctUser_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; } return Object.assign(consentList_(), { name: v.name }); }
/** Consent team or admin: verify / ask again / log a call to the parent. */
function consentUpdate_(b, who) {
  const r = regs_().find((x) => x['Team ID'] === String(b.teamId)); if (!r || !consentEligible_(r)) return { ok: false, error: 'Team not found.' };
  const m = members_(r).find((x) => x.index === Number(b.index)); if (!m) return { ok: false, error: 'Student not found.' };
  const c = consentOf_(r); const x = c['M' + m.index] || {};
  if (b.op === 'verify') { if (!x.file) return { ok: false, error: 'No form uploaded yet.' }; x.state = 'verified'; x.by = who; x.verifiedAt = new Date().toISOString(); x.note = ''; }
  else if (b.op === 'redo') { const n = clean_(b.note, 200); if (!n) return { ok: false, error: 'Write the reason for rejecting, so the student knows what to correct.' }; x.state = 'redo'; x.note = n; x.by = who; x.rejectedAt = new Date().toISOString(); }
  else if (b.op === 'call') { x.calls = (x.calls || []).concat([{ at: new Date().toISOString(), by: who, reached: !!b.reached, note: clean_(b.note, 200) }]).slice(-20); }
  else return { ok: false, error: 'Unknown action.' };
  c['M' + m.index] = x; setCell_(SH.REG, REG_HEADERS, r._row, 'Consent (JSON)', JSON.stringify(c));
  return { ok: true };
}
function consentFile_(b) {
  let v; try { v = ctUser_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  const r = regs_().find((x) => x['Team ID'] === String(b.teamId)); if (!r) return { ok: false, error: 'Team not found.' };
  return fileOut_((consentOf_(r)['M' + Number(b.index)] || {}).file, 8);
}

/* ======================================================================== STUDENT CREW (organisers, coordinators, volunteers) — /crew
 * Everyone in the student levels of the Team tab (Admin → Team & faculty) with a roll number can log in at /crew.
 * Username = roll number. Password = roll number, unless the admin sets another one (Admin → Crew & duties). Each person
 * sees their own duty, place and shift for the hackathon (set by the admin) and the list of all student organisers,
 * coordinators and volunteers (name, roll number, department, phone) — view only, no photos.
 */
const STUDENT_LEVELS = ['student-organisers', 'student-coordinators', 'volunteers'];
function crewList_() {
  const groups = getConfig_().team || []; const out = [];
  groups.forEach((g) => { if (g.removed) return; const st = g.tier === 'students' || STUDENT_LEVELS.indexOf(g.id) >= 0; if (!st) return;
    (g.members || []).forEach((m) => { const roll = String(m.roll || '').trim().toUpperCase().replace(/\s+/g, ''); if (!roll || !m.name) return;
      out.push({ roll, name: m.name, dept: m.dept || '', phone: String(m.phone || '').replace(/^'/, ''), level: g.title || g.id, role: m.role || '', func: m.func || '', email: String(m.email || '').trim().toLowerCase() }); }); });
  return out;
}
const crewAuth_ = () => (getConfig_().crewAuth || {});
const crewDuty_ = () => (getConfig_().crewDuty || {});
function crewLogin_(b) {
  const c = CacheService.getScriptCache(); const fails = Number(c.get('crfails') || 0);
  if (fails >= 40) return { ok: false, error: 'Too many attempts. Try again in 10 minutes.' };
  if (!truthy_(settings_().crewEnabled)) return { ok: false, error: 'The crew dashboard is not open yet.' };
  const roll = clean_(b.username, 20).toUpperCase().replace(/\s+/g, ''); const pw = String(b.password || '');
  const me = crewList_().find((x) => x.roll === roll); const a = crewAuth_()[roll];
  const ok = me && (a && a.hash ? hash_(a.salt, pw) === a.hash : pw.toUpperCase() === roll) && !(a && a.blocked);
  if (!ok) { c.put('crfails', String(fails + 1), 600); Utilities.sleep(700); return { ok: false, error: 'Wrong roll number or password.' }; }
  const token = Utilities.getUuid(); c.put('crtok_' + token, roll, 12 * 3600);
  return { ok: true, token, name: me.name };
}
function crewData_(b) {
  const roll = CacheService.getScriptCache().get('crtok_' + String(b.token || ''));
  const all = crewList_(); const me = roll && all.find((x) => x.roll === roll);
  if (!me || (crewAuth_()[roll] || {}).blocked) return { ok: false, error: 'Session expired. Please log in again.', expired: true };
  const d = crewDuty_(); const s = settings_();
  const teams = truthy_(s.crewTeams) || truthy_(s.venueCrew) ? crewTeams_() : null;
  const parents = crewParents_((d[roll] || {}).calls);
  return { ok: true, me: Object.assign({}, me, { duty: d[roll] || {} }), notice: s.crewNotice || '', teams, moves: truthy_(s.movesCrew) ? movesList_(false) : null, parents, consent: crewConsentStatus_(roll), labs: truthy_(s.venueCrew) ? venueLabs_() : null, people: all.map((x) => ({ roll: x.roll, name: x.name, dept: x.dept, phone: x.phone, level: x.level, duty: (d[x.roll] || {}).duty || '', place: (d[x.roll] || {}).place || '' })) };
}
function crewAdmin_() { const a = crewAuth_(); return { ok: true, people: crewList_().map((x) => Object.assign({}, x, { custom: !!(a[x.roll] && a[x.roll].hash), blocked: !!(a[x.roll] && a[x.roll].blocked) })), duty: crewDuty_() }; }
function crewSetAuth_(b) {
  const roll = clean_(b.roll, 20).toUpperCase(); const a = crewAuth_(); a[roll] = a[roll] || {};
  if (b.reset) delete a[roll].hash, delete a[roll].salt;
  if (b.password) { if (String(b.password).length < 6) return { ok: false, error: 'Password: at least 6 characters.' }; a[roll].salt = Utilities.getUuid().slice(0, 8); a[roll].hash = hash_(a[roll].salt, String(b.password)); }
  if (typeof b.blocked === 'boolean') a[roll].blocked = b.blocked;
  setConfigKey_('crewAuth', a); return { ok: true };
}

/* ======================================================================== VENUES, FACULTY COORDINATORS, CREW CONSENT (Update 40)
 * Venues: the admin keeps a list of labs with the number of students each can hold (config "venues", private) and puts
 * every shortlisted team in a lab (by hand, or with auto-distribute in the admin panel, then Save). Teams are never split.
 * The help desk (/desk) and the student crew (/crew) see the lab of each team only when the admin turns it on.
 * Faculty coordinators: ONE login per department, made by the admin (config "facultyCo", passwords as salted hashes).
 * The admin also decides where each department's faculty stay (lab / place). At /faculty they see their place, the other
 * departments' places, the teams in their lab (if allowed), the student crew list (if allowed), and they check the consent
 * forms of the student crew of their department (dept "ALL" = every department).
 * Crew consent: every student organiser, coordinator and volunteer downloads their form at /crew, fills in parent details
 * and uploads the signed form (config "crewConsent", files in a private Drive folder). Faculty coordinators or the admin
 * verify it or ask for it again.
 */
const VENUE_DEFAULT_CAP = 80; const VENUE_TABLES = 20; const VENUE_SEATS = 4;
/** Labs: name, tables (default 20), seats per table (default 4), capacity = tables x seats. assign: teamId -> lab; tables: teamId -> table number in its lab. */
function venueCfg_() {
  const v = getConfig_().venues || {};
  const labs = Array.isArray(v.labs) && v.labs.length ? v.labs : DEFAULT_LABS.map((n) => ({ name: n, tables: VENUE_TABLES, seats: VENUE_SEATS, note: '' }));
  const assign = v.assign && typeof v.assign === 'object' ? v.assign : {};
  const tbl = v.tables && typeof v.tables === 'object' ? v.tables : {};
  return { labs: labs.map((l) => { const seats = Math.max(1, Math.min(12, Math.floor(Number(l.seats) || VENUE_SEATS)));
    const tables = Math.max(0, Math.min(200, Math.floor(Number(l.tables) || (Number(l.cap) ? Math.ceil(Number(l.cap) / seats) : VENUE_TABLES))));
    return { name: String(l.name || ''), tables, seats, cap: tables * seats, extra: Math.max(0, Math.min(tables, Math.floor(Number(l.extra) || 0))), note: String(l.note || '') }; }).filter((l) => l.name), assign, tables: tbl,
    tableTo: v.tableTo && typeof v.tableTo === 'object' ? v.tableTo : {}, span: v.span === true };
}
/** Admin download of the confirmed teams (shortlisted and fee paid): every team with its members and contact details,
 * and the lab / table. Only the admin can call it; the file is made in the admin's browser (PDF or Excel). */
function teamsExport_() {
  const vc = venueCfg_();
  const teams = regs_().filter((r) => r['Status'] === 'Shortlisted' && isPaid_(r)).map((r) => ({
    teamId: String(r['Team ID']), team: String(r['Team name'] || ''), venue: placeLabel_(vc, String(r['Team ID'])),
    members: members_(r).map((m, i) => ({ name: m.name, roll: m.roll, dept: m.branch, year: m.year, section: m.section, phone: String(m.phone || '').replace(/^'/, ''), email: m.email, leader: i === 0 })) }));
  teams.sort((a, b) => a.teamId.localeCompare(b.teamId, undefined, { numeric: true }));
  return { ok: true, at: new Date().toISOString(), teams };
}
/** "Lab 3 · Table 07" style label of a team's place, or the lab alone when no table is given. */
const tableOf_ = (vc, id) => (vc.assign[id] && vc.tables[id] ? Number(vc.tables[id]) : 0);
/** Last table of a team that sits across two neighbouring tables (side by side), else 0. */
const tableToOf_ = (vc, id) => { const a = tableOf_(vc, id); const b = Number(vc.tableTo[id]) || 0; return a && b > a ? b : 0; };
const tableLabel_ = (a, b) => (!a ? '' : b > a ? 'Tables ' + String(a).padStart(2, '0') + '–' + String(b).padStart(2, '0') : 'Table ' + String(a).padStart(2, '0'));
const placeLabel_ = (vc, id) => (vc.assign[id] ? vc.assign[id] + (tableOf_(vc, id) ? ' · ' + tableLabel_(tableOf_(vc, id), tableToOf_(vc, id)) : '') : '');
/** Labs with how many teams and students are placed there (shortlisted teams only). */
/** Team status: the team's lab, shown only when the admin allows it AND every member's consent form is verified (hostellers: hostel undertaking received). */
function teamVenue_(r, s) {
  if (!truthy_(s.venueTeams)) return null;
  const bal = balanceDue_(r); if (bal > 0 && addedNames_(r).length) return { locked: true, balance: bal, names: addedNames_(r) }; // lab confirmed only after the balance fee of added members is paid
  const c = consentOf_(r); const ms = members_(r); const done = ms.filter((m) => consentDone_(c['M' + m.index] || {})).length;
  if (done < ms.length) return { locked: true, done, total: ms.length, waiting: ms.filter((m) => !consentDone_(c['M' + m.index] || {})).map((m) => m.name) };
  const v = venueCfg_(); const lab = v.assign[r['Team ID']] || '';
  if (!lab) return { locked: true, done, total: ms.length, waiting: [], notYet: true };
  return { lab, table: tableOf_(v, r['Team ID']) || null, tableTo: tableToOf_(v, r['Team ID']) || null, note: (v.labs.find((l) => l.name === lab) || {}).note || '' };
}
/** The team's lab if it may be shown: placed in a lab, every member's consent verified, no balance fee due. Else ''. */
function venueReleased_(r, vc) {
  vc = vc || venueCfg_(); const lab = vc.assign[r['Team ID']] || ''; if (!lab) return '';
  if (balanceDue_(r) > 0 && addedNames_(r).length) return '';
  const c = consentOf_(r); return members_(r).every((m) => consentDone_(c['M' + m.index] || {})) ? lab : '';
}
function venueLabs_() {
  const v = venueCfg_(); const sl = regs_().filter((r) => r['Status'] === 'Shortlisted');
  return v.labs.map((l) => { const t = sl.filter((r) => v.assign[r['Team ID']] === l.name);
    const used = {}; t.forEach((r) => { const n = tableOf_(v, r['Team ID']); if (n) used[n] = 1; });
    return { name: l.name, cap: l.cap, tables: l.tables, seats: l.seats, note: l.note, teams: t.length, students: t.reduce((a, r) => a + members_(r).length, 0), tablesUsed: Object.keys(used).length }; });
}
function venueAdmin_() {
  const v = venueCfg_();
  const teams = regs_().filter((r) => r['Status'] === 'Shortlisted').map((r) => ({ teamId: r['Team ID'], team: r['Team name'], size: members_(r).length, paid: isPaid_(r),
    rank: Number(r['Round 1 rank']) || null, score: r1Score_(r), lab: v.assign[r['Team ID']] || '', table: tableOf_(v, r['Team ID']) || 0, tableTo: tableToOf_(v, r['Team ID']),
    members: members_(r).map((m) => ({ name: m.name, roll: m.roll, branch: m.branch })) }))
    .sort((a, b) => (a.rank || 1e9) - (b.rank || 1e9) || String(a.teamId).localeCompare(String(b.teamId)));
  const fac = (getConfig_().facultyCo || []).map((x) => ({ username: x.username, name: x.name, dept: x.dept || 'ALL', place: x.place || '', active: x.active !== false }));
  return { ok: true, labs: v.labs, span: v.span, teams, faculty: fac, summary: venueLabs_() };
}
function venueSave_(b) {
  const labs = []; const seen = {};
  (Array.isArray(b.labs) ? b.labs : []).forEach((l) => { const name = clean_(l && l.name, 60); if (!name || seen[name.toLowerCase()]) return; seen[name.toLowerCase()] = 1;
    const seats = Math.max(1, Math.min(12, Math.floor(Number(l.seats) || VENUE_SEATS))); const tables = Math.max(0, Math.min(200, l.tables != null && l.tables !== '' ? Math.floor(Number(l.tables) || 0) : Math.ceil((Number(l.cap) || 0) / seats)));
    labs.push({ name, tables, seats, cap: tables * seats, extra: Math.max(0, Math.min(tables, Math.floor(Number(l.extra) || 0))), note: clean_(l.note, 120) }); });
  if (!labs.length) return { ok: false, error: 'Add at least one lab.' };
  const ids = {}; regs_().forEach((r) => { if (r['Status'] === 'Shortlisted') ids[r['Team ID']] = members_(r).length; });
  const names = labs.map((l) => l.name); const assign = {};
  Object.keys(b.assign || {}).forEach((t) => { const l = String(b.assign[t] || ''); if (ids[t] != null && names.indexOf(l) >= 0) assign[t] = l; });
  const tables = {}; const tableTo = {}; const seatsAt = {}; const crowded = [];
  Object.keys(b.tables || {}).forEach((t) => { if (!assign[t]) return; const lab = labs.find((l) => l.name === assign[t]); const n = Math.floor(Number(b.tables[t]) || 0);
    if (!lab || n < 1 || n > lab.tables) return; tables[t] = n;
    const m = Math.floor(Number((b.tableTo || {})[t]) || 0); const to = m > n && m <= lab.tables ? m : n; if (to > n) tableTo[t] = to;
    (seatsAt[lab.name] = seatsAt[lab.name] || []).push([n, to, ids[t]]); });
  // tables joined by a team sitting across them form one block; a block must not have more students than its seats
  Object.keys(seatsAt).forEach((name) => { const lab = labs.find((l) => l.name === name); const iv = seatsAt[name].slice().sort((x, y) => x[0] - y[0]);
    const R = lab.tables - lab.extra; const onAdded = {}; iv.forEach(([x, y, n]) => { if (y > R && x > R) onAdded[x] = (onAdded[x] || 0) + 1; });
    Object.keys(onAdded).forEach((k) => { if (onAdded[k] > 1) crowded.push(name + ' · Table ' + k + ' (added table: more than one team)'); });
    let a = 0, b = -1, sum = 0; const flush = () => { if (b >= a && sum > (b - a + 1) * lab.seats) crowded.push(name + ' · Table ' + a + (b > a ? '–' + b : '') + ' (' + sum + '/' + (b - a + 1) * lab.seats + ')'); };
    iv.forEach(([x, y, n]) => { if (x > b) { flush(); a = x; b = y; sum = n; } else { b = Math.max(b, y); sum += n; } }); flush(); });
  setConfigKey_('venues', { labs, assign, tables, tableTo, span: b.span === true });
  const over = labs.map((l) => ({ name: l.name, cap: l.cap, students: Object.keys(assign).filter((t) => assign[t] === l.name).reduce((a, t) => a + ids[t], 0) })).filter((x) => x.students > x.cap);
  return { ok: true, placed: Object.keys(assign).length, tabled: Object.keys(tables).length, over, crowded };
}

/* ---------- faculty coordinators (/faculty) */
const facUsers_ = () => (getConfig_().facultyCo || []);
function facUser_(token) {
  const u = CacheService.getScriptCache().get('fctok_' + String(token || ''));
  const v = u && facUsers_().find((x) => x.username === u && x.active !== false);
  if (!v || !truthy_(settings_().facultyEnabled)) throw new Error('Session expired. Please log in again.');
  return v;
}
function facLogin_(b) {
  const c = CacheService.getScriptCache(); const fails = Number(c.get('ffails') || 0);
  if (fails >= 20) return { ok: false, error: 'Too many attempts. Try again in 10 minutes.' };
  if (!truthy_(settings_().facultyEnabled)) return { ok: false, error: 'The faculty coordinator dashboard is not open yet.' };
  const v = facUsers_().find((x) => x.username === String(b.username || '').trim().toLowerCase() && x.active !== false);
  if (!v || !v.hash || hash_(v.salt, String(b.password || '')) !== v.hash) { c.put('ffails', String(fails + 1), 600); Utilities.sleep(700); return { ok: false, error: 'Wrong username or password, or access removed.' }; }
  const token = Utilities.getUuid(); c.put('fctok_' + token, v.username, 12 * 3600);
  return { ok: true, token, name: v.name };
}
const facInScope_ = (v, dept) => { const d = String(v.dept || 'ALL').toUpperCase(); return d === 'ALL' || d.split(/[,/ ]+/).filter(Boolean).indexOf(String(dept || '').toUpperCase()) >= 0; };
function facData_(b) {
  let v; try { v = facUser_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  const s = settings_(); const vc = venueCfg_(); const duty = crewDuty_();
  const me = { name: v.name, dept: v.dept || 'ALL', people: v.people || '', place: v.place || '', members: v.members || [] };
  const others = facUsers_().filter((x) => x.active !== false).map((x) => ({ name: x.name, dept: x.dept || 'ALL', people: x.people || '', place: x.place || '', members: (x.members || []).map((m) => ({ name: m.name, venue: m.venue, slots: m.slots })) }));
  let teams = null;
  if (truthy_(s.facultyTeams)) {
    teams = regs_().filter((r) => r['Status'] === 'Shortlisted' && (String(me.dept).toUpperCase() === 'ALL' || (!!me.place && vc.assign[r['Team ID']] === me.place)))
      .map((r) => ({ teamId: r['Team ID'], team: r['Team name'], size: members_(r).length, paid: isPaid_(r), lab: vc.assign[r['Team ID']] || '', table: tableOf_(vc, r['Team ID']) || 0, tableTo: tableToOf_(vc, r['Team ID']), members: members_(r).map((m) => ({ name: m.name, branch: m.branch, year: m.year, change: m.change || '' })) }))
      .sort((a, b2) => String(a.lab).localeCompare(String(b2.lab)) || (a.table || 999) - (b2.table || 999) || String(a.teamId).localeCompare(String(b2.teamId)));
  }
  const crew = truthy_(s.facultyCrew) ? crewList_().map((x) => ({ roll: x.roll, name: x.name, dept: x.dept, phone: x.phone, level: x.level, duty: (duty[x.roll] || {}).duty || '', place: (duty[x.roll] || {}).place || '' })) : null;
  return { ok: true, me, faculty: others, notice: s.facultyNotice || '', teams, crew, labs: venueLabs_(), consent: crewConsentRows_().filter((x) => x.stay && facInScope_(v, x.dept)) };
}
function facConsentUpdate_(b) {
  let v; try { v = facUser_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  const p = crewList_().find((x) => x.roll === clean_(b.roll, 20).toUpperCase()); if (!p) return { ok: false, error: 'Student not found.' };
  if (!facInScope_(v, p.dept)) return { ok: false, error: 'This student is not in your department.' };
  if (!crewStay_()[p.roll]) return { ok: false, error: 'This student is not in the 24-hour stay list.' };
  return { ok: false, error: 'Please sign the student’s paper form. The organisers check the uploaded forms and confirm.' };
}
/** Faculty coordinator: filled-in consent forms of the ticked crew members of their department (all, or the given rolls). */
function facConsentForms_(b) {
  let v; try { v = facUser_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  const stay = crewStay_(); const want = Array.isArray(b.rolls) ? b.rolls.map(String) : null;
  return crewFormsPdf_(crewList_().filter((p) => stay[p.roll] && facInScope_(v, p.dept) && (!want || want.indexOf(p.roll) >= 0)), v.dept || 'All');
}
function facConsentFile_(b) {
  let v; try { v = facUser_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  const p = crewList_().find((x) => x.roll === clean_(b.roll, 20).toUpperCase()); if (!p || !facInScope_(v, p.dept)) return { ok: false, error: 'Student not found.' };
  return fileOut_((crewConsentAll_()[p.roll] || {}).file, 8);
}

/* ---------- consent forms of the student crew */
const crewConsentAll_ = () => { const c = getConfig_().crewConsent; return c && typeof c === 'object' ? c : {}; };
/** Crew members who stay for the 24 hours (ticked by the admin). Only they need a consent form. Config "crewStay": { roll: true }. */
const crewStay_ = () => { const c = getConfig_().crewStay; return c && typeof c === 'object' ? c : {}; };
function crewStaySave_(b) {
  const known = {}; crewList_().forEach((p) => { known[p.roll] = 1; });
  const out = {}; Object.keys(b.stay || {}).forEach((k) => { const roll = clean_(k, 20).toUpperCase(); if (known[roll] && b.stay[k]) out[roll] = true; });
  setConfigKey_('crewStay', out); return { ok: true, count: Object.keys(out).length };
}
/* Emails to the crew members who stay for the 24 hours. Always previewed by the admin first (b.preview); nothing is sent
 * on its own. Form email: their own filled-in consent form as a PDF attachment. Confirmation email: after the admin
 * verifies the uploaded form. */
const crewRoleOf_ = (p) => String(p.func || p.role || p.level || 'student organiser');
const crewDue_ = () => { const t = Date.parse(settings_().crewConsentDueAt || ''); return isNaN(t) ? '5 January 2027' : Utilities.formatDate(new Date(t), 'Asia/Kolkata', 'd MMMM yyyy'); };
function crewFormMailBody_(p) {
  return '<p>Dear ' + esc_(p.name) + ',</p>' +
    '<p>You are part of the SANKALP 2.0 organising team as <b>' + esc_(crewRoleOf_(p)) + '</b>, and you will be staying on the campus for the full 24 hours of the hackathon on <b>8–9 January 2027</b>.</p>' +
    '<p>Your consent form is attached to this email, with your details already filled in. Please do the following:</p>' +
    '<ol><li>Get the form signed by your <b>parent / guardian</b>.</li><li>Get it signed by the <b>faculty coordinator of your department (' + esc_(p.dept) + ')</b>.</li>' +
    '<li>Upload a clear photo or scan of the signed form on the website: <a href="' + SITE_URL + '/crew">' + SITE_URL + '/crew</a> → log in with your roll number → <b>Consent form</b>.</li></ol>' +
    '<p>Please upload it on or before <b>' + crewDue_() + '</b>. Once the organisers check your form, you will get an email confirming your place in the 24-hour team.</p>' +
    '<p>Keep the original signed form with you on 8 January.</p><p>Regards,<br>SANKALP 2.0 Organising Team<br>MVGR College of Engineering (A)</p>';
}
function crewConfirmMailBody_(p) {
  return '<p>Dear ' + esc_(p.name) + ',</p>' +
    '<p>Your consent form has been checked and verified. Your place in the SANKALP 2.0 organising team as <b>' + esc_(crewRoleOf_(p)) + '</b> for the 24-hour hackathon on <b>8–9 January 2027</b> is <b>confirmed</b>.</p>' +
    '<p>Please report at the time given by your coordinator, with your college ID card and the original signed consent form.</p>' +
    '<p>Thank you for being part of the team. See you at SANKALP 2.0!</p><p>Regards,<br>SANKALP 2.0 Organising Team<br>MVGR College of Engineering (A)</p>';
}
const CREW_FORM_SUBJECT = 'SANKALP 2.0 — Consent form for the 24-hour stay · ';
const CREW_OK_SUBJECT = 'SANKALP 2.0 — Your place in the organising team is confirmed';
const crewFormPdf_ = (p) => Utilities.newBlob(crewConsentHtml_(p), 'text/html', 'form.html').getAs('application/pdf').setName('SANKALP2_Consent_Form_' + p.roll + '.pdf');
function crewFormMail_(b) {
  const all = crewConsentAll_(); const stay = crewStay_(); const want = Array.isArray(b.rolls) ? b.rolls.map(String) : null;
  const people = crewList_().filter((p) => stay[p.roll] && (!want || want.indexOf(p.roll) >= 0) && (b.again || !(all[p.roll] || {}).formMailedAt));
  const list = people.map((p) => ({ roll: p.roll, name: p.name, dept: p.dept, email: p.email, mailed: (all[p.roll] || {}).formMailedAt || '' }));
  if (b.preview) {
    const x = people.find((p) => p.roll === b.roll) || people.find((p) => p.email) || people[0];
    if (!x) return { ok: false, error: 'No ticked student is waiting for this email.' };
    return { ok: true, list, roll: x.roll, to: x.email || '(no email on file)', subject: CREW_FORM_SUBJECT + x.name, attachment: 'SANKALP2_Consent_Form_' + x.roll + '.pdf', html: mailHtml_('Consent form for the 24-hour stay', crewFormMailBody_(x)) };
  }
  let sent = 0, left = 0; const noEmail = [], failed = []; const t0 = Date.now();
  for (const p of people) {
    if (!p.email) { noEmail.push(p.name); continue; }
    if (Date.now() - t0 > 240000) { left++; continue; } // stays inside the 6-minute limit; press send again for the rest
    if (MailApp.getRemainingDailyQuota() < 1) { failed.push(p.name + ' (daily email limit)'); continue; }
    try {
      MailApp.sendEmail({ to: p.email, subject: CREW_FORM_SUBJECT + p.name, name: 'SANKALP 2.0 — MVGRCE(A)', htmlBody: mailHtml_('Consent form for the 24-hour stay', crewFormMailBody_(p)), attachments: [crewFormPdf_(p)] });
      all[p.roll] = Object.assign({}, all[p.roll] || {}, { formMailedAt: new Date().toISOString() }); sent++;
    } catch (e) { failed.push(p.name); }
  }
  setConfigKey_('crewConsent', all);
  return { ok: true, sent, noEmail, failed, left };
}
/* ======================================================================== GREETING EMAIL (Admin → Emails)
 * The admin writes their own message (with an optional picture) and ticks the groups: confirmed participants, the
 * student crew, and each level of the organising committee. Only people with an email address get it. Always
 * previewed first; sent in parts (each call stays inside the time limit) and never twice to the same address in one run.
 */
function greetPeople_() {
  const groups = [];
  const add = (id, title, list) => groups.push({ id, title, people: list });
  const part = [];
  regs_().filter((r) => r['Status'] === 'Shortlisted' && isPaid_(r)).forEach((r) => members_(r).forEach((m) => part.push({ name: m.name, email: String(m.email || '').trim().toLowerCase() })));
  add('participants', 'Confirmed participants (fee paid)', part);
  const crew = crewList_().map((p) => ({ name: p.name, email: p.email }));
  add('crew', 'Student crew (organisers, coordinators, volunteers)', crew);
  (getConfig_().team || []).forEach((g) => {
    if (g.removed || g.tier === 'students' || STUDENT_LEVELS.indexOf(g.id) >= 0) return;
    add('team:' + g.id, g.title || g.id, (g.members || []).filter((m) => m && m.name).map((m) => ({ name: String(m.name), email: String(m.email || '').trim().toLowerCase() })));
  });
  return groups;
}
function greetGroups_() {
  return { ok: true, quota: MailApp.getRemainingDailyQuota(), groups: greetPeople_().map((g) => ({ id: g.id, title: g.title, total: g.people.length, withEmail: g.people.filter((x) => /@/.test(x.email)).length })) };
}
/* Picture: sent inline (cid:greet) so it shows inside the email, and also attached so people can save it. */
function greetImage_(img) {
  if (!img || !img.data) return null;
  const type = /^image\/(png|jpeg|jpg|gif|webp)$/.test(String(img.type)) ? String(img.type) : 'image/jpeg';
  const bytes = Utilities.base64Decode(String(img.data).replace(/^data:[^,]*,/, ''));
  if (bytes.length > 5 * 1048576) throw new Error('The picture is larger than 5 MB.');
  return Utilities.newBlob(bytes, type, clean_(img.name, 80) || 'greeting.jpg');
}
function greetBody_(b, name, withImg) {
  const body = renderTpl_(clean_(b.body, 8000), { name: esc_(name || 'Friend') });
  return (withImg ? '<p style="margin:0 0 14px"><img src="cid:greet" alt="" style="width:100%;max-width:572px;border-radius:10px;display:block"></p>' : '') + body;
}
function greetSend_(b) {
  const subject = clean_(b.subject, 200); if (!subject) return { ok: false, error: 'Write the subject.' };
  if (!clean_(b.body, 8000)) return { ok: false, error: 'Write the message.' };
  const title = clean_(b.title, 100) || 'Greetings';
  const want = Array.isArray(b.groups) ? b.groups.map(String) : [];
  const seen = {}; const list = []; let noEmail = 0;
  greetPeople_().filter((g) => want.indexOf(g.id) >= 0).forEach((g) => g.people.forEach((x) => {
    if (!/@/.test(x.email)) { noEmail++; return; }
    if (seen[x.email]) return; seen[x.email] = 1; list.push(x); }));
  const test = clean_(b.testTo, 120).toLowerCase();
  if (b.preview) {
    const x = list[0] || { name: 'Friend', email: '' };
    return { ok: true, count: list.length, noEmail, quota: MailApp.getRemainingDailyQuota(), to: x.email, subject, html: mailHtml_(title, greetBody_(b, x.name, !!(b.image && b.image.data))).replace('cid:greet', 'about:blank') };
  }
  const blob = greetImage_(b.image);
  const one = (to, name) => {
    const o = { to, subject, name: 'SANKALP 2.0 — MVGRCE(A)', htmlBody: mailHtml_(title, greetBody_(b, name, !!blob)) };
    if (blob) { o.inlineImages = { greet: blob }; o.attachments = [blob]; }
    MailApp.sendEmail(o);
  };
  if (test) { if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(test)) return { ok: false, error: 'Enter a valid email for the test.' }; one(test, list[0] ? list[0].name : 'Friend'); return { ok: true, test: true }; }
  if (!list.length) return { ok: false, error: 'Nobody in the ticked groups has an email address.' };
  const runId = clean_(b.runId, 40); if (!runId) return { ok: false, error: 'Missing run id.' };
  const run0 = readConfigKey_('greetRun'); const run = run0 && run0.id === runId ? run0 : { id: runId, subject, at: new Date().toISOString(), sent: [] };
  const done = {}; run.sent.forEach((e) => { done[e] = 1; });
  const t0 = Date.now(); let sent = 0; const failed = [];
  for (const x of list) {
    if (done[x.email]) continue;
    if (Date.now() - t0 > 200000) break; // the next call carries on
    if (MailApp.getRemainingDailyQuota() < 1) { failed.push('daily email limit reached'); break; }
    try { one(x.email, x.name); run.sent.push(x.email); done[x.email] = 1; sent++; } catch (e) { failed.push(x.email); done[x.email] = 1; }
  }
  setConfigKey_('greetRun', run);
  const left = list.filter((x) => !done[x.email]).length;
  if (!left) { const log = readConfigKey_('greetLog') || []; log.unshift({ subject, at: new Date().toISOString(), sent: run.sent.length, groups: want }); setConfigKey_('greetLog', log.slice(0, 20)); }
  return { ok: true, sent, total: list.length, done: run.sent.length, left, failed, quota: MailApp.getRemainingDailyQuota() };
}

/** Admin verifies an uploaded form; with send: true the student also gets the confirmation email. */
function crewConfirm_(b) {
  const roll = clean_(b.roll, 20).toUpperCase(); const p = crewList_().find((x) => x.roll === roll);
  if (!p || !crewStay_()[roll]) return { ok: false, error: 'This student is not in the 24-hour stay list.' };
  const all = crewConsentAll_(); const x = all[roll] || {};
  if (!x.file) return { ok: false, error: 'No signed form uploaded yet.' };
  if (b.preview) return { ok: true, to: p.email || '(no email on file)', subject: CREW_OK_SUBJECT, html: mailHtml_('Place confirmed', crewConfirmMailBody_(p)) };
  x.state = 'verified'; x.by = 'Admin'; x.verifiedAt = new Date().toISOString(); x.note = '';
  let mailed = false;
  if (b.send && p.email) { mailed = mail_(p.email, CREW_OK_SUBJECT, 'Place confirmed', crewConfirmMailBody_(p)); if (mailed) x.confirmMailedAt = new Date().toISOString(); }
  all[roll] = x; setConfigKey_('crewConsent', all);
  return { ok: true, mailed, noEmail: !p.email };
}

/** One PDF with the filled-in consent form of every given crew member (one page each), made by the admin or a faculty coordinator. */
function crewFormsPdf_(people, label) {
  if (!people.length) return { ok: false, error: 'No ticked students here. Tick “Stays 24 h” for the students first.' };
  if (people.length > 120) return { ok: false, error: 'Too many forms at once. Choose a department.' };
  const pages = people.map((p) => crewConsentHtml_(p).replace(/^<html><body[^>]*>/, '').replace(/<\/body><\/html>$/, ''));
  const html = '<html><body style="font-family:Arial,sans-serif;font-size:11.5pt;line-height:1.5;color:#111;margin:30px">' +
    pages.map((x, i) => '<div' + (i < pages.length - 1 ? ' style="page-break-after:always"' : '') + '>' + x + '</div>').join('') + '</body></html>';
  const name = 'SANKALP2_Crew_Consent_Forms_' + String(label).replace(/[^\w]+/g, '_') + '.pdf';
  const pdf = Utilities.newBlob(html, 'text/html', 'forms.html').getAs('application/pdf').setName(name);
  return { ok: true, name, count: people.length, data: Utilities.base64Encode(pdf.getBytes()) };
}
const CREW_CONSENT_BODY = 'I, ______________________________ (name of parent / guardian), am the parent / guardian of {studentName}, Roll No. {roll}, {branch}, a student of MVGR College of Engineering (A).\n\nI give my consent for my ward to serve as {role} of SANKALP 2.0, the 24-hour hackathon held on the college campus from 8 January 2027, 2:00 PM to 9 January 2027, 2:00 PM, including the overnight stay on the campus for the duties given by the organisers. I understand that the college arranges food and a supervised stay with faculty coordinators, and separate rest rooms for women students.\n\nI understand that my ward must follow the instructions of the faculty coordinators and the rules of the college during the event.';
const crewConsentBody_ = () => String((readConfigKey_('crewConsentText') || {}).body || CREW_CONSENT_BODY);
function crewConsentStatus_(roll) {
  if (!truthy_(settings_().crewConsentEnabled) || !crewStay_()[roll]) return null;
  const x = crewConsentAll_()[roll] || {};
  return { type: x.type || '', parentName: x.parentName || '', relation: x.relation || '', parentPhone: x.parentPhone || '', hostel: x.hostel || '', room: x.room || '', hostelFor: x.hostelFor || '',
    state: x.state || '', note: x.state === 'redo' ? x.note || '' : '', uploadedAt: x.uploadedAt || '', due: settings_().crewConsentDueAt || '' };
}
function crewConsentRows_() {
  const all = crewConsentAll_(); const stay = crewStay_();
  return crewList_().map((p) => { const x = all[p.roll] || {};
    return { roll: p.roll, name: p.name, dept: p.dept, level: p.level, phone: p.phone, stay: !!stay[p.roll], email: p.email, formMailedAt: x.formMailedAt || '', confirmMailedAt: x.confirmMailedAt || '', type: x.type || '', parentName: x.parentName || '', relation: x.relation || '', parentPhone: String(x.parentPhone || ''),
      hostel: x.hostel || '', room: x.room || '', hostelFor: x.hostelFor || '', state: x.state || '', note: x.note || '', by: x.by || '', uploadedAt: x.uploadedAt || '', verifiedAt: x.verifiedAt || '', hasFile: !!x.file }; });
}
function crewConsentHtml_(p) {
  const t = consentText_(); const role = String(p.func || p.role || p.level || 'a student organiser');
  const fill = (x) => esc_(x).replace(/\{(\w+)\}/g, (k, n) => esc_({ studentName: p.name, roll: p.roll, branch: p.dept, role, year: '', section: '', teamId: '', teamName: '' }[n] || k)).replace(/\n/g, '<br>');
  const mv = pdfLogo_('mvgr-logo-pdf.png'), sk = pdfLogo_('sankalp-logo-pdf.png'); const hd = helpdeskLines_();
  return '<html><body style="font-family:Arial,sans-serif;font-size:11.5pt;line-height:1.5;color:#111;margin:30px">' +
    '<table style="width:100%;border-collapse:collapse"><tr>' +
    '<td style="width:22%;text-align:left;vertical-align:middle">' + (mv ? '<img src="' + mv + '" style="height:70px" alt="MVGR">' : '') + '</td>' +
    '<td style="text-align:center;vertical-align:middle;font-size:11pt"><b>' + esc_(COLLEGE) + '</b><br>Vizianagaram</td>' +
    '<td style="width:22%;text-align:right;vertical-align:middle">' + (sk ? '<img src="' + sk + '" style="height:70px" alt="SANKALP 2.0">' : '') + '</td></tr></table>' +
    '<h2 style="text-align:center;margin:10px 0 4px">' + esc_(t.title) + ' — Student Organising Team</h2><div style="text-align:center;font-size:10pt;color:#333">' + esc_(t.intro) + '</div>' +
    '<table style="margin:14px 0;border-collapse:collapse;font-size:11pt" cellpadding="6" border="1"><tr><td>Student</td><td><b>' + esc_(p.name) + '</b></td><td>Roll No.</td><td><b>' + esc_(p.roll) + '</b></td></tr>' +
    '<tr><td>Department</td><td>' + esc_(p.dept) + '</td><td>Role</td><td>' + esc_(role) + '</td></tr></table>' +
    '<p>' + fill(crewConsentBody_()) + '</p>' +
    (t.medical ? '<p style="border:1px solid #999;padding:8px;background:#f6f6f6">' + fill(t.medical) + '</p>' : '') +
    '<p style="border:1px solid #999;padding:8px">' + fill(t.hostel) + '</p>' +
    (t.parentContact ? '<p style="margin-top:14px">' + fill(t.parentContact) + '</p>' : '') +
    '<p style="margin-top:24px">' + fill(t.parentSign) + '</p><p style="margin-top:20px">' + fill(t.wardenSign) + '</p><p style="margin-top:20px">' + fill(t.studentSign) + '</p>' +
    '<p style="margin-top:20px">Signature of the faculty coordinator (' + esc_(p.dept || 'department') + '): ______________________ &nbsp; Name: ______________________ &nbsp; Date: __________</p>' +
    (hd.length ? '<div style="margin-top:18px;border:1px solid #1B3A6B;border-radius:6px;padding:8px 10px;font-size:10pt"><b>SANKALP 2.0 help desk</b>:<br>' + hd.join('<br>') + '</div>' : '') +
    '<p style="margin-top:16px;font-size:9pt;color:#555">Get this form signed by your parent / guardian and by the faculty coordinator of your department, then upload a clear photo or scan of the signed form at ' + SITE_URL + '/crew (log in → Consent form). The organisers check every form, and you get an email once your place in the 24-hour team is confirmed. Keep the original signed form with you on 8 January.</p></body></html>';
}
function crewMe_(b) {
  const roll = CacheService.getScriptCache().get('crtok_' + String(b.token || ''));
  const me = roll && crewList_().find((x) => x.roll === roll);
  if (!me || (crewAuth_()[roll] || {}).blocked) throw new Error('Session expired. Please log in again.');
  if (!truthy_(settings_().crewConsentEnabled)) throw new Error('Consent forms for the crew are not open yet.');
  return me;
}
function crewConsentDownload_(b) {
  let me; try { me = crewMe_(b); } catch (e) { return { ok: false, error: e.message, expired: /Session/.test(e.message) }; }
  return { ok: false, error: 'Your consent form is given by the faculty coordinator of your department (' + me.dept + ').' };
}
function crewConsentFolder_() {
  const p = P(); const id = p.getProperty('CREW_CONSENT_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* make again */ } }
  const f = DriveApp.createFolder('SANKALP 2.0 — Crew consent forms'); p.setProperty('CREW_CONSENT_FOLDER_ID', f.getId()); return f;
}
function crewConsentSubmit_(b) {
  let me; try { me = crewMe_(b); } catch (e) { return { ok: false, error: e.message, expired: /Session/.test(e.message) }; }
  const all = crewConsentAll_(); const cur = all[me.roll] || {};
  if (cur.state === 'verified') return { ok: false, error: 'Your consent form is already verified. Nothing more to do.' };
  const type = b.type === 'hostel' ? 'hostel' : b.type === 'day' ? 'day' : '';
  if (!type) return { ok: false, error: 'Choose day scholar or hosteller.' };
  const parentName = clean_(b.parentName, 80), relation = clean_(b.relation, 30), phone = clean_(b.parentPhone, 15).replace(/\D/g, '');
  if (!parentName || !relation) return { ok: false, error: 'Enter your parent’s / guardian’s name and relation.' };
  if (!/^[6-9]\d{9}$/.test(phone)) return { ok: false, error: 'Enter a valid 10-digit mobile number of your parent / guardian.' };
  const hostel = clean_(b.hostel, 60), room = clean_(b.room, 20); const hostelFor = b.hostelFor === 'girls' ? 'girls' : b.hostelFor === 'boys' ? 'boys' : '';
  if (type === 'hostel' && (!hostel || !room || !hostelFor)) return { ok: false, error: 'Hostellers: choose boys or girls hostel and enter the hostel name and room number.' };
  if (!crewStay_()[me.roll]) return { ok: false, error: 'You are not in the list of crew members staying for the 24 hours.' };
  if ((!b.file || !b.file.data) && (!cur.file || cur.state === 'redo')) return { ok: false, error: 'Upload a clear photo or scan of the form signed by your parent and your department’s faculty coordinator.' };
  let url = cur.file || '';
  if (b.file && b.file.data) { try { url = saveFile_(crewConsentFolder_(), b.file, 'CREW_CONSENT_' + me.roll, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], 5).getUrl(); } catch (e) { return { ok: false, error: e.message }; } }
  all[me.roll] = Object.assign({}, cur, { type, parentName, relation, parentPhone: phone, hostel: type === 'hostel' ? hostel : '', room: type === 'hostel' ? room : '', hostelFor: type === 'hostel' ? hostelFor : '',
    file: url, uploadedAt: b.file && b.file.data ? new Date().toISOString() : cur.uploadedAt || '',
    state: b.file && b.file.data ? 'submitted' : cur.state || '', note: b.file && b.file.data ? '' : cur.note || '' });
  setConfigKey_('crewConsent', all);
  return { ok: true };
}
/** Faculty coordinator or admin: verify the form or ask for it again. */
function crewConsentUpdate_(b, who) {
  const roll = clean_(b.roll, 20).toUpperCase(); const all = crewConsentAll_();
  if (!crewList_().some((p) => p.roll === roll)) return { ok: false, error: 'Student not found.' };
  const x = all[roll] || {}; const at = new Date().toISOString();
  // paper forms: "collected" = the signed form is received; "verified" = checked (with or without an uploaded photo)
  if (b.op === 'collect') { x.state = 'collected'; x.by = who; x.collectedAt = at; x.note = ''; }
  else if (b.op === 'verify') { x.state = 'verified'; x.by = who; x.verifiedAt = at; x.note = ''; }
  else if (b.op === 'reset') { x.state = x.file ? 'submitted' : ''; x.by = who; x.note = ''; }
  else if (b.op === 'redo') { if (!x.file) return { ok: false, error: 'No form uploaded yet.' }; x.state = 'redo'; x.by = who; x.note = clean_(b.note, 200) || 'Please upload a clear photo of the fully signed form.'; }
  else return { ok: false, error: 'Unknown action.' };
  all[roll] = x; setConfigKey_('crewConsent', all); return { ok: true };
}

/* ---------- logins made by the admin for other teams (kind: consentTeam). Passwords are stored only as salted hashes. */
const LOGIN_KINDS = ['consentTeam', 'facultyCo'];
/* Faculty of a department login, each with their own time slots (date + from/to) and venue, set by the admin. */
const facSlots_ = (a) => (Array.isArray(a) ? a : []).slice(0, 12).map((x) => ({
  date: /^\d{4}-\d{2}-\d{2}$/.test(String(x && x.date)) ? String(x.date) : '',
  from: /^\d{2}:\d{2}$/.test(String(x && x.from)) ? String(x.from) : '', to: /^\d{2}:\d{2}$/.test(String(x && x.to)) ? String(x.to) : '' })).filter((x) => x.date || x.from || x.to);
const facMembers_ = (a) => (Array.isArray(a) ? a : []).slice(0, 30).map((m) => ({ name: clean_(m && m.name, 80), venue: clean_(m && m.venue, 80), slots: facSlots_(m && m.slots) })).filter((m) => m.name);
function listLogins_(kind) { if (LOGIN_KINDS.indexOf(kind) < 0) return { ok: false, error: 'Unknown kind.' }; return { ok: true, users: (getConfig_()[kind] || []).map((v) => ({ username: v.username, name: v.name, active: v.active !== false, created: v.created, dept: v.dept || '', people: v.people || '', place: v.place || '', members: v.members || [] })) }; }
function saveLogin_(b) {
  if (LOGIN_KINDS.indexOf(b.kind) < 0) return { ok: false, error: 'Unknown kind.' };
  const u = clean_(b.username, 40).toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (u.length < 3) return { ok: false, error: 'Username: at least 3 letters or numbers.' };
  const list = getConfig_()[b.kind] || []; const ex = list.find((v) => v.username === u);
  if (!ex && String(b.password || '').length < 6) return { ok: false, error: 'Password: at least 6 characters.' };
  const v = ex || { username: u, created: new Date().toISOString() };
  v.name = clean_(b.name, 80) || v.name || u; v.active = b.active !== false;
  if (b.kind === 'facultyCo') {
    v.dept = clean_(b.dept, 30).toUpperCase() || v.dept || 'ALL'; v.place = clean_(b.place, 80);
    if (Array.isArray(b.members)) { v.members = facMembers_(b.members); v.people = v.members.map((m) => m.name).join(', '); } else v.people = clean_(b.people, 400);
  }
  if (b.password) { if (String(b.password).length < 6) return { ok: false, error: 'Password: at least 6 characters.' }; v.salt = Utilities.getUuid().slice(0, 8); v.hash = hash_(v.salt, String(b.password)); }
  if (!ex) list.push(v);
  setConfigKey_(b.kind, list); return { ok: true };
}
function deleteLogin_(b) { if (LOGIN_KINDS.indexOf(b.kind) < 0) return { ok: false, error: 'Unknown kind.' }; setConfigKey_(b.kind, (getConfig_()[b.kind] || []).filter((v) => v.username !== String(b.username))); return { ok: true }; }

/* ======================================================================== CERTIFICATES
 * Categories are kept in config "certs" (private) and can be changed or added by the admin (Admin → Certificates).
 * The certificate itself is drawn in the admin's browser (exactly what the preview shows), saved as a PDF in the Drive
 * folder "SANKALP 2.0 — Certificates", listed in the new tab "Certificates" and emailed only when the admin presses Send.
 * Every certificate has an ID and a public check page (SITE/verify?id=…) and the email has an "Add to LinkedIn" link.
 * Signatures: Principal and Director only (images uploaded by the admin, kept private, sent only to the admin panel).
 */
const CERT_SH = 'Certificates';
const CERT_HEADERS = ['Cert ID', 'Category', 'Name', 'Email', 'Roll no', 'Team ID', 'Title', 'Line', 'Issued at', 'File', 'Emailed at'];
const CERT_DEFAULTS = [
  { id: 'participation', code: 'P', title: 'Certificate of Participation', source: 'registered', design: 'classic', photo: false,
    body: 'This is to certify that {name} ({roll}, {branch}) of team {team} participated in Round 1 (online idea screening) of SANKALP 2.0, the 24-hour Innovation Hackathon of MVGR College of Engineering (A), held in December 2026 – January 2027.' },
  { id: 'finalist', code: 'F', title: 'Certificate of Merit — Finalist', source: 'finalists', design: 'royal', photo: false,
    body: 'This is to certify that {name} ({roll}, {branch}) of team {team} cleared Round 1 and took part in the 24-hour Innovation Hackathon (Round 2) of SANKALP 2.0, held on 8–9 January 2027 at MVGR College of Engineering (A), Vizianagaram.' },
  { id: 'winner', code: 'W', title: 'Certificate of Excellence', source: 'winners', design: 'gold', photo: false,
    body: 'This is to certify that {name} ({roll}, {branch}) of team {team} won {position} in SANKALP 2.0, the 24-hour Innovation Hackathon held on 8–9 January 2027 at MVGR College of Engineering (A), Vizianagaram.' },
  { id: 'crew', code: 'O', title: 'Certificate of Appreciation', source: 'crew', design: 'modern', photo: true,
    body: 'This is to certify that {name} ({roll}, {branch}) served as {role} of SANKALP 2.0, the 24-hour Innovation Hackathon held on 8–9 January 2027 at MVGR College of Engineering (A), and contributed to its success.',
    roles: { 'student-organisers': 'Student Organiser', 'student-coordinators': 'Student Coordinator', volunteers: 'Volunteer' } },
  { id: 'faculty', code: 'C', title: 'Certificate of Appreciation', source: 'faculty', design: 'modern', photo: true,
    body: 'This is to certify that {name}, {role}, Department of {branch}, served as Faculty Coordinator of SANKALP 2.0, the 24-hour Innovation Hackathon held on 8–9 January 2027 at MVGR College of Engineering (A), and contributed to its success.' },
];
function certSheet_() { let sh = sheet_(CERT_SH); if (!sh) { sh = ss_().insertSheet(CERT_SH); sh.getRange(1, 1, 1, CERT_HEADERS.length).setValues([CERT_HEADERS]).setFontWeight('bold').setBackground('#1B3A6B').setFontColor('#ffffff'); sh.setFrozenRows(1); } return sh; }
function certRows_() { const sh = certSheet_(); if (sh.getLastRow() < 2) return []; return sh.getRange(2, 1, sh.getLastRow() - 1, CERT_HEADERS.length).getValues().map((v, i) => { const o = { _row: i + 2 }; CERT_HEADERS.forEach((h, j) => { o[h] = v[j] instanceof Date ? v[j].toISOString() : v[j]; }); return o; }).filter((o) => o['Cert ID']); }
function certFolder_() { const p = P(); let id = p.getProperty('CERT_FOLDER_ID'); if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* make again */ } } const f = DriveApp.createFolder('SANKALP 2.0 — Certificates'); p.setProperty('CERT_FOLDER_ID', f.getId()); return f; }
const certCats_ = () => { const saved = readConfigKey_('certs'); return Array.isArray(saved) && saved.length ? saved : CERT_DEFAULTS; };
const certId_ = (cat, key) => 'SK2-' + String(cat.code || cat.id.charAt(0)).toUpperCase() + '-' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, cat.id + '|' + String(key).toUpperCase())).replace(/[^A-Za-z0-9]/g, '').slice(0, 7).toUpperCase();
/** Everyone who gets a certificate of this category. */
function certRecipients_(cat) {
  const all = regs_(); const list = [];
  const addTeam = (r, extra) => members_(r).forEach((m) => list.push(Object.assign({ key: m.roll || m.email, name: m.name, email: m.email, roll: m.roll, branch: m.branch, year: m.year, teamId: r['Team ID'], team: r['Team name'], role: 'Participant' }, extra || {})));
  if (cat.source === 'registered') all.forEach((r) => addTeam(r));
  else if (cat.source === 'finalists') all.filter((r) => r['Status'] === 'Shortlisted' && isPaid_(r)).forEach((r) => addTeam(r));
  else if (cat.source === 'winners') (cat.winners || []).forEach((w) => { const r = all.find((x) => x['Team ID'] === String(w.teamId)); if (r) addTeam(r, { position: w.position || 'a prize' }); });
  else if (cat.source === 'crew') {
    const em = {}; (getConfig_().team || []).forEach((g) => (g.members || []).forEach((m) => { if (m.roll) em[String(m.roll).toUpperCase().replace(/\s+/g, '')] = m; }));
    const groups = getConfig_().team || [];
    groups.forEach((g) => { if (g.removed || !(g.tier === 'students' || STUDENT_LEVELS.indexOf(g.id) >= 0)) return;
      (g.members || []).forEach((m) => { const roll = String(m.roll || '').trim().toUpperCase().replace(/\s+/g, ''); if (!m.name) return;
        list.push({ key: roll || m.email || m.name, name: m.name, email: String(m.email || ''), roll, branch: m.dept || '', role: ((cat.roles || {})[g.id]) || m.role || g.title || 'Organiser', level: g.id, photo: m.photo || '' }); }); });
  } else if (cat.source === 'faculty') {
    (getConfig_().team || []).forEach((g) => { if (g.removed || g.tier === 'students' || STUDENT_LEVELS.indexOf(g.id) >= 0 || !/faculty|coordinator|convener|organis/i.test(String(g.title || g.id))) return;
      (g.members || []).forEach((m) => { if (!m.name) return; list.push({ key: m.email || m.name, name: m.name, email: String(m.email || ''), roll: '', branch: m.dept || '', role: m.role || 'Faculty Coordinator', level: g.id, photo: m.photo || '' }); }); });
  } else if (cat.source === 'custom') (cat.people || []).forEach((p) => list.push(Object.assign({ key: p.email || p.name }, p)));
  const issued = {}; certRows_().forEach((x) => { issued[x['Cert ID']] = x; });
  return list.map((x) => { const id = certId_(cat, x.key); const i = issued[id]; return Object.assign(x, { certId: id, issued: !!i, emailed: !!(i && i['Emailed at']), fileUrl: i ? i['File'] : '' }); });
}
function certAdmin_() {
  const cats = certCats_(); const signers = readConfigKey_('certSigners') || {};
  return { ok: true, categories: cats.map((c) => Object.assign({}, c, { recipients: certRecipients_(c) })), defaults: CERT_DEFAULTS,
    signers: ['principal', 'director'].map((k) => { const x = signers[k] || {}; let image = '';
      if (x.fileId) { try { const bl = DriveApp.getFileById(x.fileId).getBlob(); image = 'data:' + bl.getContentType() + ';base64,' + Utilities.base64Encode(bl.getBytes()); } catch (e) { /* removed */ } }
      return { key: k, name: x.name || '', title: x.title || (k === 'principal' ? 'Principal' : 'Director'), image }; }),
    site: SITE_URL };
}
/** Photo of a person (for crew and faculty certificates) as base64, read through the backend. */
function certPreview_(b) {
  const url = String(b.url || ''); const id = fileId_(url);
  try {
    if (id) { const f = DriveApp.getFileById(id); const bl = f.getBlob(); return { ok: true, mime: bl.getContentType(), data: Utilities.base64Encode(bl.getBytes()) }; }
    if (/^https:\/\//.test(url)) { const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true }); if (res.getResponseCode() === 200) return { ok: true, mime: res.getHeaders()['Content-Type'] || 'image/jpeg', data: Utilities.base64Encode(res.getContent()) }; }
  } catch (e) { /* fall through */ }
  return { ok: false, error: 'Photo not found.' };
}
/** Saves the PDFs drawn in the admin's browser (a few at a time). */
function certIssue_(b) {
  const cat = certCats_().find((c) => c.id === b.category); if (!cat) return { ok: false, error: 'Unknown category.' };
  const folder = certFolder_(); const rows = certRows_(); const by = {}; rows.forEach((x) => { by[x['Cert ID']] = x; });
  const recips = {}; certRecipients_(cat).forEach((x) => { recips[x.certId] = x; });
  let saved = 0;
  (Array.isArray(b.items) ? b.items : []).slice(0, 12).forEach((it) => {
    const x = recips[String(it.certId)]; if (!x || !it.data) return;
    const bytes = Utilities.base64Decode(String(it.data)); if (!bytes.length || bytes.length > 4 * 1048576) return;
    const old = by[x.certId]; if (old && old['File']) { try { DriveApp.getFileById(fileId_(old['File'])).setTrashed(true); } catch (e) { /* gone */ } }
    const f = folder.createFile(Utilities.newBlob(bytes, 'application/pdf', x.certId + '_' + fileSafe_(x.name) + '.pdf'));
    const row = [x.certId, cat.id, x.name, x.email, x.roll || '', x.teamId || '', cat.title, String(it.line || '').slice(0, 300), new Date(), f.getUrl(), old ? old['Emailed at'] : ''];
    if (old) certSheet_().getRange(old._row, 1, 1, row.length).setValues([row]); else certSheet_().appendRow(row);
    saved++;
  });
  return { ok: true, saved };
}
function linkedinUrl_(cat, certId) {
  const t = new Date(); return 'https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=' + encodeURIComponent('SANKALP 2.0 — ' + cat.title) +
    '&organizationName=' + encodeURIComponent('MVGR College of Engineering (Autonomous)') + '&issueYear=' + t.getFullYear() + '&issueMonth=' + (t.getMonth() + 1) +
    '&certUrl=' + encodeURIComponent(SITE_URL + '/verify?id=' + certId) + '&certId=' + encodeURIComponent(certId);
}
const CERT_MAIL = { subject: 'SANKALP 2.0 — Your {title} · {certId}', body: 'Dear {name},\n\nThank you for being part of **SANKALP 2.0**, the 24-hour Innovation Hackathon of MVGR College of Engineering (A).\n\nYour **{title}** is attached to this email (PDF).\n\n- Certificate ID: **{certId}**\n- Check it online: {verifyLink}\n- Add it to your LinkedIn profile: {linkedinLink}\n\nCongratulations and keep building!' };
function certMail_(cat, x, preview) {
  const t = { subject: cat.emailSubject || CERT_MAIL.subject, body: cat.emailBody || CERT_MAIL.body };
  const v = { name: esc_(x.name), title: esc_(cat.title), certId: esc_(x.certId), verifyLink: '<a href="' + SITE_URL + '/verify?id=' + x.certId + '">' + SITE_URL + '/verify?id=' + x.certId + '</a>',
    linkedinLink: '<a href="' + linkedinUrl_(cat, x.certId) + '">Add to profile</a>', team: esc_(x.team || ''), role: esc_(x.role || '') };
  return { subject: String(t.subject).replace(/\{(\w+)\}/g, (m, k) => (k in v ? plain_(v[k]) : m)), html: renderTpl_(t.body, v), to: x.email };
}
/** Admin: email issued certificates (preview: b.preview = true returns the email for the first one, sends nothing). */
function certSend_(b) {
  const cat = certCats_().find((c) => c.id === b.category); if (!cat) return { ok: false, error: 'Unknown category.' };
  const ids = (Array.isArray(b.certIds) ? b.certIds : []).map(String);
  const recips = certRecipients_(cat).filter((x) => x.issued && (!ids.length || ids.indexOf(x.certId) >= 0));
  if (b.preview) { const x = recips[0]; if (!x) return { ok: false, error: 'Make the certificates first.' }; const m = certMail_(cat, x); return { ok: true, to: m.to, subject: m.subject, html: mailHtml_(cat.title, m.html), count: recips.length, notYet: recips.filter((y) => !y.emailed).length }; }
  const rows = certRows_(); const by = {}; rows.forEach((x) => { by[x['Cert ID']] = x; });
  let sent = 0, failed = 0, skipped = 0; const t0 = now_();
  recips.forEach((x) => {
    if (now_() - t0 > 240000) { skipped++; return; }
    if (x.emailed && !b.again) { skipped++; return; }
    if (!/@/.test(x.email)) { failed++; return; }
    const m = certMail_(cat, x); const row = by[x.certId];
    let file; try { file = DriveApp.getFileById(fileId_(row['File'])).getBlob(); } catch (e) { failed++; return; }
    if (MailApp.getRemainingDailyQuota() < 1) { failed++; return; }
    MailApp.sendEmail({ to: x.email, subject: m.subject, name: 'SANKALP 2.0 — MVGRCE(A)', htmlBody: mailHtml_(cat.title, m.html), attachments: [file] });
    certSheet_().getRange(row._row, CERT_HEADERS.indexOf('Emailed at') + 1).setValue(new Date()); sent++;
  });
  return { ok: true, sent, failed, skipped, quotaLeft: MailApp.getRemainingDailyQuota() };
}
/** Public: check a certificate by its ID (no email or phone is shown). */
function certVerify_(b) {
  const id = clean_(b.id, 30).toUpperCase(); const x = certRows_().find((r) => String(r['Cert ID']).toUpperCase() === id);
  if (!x) return { ok: false, error: 'No certificate with this ID.' };
  return { ok: true, certId: x['Cert ID'], name: x['Name'], title: x['Title'], line: x['Line'], teamId: x['Team ID'], issued: x['Issued at'] };
}

/** Admin: name, title and signature image of the Principal or the Director (the image is kept private in Drive). */
function certSigner_(b) {
  const k = b.key === 'director' ? 'director' : 'principal'; const all = readConfigKey_('certSigners') || {}; const x = all[k] || {};
  x.name = clean_(b.name, 80); x.title = clean_(b.title, 80) || (k === 'principal' ? 'Principal' : 'Director');
  if (b.image) {
    if (!/^image\/(png|jpe?g|webp)$/.test(String(b.mime || ''))) return { ok: false, error: 'Upload a PNG or JPG image of the signature.' };
    const bytes = Utilities.base64Decode(String(b.image)); if (bytes.length > 1048576) return { ok: false, error: 'The signature image must be under 1 MB.' };
    if (x.fileId) { try { DriveApp.getFileById(x.fileId).setTrashed(true); } catch (e) { /* gone */ } }
    x.fileId = certFolder_().createFile(Utilities.newBlob(bytes, b.mime, 'signature_' + k)).getId();
  }
  if (b.removeImage && x.fileId) { try { DriveApp.getFileById(x.fileId).setTrashed(true); } catch (e) { /* gone */ } delete x.fileId; }
  all[k] = x; setConfigKey_('certSigners', all); return { ok: true };
}

/* ======================================================================== QR CODE GENERATOR
 * qrcode-generator 1.4.4 by Kazuhiko Arase (MIT licence, https://github.com/kazuhikoarase/qrcode-generator).
 * Used to draw the UPI payment QR code with the exact amount for each team (GIF image in the email). Do not edit. */
var qrcode=(function(){var N=function(x,w){var g=236,l=17,n=x,s=O[w],t=null,r=0,h=null,i=[],v={},_=function(a,f){r=n*4+17,t=(function(e){for(var u=new Array(e),o=0;o<e;o+=1){u[o]=new Array(e);for(var d=0;d<e;d+=1)u[o][d]=null}return u})(r),B(0,0),B(r-7,0),B(0,r-7),E(),b(),m(a,f),n>=7&&I(a),h==null&&(h=nr(n,s,i)),U(h,f)},B=function(a,f){for(var e=-1;e<=7;e+=1)if(!(a+e<=-1||r<=a+e))for(var u=-1;u<=7;u+=1)f+u<=-1||r<=f+u||(0<=e&&e<=6&&(u==0||u==6)||0<=u&&u<=6&&(e==0||e==6)||2<=e&&e<=4&&2<=u&&u<=4?t[a+e][f+u]=!0:t[a+e][f+u]=!1)},y=function(){for(var a=0,f=0,e=0;e<8;e+=1){_(!0,e);var u=k.getLostPoint(v);(e==0||a>u)&&(a=u,f=e)}return f},b=function(){for(var a=8;a<r-8;a+=1)t[a][6]==null&&(t[a][6]=a%2==0);for(var f=8;f<r-8;f+=1)t[6][f]==null&&(t[6][f]=f%2==0)},E=function(){for(var a=k.getPatternPosition(n),f=0;f<a.length;f+=1)for(var e=0;e<a.length;e+=1){var u=a[f],o=a[e];if(t[u][o]==null)for(var d=-2;d<=2;d+=1)for(var A=-2;A<=2;A+=1)d==-2||d==2||A==-2||A==2||d==0&&A==0?t[u+d][o+A]=!0:t[u+d][o+A]=!1}},I=function(a){for(var f=k.getBCHTypeNumber(n),e=0;e<18;e+=1){var u=!a&&(f>>e&1)==1;t[Math.floor(e/3)][e%3+r-8-3]=u}for(var e=0;e<18;e+=1){var u=!a&&(f>>e&1)==1;t[e%3+r-8-3][Math.floor(e/3)]=u}},m=function(a,f){for(var e=s<<3|f,u=k.getBCHTypeInfo(e),o=0;o<15;o+=1){var d=!a&&(u>>o&1)==1;o<6?t[o][8]=d:o<8?t[o+1][8]=d:t[r-15+o][8]=d}for(var o=0;o<15;o+=1){var d=!a&&(u>>o&1)==1;o<8?t[8][r-o-1]=d:o<9?t[8][15-o-1+1]=d:t[8][15-o-1]=d}t[r-8][8]=!a},U=function(a,f){for(var e=-1,u=r-1,o=7,d=0,A=k.getMaskFunction(f),p=r-1;p>0;p-=2)for(p==6&&(p-=1);;){for(var T=0;T<2;T+=1)if(t[u][p-T]==null){var C=!1;d<a.length&&(C=(a[d]>>>o&1)==1);var c=A(u,p-T);c&&(C=!C),t[u][p-T]=C,o-=1,o==-1&&(d+=1,o=7)}if(u+=e,u<0||r<=u){u-=e,e=-e;break}}},H=function(a,f){for(var e=0,u=0,o=0,d=new Array(f.length),A=new Array(f.length),p=0;p<f.length;p+=1){var T=f[p].dataCount,C=f[p].totalCount-T;u=Math.max(u,T),o=Math.max(o,C),d[p]=new Array(T);for(var c=0;c<d[p].length;c+=1)d[p][c]=255&a.getBuffer()[c+e];e+=T;var P=k.getErrorCorrectPolynomial(C),R=K(d[p],P.getLength()-1),j=R.mod(P);A[p]=new Array(P.getLength()-1);for(var c=0;c<A[p].length;c+=1){var X=c+j.getLength()-A[p].length;A[p][c]=X>=0?j.getAt(X):0}}for(var Z=0,c=0;c<f.length;c+=1)Z+=f[c].totalCount;for(var J=new Array(Z),Q=0,c=0;c<u;c+=1)for(var p=0;p<f.length;p+=1)c<d[p].length&&(J[Q]=d[p][c],Q+=1);for(var c=0;c<o;c+=1)for(var p=0;p<f.length;p+=1)c<A[p].length&&(J[Q]=A[p][c],Q+=1);return J},nr=function(a,f,e){for(var u=Y.getRSBlocks(a,f),o=G(),d=0;d<e.length;d+=1){var A=e[d];o.put(A.getMode(),4),o.put(A.getLength(),k.getLengthInBits(A.getMode(),a)),A.write(o)}for(var p=0,d=0;d<u.length;d+=1)p+=u[d].dataCount;if(o.getLengthInBits()>p*8)throw"code length overflow. ("+o.getLengthInBits()+">"+p*8+")";for(o.getLengthInBits()+4<=p*8&&o.put(0,4);o.getLengthInBits()%8!=0;)o.putBit(!1);for(;!(o.getLengthInBits()>=p*8||(o.put(g,8),o.getLengthInBits()>=p*8));)o.put(l,8);return H(o,u)};v.addData=function(a,f){f=f||"Byte";var e=null;switch(f){case"Numeric":e=$(a);break;case"Alphanumeric":e=W(a);break;case"Byte":e=V(a);break;case"Kanji":e=q(a);break;default:throw"mode:"+f}i.push(e),h=null},v.isDark=function(a,f){if(a<0||r<=a||f<0||r<=f)throw a+","+f;return t[a][f]},v.getModuleCount=function(){return r},v.make=function(){if(n<1){for(var a=1;a<40;a++){for(var f=Y.getRSBlocks(a,s),e=G(),u=0;u<i.length;u++){var o=i[u];e.put(o.getMode(),4),e.put(o.getLength(),k.getLengthInBits(o.getMode(),a)),o.write(e)}for(var d=0,u=0;u<f.length;u++)d+=f[u].dataCount;if(e.getLengthInBits()<=d*8)break}n=a}_(!1,y())},v.createTableTag=function(a,f){a=a||2,f=typeof f>"u"?a*4:f;var e="";e+='<table style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: "+f+"px;",e+='">',e+="<tbody>";for(var u=0;u<v.getModuleCount();u+=1){e+="<tr>";for(var o=0;o<v.getModuleCount();o+=1)e+='<td style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: 0px;",e+=" width: "+a+"px;",e+=" height: "+a+"px;",e+=" background-color: ",e+=v.isDark(u,o)?"#000000":"#ffffff",e+=";",e+='"/>';e+="</tr>"}return e+="</tbody>",e+="</table>",e},v.createSvgTag=function(a,f,e,u){var o={};typeof arguments[0]=="object"&&(o=arguments[0],a=o.cellSize,f=o.margin,e=o.alt,u=o.title),a=a||2,f=typeof f>"u"?a*4:f,e=typeof e=="string"?{text:e}:e||{},e.text=e.text||null,e.id=e.text?e.id||"qrcode-description":null,u=typeof u=="string"?{text:u}:u||{},u.text=u.text||null,u.id=u.text?u.id||"qrcode-title":null;var d=v.getModuleCount()*a+f*2,A,p,T,C,c="",P;for(P="l"+a+",0 0,"+a+" -"+a+",0 0,-"+a+"z ",c+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',c+=o.scalable?"":' width="'+d+'px" height="'+d+'px"',c+=' viewBox="0 0 '+d+" "+d+'" ',c+=' preserveAspectRatio="xMinYMin meet"',c+=u.text||e.text?' role="img" aria-labelledby="'+F([u.id,e.id].join(" ").trim())+'"':"",c+=">",c+=u.text?'<title id="'+F(u.id)+'">'+F(u.text)+"</title>":"",c+=e.text?'<description id="'+F(e.id)+'">'+F(e.text)+"</description>":"",c+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',c+='<path d="',T=0;T<v.getModuleCount();T+=1)for(C=T*a+f,A=0;A<v.getModuleCount();A+=1)v.isDark(T,A)&&(p=A*a+f,c+="M"+p+","+C+P);return c+='" stroke="transparent" fill="black"/>',c+="</svg>",c},v.createDataURL=function(a,f){a=a||2,f=typeof f>"u"?a*4:f;var e=v.getModuleCount()*a+f*2,u=f,o=e-f;return er(e,e,function(d,A){if(u<=d&&d<o&&u<=A&&A<o){var p=Math.floor((d-u)/a),T=Math.floor((A-u)/a);return v.isDark(T,p)?0:1}else return 1})},v.createImgTag=function(a,f,e){a=a||2,f=typeof f>"u"?a*4:f;var u=v.getModuleCount()*a+f*2,o="";return o+="<img",o+=' src="',o+=v.createDataURL(a,f),o+='"',o+=' width="',o+=u,o+='"',o+=' height="',o+=u,o+='"',e&&(o+=' alt="',o+=F(e),o+='"'),o+="/>",o};var F=function(a){for(var f="",e=0;e<a.length;e+=1){var u=a.charAt(e);switch(u){case"<":f+="&lt;";break;case">":f+="&gt;";break;case"&":f+="&amp;";break;case'"':f+="&quot;";break;default:f+=u;break}}return f},ar=function(a){var f=1;a=typeof a>"u"?f*2:a;var e=v.getModuleCount()*f+a*2,u=a,o=e-a,d,A,p,T,C,c={"\u2588\u2588":"\u2588","\u2588 ":"\u2580"," \u2588":"\u2584","  ":" "},P={"\u2588\u2588":"\u2580","\u2588 ":"\u2580"," \u2588":" ","  ":" "},R="";for(d=0;d<e;d+=2){for(p=Math.floor((d-u)/f),T=Math.floor((d+1-u)/f),A=0;A<e;A+=1)C="\u2588",u<=A&&A<o&&u<=d&&d<o&&v.isDark(p,Math.floor((A-u)/f))&&(C=" "),u<=A&&A<o&&u<=d+1&&d+1<o&&v.isDark(T,Math.floor((A-u)/f))?C+=" ":C+="\u2588",R+=a<1&&d+1>=o?P[C]:c[C];R+=`
`}return e%2&&a>0?R.substring(0,R.length-e-1)+Array(e+1).join("\u2580"):R.substring(0,R.length-1)};return v.createASCII=function(a,f){if(a=a||1,a<2)return ar(f);a-=1,f=typeof f>"u"?a*2:f;var e=v.getModuleCount()*a+f*2,u=f,o=e-f,d,A,p,T,C=Array(a+1).join("\u2588\u2588"),c=Array(a+1).join("  "),P="",R="";for(d=0;d<e;d+=1){for(p=Math.floor((d-u)/a),R="",A=0;A<e;A+=1)T=1,u<=A&&A<o&&u<=d&&d<o&&v.isDark(p,Math.floor((A-u)/a))&&(T=0),R+=T?C:c;for(p=0;p<a;p+=1)P+=R+`
`}return P.substring(0,P.length-1)},v.renderTo2dContext=function(a,f){f=f||2;for(var e=v.getModuleCount(),u=0;u<e;u++)for(var o=0;o<e;o++)a.fillStyle=v.isDark(u,o)?"black":"white",a.fillRect(u*f,o*f,f,f)},v};N.stringToBytesFuncs={default:function(x){for(var w=[],g=0;g<x.length;g+=1){var l=x.charCodeAt(g);w.push(l&255)}return w}},N.stringToBytes=N.stringToBytesFuncs.default,N.createStringToBytes=function(x,w){var g=(function(){for(var n=rr(x),s=function(){var b=n.read();if(b==-1)throw"eof";return b},t=0,r={};;){var h=n.read();if(h==-1)break;var i=s(),v=s(),_=s(),B=String.fromCharCode(h<<8|i),y=v<<8|_;r[B]=y,t+=1}if(t!=w)throw t+" != "+w;return r})(),l=63;return function(n){for(var s=[],t=0;t<n.length;t+=1){var r=n.charCodeAt(t);if(r<128)s.push(r);else{var h=g[n.charAt(t)];typeof h=="number"?(h&255)==h?s.push(h):(s.push(h>>>8),s.push(h&255)):s.push(l)}}return s}};var D={MODE_NUMBER:1,MODE_ALPHA_NUM:2,MODE_8BIT_BYTE:4,MODE_KANJI:8},O={L:1,M:0,Q:3,H:2},L={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7},k=(function(){var x=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],w=1335,g=7973,l=21522,n={},s=function(t){for(var r=0;t!=0;)r+=1,t>>>=1;return r};return n.getBCHTypeInfo=function(t){for(var r=t<<10;s(r)-s(w)>=0;)r^=w<<s(r)-s(w);return(t<<10|r)^l},n.getBCHTypeNumber=function(t){for(var r=t<<12;s(r)-s(g)>=0;)r^=g<<s(r)-s(g);return t<<12|r},n.getPatternPosition=function(t){return x[t-1]},n.getMaskFunction=function(t){switch(t){case L.PATTERN000:return function(r,h){return(r+h)%2==0};case L.PATTERN001:return function(r,h){return r%2==0};case L.PATTERN010:return function(r,h){return h%3==0};case L.PATTERN011:return function(r,h){return(r+h)%3==0};case L.PATTERN100:return function(r,h){return(Math.floor(r/2)+Math.floor(h/3))%2==0};case L.PATTERN101:return function(r,h){return r*h%2+r*h%3==0};case L.PATTERN110:return function(r,h){return(r*h%2+r*h%3)%2==0};case L.PATTERN111:return function(r,h){return(r*h%3+(r+h)%2)%2==0};default:throw"bad maskPattern:"+t}},n.getErrorCorrectPolynomial=function(t){for(var r=K([1],0),h=0;h<t;h+=1)r=r.multiply(K([1,M.gexp(h)],0));return r},n.getLengthInBits=function(t,r){if(1<=r&&r<10)switch(t){case D.MODE_NUMBER:return 10;case D.MODE_ALPHA_NUM:return 9;case D.MODE_8BIT_BYTE:return 8;case D.MODE_KANJI:return 8;default:throw"mode:"+t}else if(r<27)switch(t){case D.MODE_NUMBER:return 12;case D.MODE_ALPHA_NUM:return 11;case D.MODE_8BIT_BYTE:return 16;case D.MODE_KANJI:return 10;default:throw"mode:"+t}else if(r<41)switch(t){case D.MODE_NUMBER:return 14;case D.MODE_ALPHA_NUM:return 13;case D.MODE_8BIT_BYTE:return 16;case D.MODE_KANJI:return 12;default:throw"mode:"+t}else throw"type:"+r},n.getLostPoint=function(t){for(var r=t.getModuleCount(),h=0,i=0;i<r;i+=1)for(var v=0;v<r;v+=1){for(var _=0,B=t.isDark(i,v),y=-1;y<=1;y+=1)if(!(i+y<0||r<=i+y))for(var b=-1;b<=1;b+=1)v+b<0||r<=v+b||y==0&&b==0||B==t.isDark(i+y,v+b)&&(_+=1);_>5&&(h+=3+_-5)}for(var i=0;i<r-1;i+=1)for(var v=0;v<r-1;v+=1){var E=0;t.isDark(i,v)&&(E+=1),t.isDark(i+1,v)&&(E+=1),t.isDark(i,v+1)&&(E+=1),t.isDark(i+1,v+1)&&(E+=1),(E==0||E==4)&&(h+=3)}for(var i=0;i<r;i+=1)for(var v=0;v<r-6;v+=1)t.isDark(i,v)&&!t.isDark(i,v+1)&&t.isDark(i,v+2)&&t.isDark(i,v+3)&&t.isDark(i,v+4)&&!t.isDark(i,v+5)&&t.isDark(i,v+6)&&(h+=40);for(var v=0;v<r;v+=1)for(var i=0;i<r-6;i+=1)t.isDark(i,v)&&!t.isDark(i+1,v)&&t.isDark(i+2,v)&&t.isDark(i+3,v)&&t.isDark(i+4,v)&&!t.isDark(i+5,v)&&t.isDark(i+6,v)&&(h+=40);for(var I=0,v=0;v<r;v+=1)for(var i=0;i<r;i+=1)t.isDark(i,v)&&(I+=1);var m=Math.abs(100*I/r/r-50)/5;return h+=m*10,h},n})(),M=(function(){for(var x=new Array(256),w=new Array(256),g=0;g<8;g+=1)x[g]=1<<g;for(var g=8;g<256;g+=1)x[g]=x[g-4]^x[g-5]^x[g-6]^x[g-8];for(var g=0;g<255;g+=1)w[x[g]]=g;var l={};return l.glog=function(n){if(n<1)throw"glog("+n+")";return w[n]},l.gexp=function(n){for(;n<0;)n+=255;for(;n>=256;)n-=255;return x[n]},l})();function K(x,w){if(typeof x.length>"u")throw x.length+"/"+w;var g=(function(){for(var n=0;n<x.length&&x[n]==0;)n+=1;for(var s=new Array(x.length-n+w),t=0;t<x.length-n;t+=1)s[t]=x[t+n];return s})(),l={};return l.getAt=function(n){return g[n]},l.getLength=function(){return g.length},l.multiply=function(n){for(var s=new Array(l.getLength()+n.getLength()-1),t=0;t<l.getLength();t+=1)for(var r=0;r<n.getLength();r+=1)s[t+r]^=M.gexp(M.glog(l.getAt(t))+M.glog(n.getAt(r)));return K(s,0)},l.mod=function(n){if(l.getLength()-n.getLength()<0)return l;for(var s=M.glog(l.getAt(0))-M.glog(n.getAt(0)),t=new Array(l.getLength()),r=0;r<l.getLength();r+=1)t[r]=l.getAt(r);for(var r=0;r<n.getLength();r+=1)t[r]^=M.gexp(M.glog(n.getAt(r))+s);return K(t,0).mod(n)},l}var Y=(function(){var x=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],w=function(n,s){var t={};return t.totalCount=n,t.dataCount=s,t},g={},l=function(n,s){switch(s){case O.L:return x[(n-1)*4+0];case O.M:return x[(n-1)*4+1];case O.Q:return x[(n-1)*4+2];case O.H:return x[(n-1)*4+3];default:return}};return g.getRSBlocks=function(n,s){var t=l(n,s);if(typeof t>"u")throw"bad rs block @ typeNumber:"+n+"/errorCorrectionLevel:"+s;for(var r=t.length/3,h=[],i=0;i<r;i+=1)for(var v=t[i*3+0],_=t[i*3+1],B=t[i*3+2],y=0;y<v;y+=1)h.push(w(_,B));return h},g})(),G=function(){var x=[],w=0,g={};return g.getBuffer=function(){return x},g.getAt=function(l){var n=Math.floor(l/8);return(x[n]>>>7-l%8&1)==1},g.put=function(l,n){for(var s=0;s<n;s+=1)g.putBit((l>>>n-s-1&1)==1)},g.getLengthInBits=function(){return w},g.putBit=function(l){var n=Math.floor(w/8);x.length<=n&&x.push(0),l&&(x[n]|=128>>>w%8),w+=1},g},$=function(x){var w=D.MODE_NUMBER,g=x,l={};l.getMode=function(){return w},l.getLength=function(t){return g.length},l.write=function(t){for(var r=g,h=0;h+2<r.length;)t.put(n(r.substring(h,h+3)),10),h+=3;h<r.length&&(r.length-h==1?t.put(n(r.substring(h,h+1)),4):r.length-h==2&&t.put(n(r.substring(h,h+2)),7))};var n=function(t){for(var r=0,h=0;h<t.length;h+=1)r=r*10+s(t.charAt(h));return r},s=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-48;throw"illegal char :"+t};return l},W=function(x){var w=D.MODE_ALPHA_NUM,g=x,l={};l.getMode=function(){return w},l.getLength=function(s){return g.length},l.write=function(s){for(var t=g,r=0;r+1<t.length;)s.put(n(t.charAt(r))*45+n(t.charAt(r+1)),11),r+=2;r<t.length&&s.put(n(t.charAt(r)),6)};var n=function(s){if("0"<=s&&s<="9")return s.charCodeAt(0)-48;if("A"<=s&&s<="Z")return s.charCodeAt(0)-65+10;switch(s){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+s}};return l},V=function(x){var w=D.MODE_8BIT_BYTE,g=x,l=N.stringToBytes(x),n={};return n.getMode=function(){return w},n.getLength=function(s){return l.length},n.write=function(s){for(var t=0;t<l.length;t+=1)s.put(l[t],8)},n},q=function(x){var w=D.MODE_KANJI,g=x,l=N.stringToBytesFuncs.SJIS;if(!l)throw"sjis not supported.";(function(t,r){var h=l(t);if(h.length!=2||(h[0]<<8|h[1])!=r)throw"sjis not supported."})("\u53CB",38726);var n=l(x),s={};return s.getMode=function(){return w},s.getLength=function(t){return~~(n.length/2)},s.write=function(t){for(var r=n,h=0;h+1<r.length;){var i=(255&r[h])<<8|255&r[h+1];if(33088<=i&&i<=40956)i-=33088;else if(57408<=i&&i<=60351)i-=49472;else throw"illegal char at "+(h+1)+"/"+i;i=(i>>>8&255)*192+(i&255),t.put(i,13),h+=2}if(h<r.length)throw"illegal char at "+(h+1)},s},S=function(){var x=[],w={};return w.writeByte=function(g){x.push(g&255)},w.writeShort=function(g){w.writeByte(g),w.writeByte(g>>>8)},w.writeBytes=function(g,l,n){l=l||0,n=n||g.length;for(var s=0;s<n;s+=1)w.writeByte(g[s+l])},w.writeString=function(g){for(var l=0;l<g.length;l+=1)w.writeByte(g.charCodeAt(l))},w.toByteArray=function(){return x},w.toString=function(){var g="";g+="[";for(var l=0;l<x.length;l+=1)l>0&&(g+=","),g+=x[l];return g+="]",g},w},z=function(){var x=0,w=0,g=0,l="",n={},s=function(r){l+=String.fromCharCode(t(r&63))},t=function(r){if(!(r<0)){if(r<26)return 65+r;if(r<52)return 97+(r-26);if(r<62)return 48+(r-52);if(r==62)return 43;if(r==63)return 47}throw"n:"+r};return n.writeByte=function(r){for(x=x<<8|r&255,w+=8,g+=1;w>=6;)s(x>>>w-6),w-=6},n.flush=function(){if(w>0&&(s(x<<6-w),x=0,w=0),g%3!=0)for(var r=3-g%3,h=0;h<r;h+=1)l+="="},n.toString=function(){return l},n},rr=function(x){var w=x,g=0,l=0,n=0,s={};s.read=function(){for(;n<8;){if(g>=w.length){if(n==0)return-1;throw"unexpected end of file./"+n}var r=w.charAt(g);if(g+=1,r=="=")return n=0,-1;if(r.match(/^\s$/))continue;l=l<<6|t(r.charCodeAt(0)),n+=6}var h=l>>>n-8&255;return n-=8,h};var t=function(r){if(65<=r&&r<=90)return r-65;if(97<=r&&r<=122)return r-97+26;if(48<=r&&r<=57)return r-48+52;if(r==43)return 62;if(r==47)return 63;throw"c:"+r};return s},tr=function(x,w){var g=x,l=w,n=new Array(x*w),s={};s.setPixel=function(i,v,_){n[v*g+i]=_},s.write=function(i){i.writeString("GIF87a"),i.writeShort(g),i.writeShort(l),i.writeByte(128),i.writeByte(0),i.writeByte(0),i.writeByte(0),i.writeByte(0),i.writeByte(0),i.writeByte(255),i.writeByte(255),i.writeByte(255),i.writeString(","),i.writeShort(0),i.writeShort(0),i.writeShort(g),i.writeShort(l),i.writeByte(0);var v=2,_=r(v);i.writeByte(v);for(var B=0;_.length-B>255;)i.writeByte(255),i.writeBytes(_,B,255),B+=255;i.writeByte(_.length-B),i.writeBytes(_,B,_.length-B),i.writeByte(0),i.writeString(";")};var t=function(i){var v=i,_=0,B=0,y={};return y.write=function(b,E){if(b>>>E)throw"length over";for(;_+E>=8;)v.writeByte(255&(b<<_|B)),E-=8-_,b>>>=8-_,B=0,_=0;B=b<<_|B,_=_+E},y.flush=function(){_>0&&v.writeByte(B)},y},r=function(i){for(var v=1<<i,_=(1<<i)+1,B=i+1,y=h(),b=0;b<v;b+=1)y.add(String.fromCharCode(b));y.add(String.fromCharCode(v)),y.add(String.fromCharCode(_));var E=S(),I=t(E);I.write(v,B);var m=0,U=String.fromCharCode(n[m]);for(m+=1;m<n.length;){var H=String.fromCharCode(n[m]);m+=1,y.contains(U+H)?U=U+H:(I.write(y.indexOf(U),B),y.size()<4095&&(y.size()==1<<B&&(B+=1),y.add(U+H)),U=H)}return I.write(y.indexOf(U),B),I.write(_,B),I.flush(),E.toByteArray()},h=function(){var i={},v=0,_={};return _.add=function(B){if(_.contains(B))throw"dup key:"+B;i[B]=v,v+=1},_.size=function(){return v},_.indexOf=function(B){return i[B]},_.contains=function(B){return typeof i[B]<"u"},_};return s},er=function(x,w,g){for(var l=tr(x,w),n=0;n<w;n+=1)for(var s=0;s<x;s+=1)l.setPixel(s,n,g(s,n));var t=S();l.write(t);for(var r=z(),h=t.toByteArray(),i=0;i<h.length;i+=1)r.writeByte(h[i]);return r.flush(),"data:image/gif;base64,"+r};return N})();(function(){qrcode.stringToBytesFuncs["UTF-8"]=function(N){function D(O){for(var L=[],k=0;k<O.length;k++){var M=O.charCodeAt(k);M<128?L.push(M):M<2048?L.push(192|M>>6,128|M&63):M<55296||M>=57344?L.push(224|M>>12,128|M>>6&63,128|M&63):(k++,M=65536+((M&1023)<<10|O.charCodeAt(k)&1023),L.push(240|M>>18,128|M>>12&63,128|M>>6&63,128|M&63))}return L}return D(N)}})();
