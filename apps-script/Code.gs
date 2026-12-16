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
const STATUSES = ['Submitted', 'Shortlisted', 'Waitlisted', 'Not shortlisted'];
const MF = ['Name', 'Roll no', 'Branch', 'Batch', 'Year', 'Section', 'Phone', 'Email', 'ID card'];
const MKEYS = ['name', 'roll', 'branch', 'batch', 'year', 'section', 'phone', 'email', 'idCard'];

const REG_HEADERS = ['Team ID', 'Submitted at', 'Team name', 'Problem ID', 'Problem title', 'Team size']
  .concat([1, 2, 3, 4].flatMap((i) => MF.map((f) => 'M' + i + ' ' + f)))
  .concat(['All roll numbers', 'Team folder', 'PPT link', 'Status', 'Fee paid', 'Modification', 'Emailed', 'Notes', 'Mentor', 'Mentor dept', 'Dashboard code', 'GitHub check', 'PPT change', 'Payment status', 'Transaction ID', 'Payment (JSON)']);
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
  { id: 'c1', title: 'Problem map and plan (before Round 1)', opensAt: '2027-01-08T14:00:00+05:30', dueAt: '2027-01-08T16:45:00+05:30' },
  { id: 'c2', title: 'Evening progress', opensAt: '2027-01-08T18:30:00+05:30', dueAt: '2027-01-08T21:00:00+05:30' },
  { id: 'c3', title: 'Pre-midnight build (before Round 2)', opensAt: '2027-01-08T21:00:00+05:30', dueAt: '2027-01-08T23:15:00+05:30' },
  { id: 'c4', title: 'Early-morning progress', opensAt: '2027-01-09T01:30:00+05:30', dueAt: '2027-01-09T06:00:00+05:30' },
  { id: 'c5', title: 'Morning progress', opensAt: '2027-01-09T06:00:00+05:30', dueAt: '2027-01-09T11:00:00+05:30' },
  { id: 'final', title: 'Final code push (GitHub link)', opensAt: '2027-01-09T10:00:00+05:30', dueAt: '2027-01-09T14:15:00+05:30', final: true },
];
const PRIVATE_SETTINGS = ['whatsappShortlisted', 'whatsappWaitlisted', 'paymentLink', 'financeCanEmail'];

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
  const cfg = getConfig_(); delete cfg.viewers; delete cfg.finance; // no password data in the export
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

function getConfig_() {
  const sh = sheet_(SH.CFG);
  const cfg = {};
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(([k, v]) => { if (k) { try { cfg[k] = JSON.parse(v); } catch (e) { /* skip */ } } });
  if (cfg.teamSheet && Array.isArray(cfg.team)) cfg.team = teamFromSheet_(cfg.team, cfg.memberFields);
  if (cfg.facultySheet) cfg.faculty = facultyFromSheet_();
  return cfg;
}
function setConfigKey_(key, value) {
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
  bust_();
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

const mailHtml_ = (title, inner) => '<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;border:1px solid #dde3ee;border-radius:12px;overflow:hidden">' +
  '<div style="background:#0B1530;color:#fff;padding:18px 24px"><div style="font-size:20px;font-weight:bold">SANKALP 2.0 · Hackathon 2027</div><div style="opacity:.8">' + esc_(title) + '</div></div>' +
  '<div style="padding:20px 24px;color:#0B1530;line-height:1.55">' + inner + '</div>' +
  '<div style="background:#f3f6fb;padding:12px 24px;font-size:12px;color:#64748b">' + COLLEGE + ', Vizianagaram · sankalp@mvgrce.edu.in</div></div>';
function mail_(to, subject, title, inner) {
  const list = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (!list.length) return false;
  if (MailApp.getRemainingDailyQuota() < list.length) return false;
  MailApp.sendEmail({ to: list.join(','), subject: subject, name: 'SANKALP 2.0 — MVGRCE(A)', htmlBody: mailHtml_(title, inner) });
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
    subject: 'SANKALP 2.0 — Round 1 result · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nCongratulations! Your team is **shortlisted** for the 24-hour SANKALP 2.0 hackathon on **8–9 January 2027**.\n\n1. **Pay the fee** ({fee} per member, {teamFee} for your team, one payment by the team leader) by **{payBy}**: {paymentLink}\n2. After the payment is confirmed, you get the **payment receipt** and the **official WhatsApp group link** by email.\n\nYour place is confirmed only after payment. The event-day problem statements are different from the screening problem and are revealed on 8 January.\n\n{dashboardAccess}\n\nPlease share this with your team members.\n\n{members}' },
  waitlisted: { label: 'Round 1 result · Waitlisted (to team leader)', title: 'Round 1 result',
    subject: 'SANKALP 2.0 — Round 1 result · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nYour team is on the **waitlist**. Unpaid places are offered to waitlisted teams from 26 to 28 December 2026.\n\nWaitlist group: {waitlistWhatsapp}\n\nPlease share this with your team members.\n\n{members}' },
  notShortlisted: { label: 'Round 1 result · Not shortlisted (to team leader)', title: 'Round 1 result',
    subject: 'SANKALP 2.0 — Round 1 result · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nThank you for taking part. After review by the judges, your team is not shortlisted this time. Keep building — we hope to see you at future events.\n\nPlease share this with your team members.\n\n{members}' },
  dashboardCode: { label: 'Team dashboard code (resend, to team leader)', title: 'Team dashboard access',
    subject: 'SANKALP 2.0 — Team dashboard access code · {teamId}',
    body: 'Dear team leader,\n\n{teamDetails}\n\n{dashboardAccess}' },
  paymentPending: { label: 'Fee payment · details received, to be verified (to team leader)', title: 'Payment details received',
    subject: 'SANKALP 2.0 — Payment details received · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nWe have received your fee payment details and screenshot:\n\n- Amount: **{amount}** ({memberCount} members × {fee})\n- Transaction ID: **{transactionId}**\n\nThe organisers will verify the payment with the account statement. After verification you will get a **confirmation email** with the payment receipt and the **WhatsApp group link**.' },
  paymentReceipt: { label: 'Fee payment · confirmation + receipt + WhatsApp link (to team leader)', title: 'Payment confirmed',
    subject: 'SANKALP 2.0 — Payment confirmed · Receipt {receiptNo} · {teamId} · {teamName}',
    body: 'Dear team leader,\n\nThank you. Your fee payment for **SANKALP 2.0** is received and your team’s place is **confirmed**.\n\n{receipt}\n\n**Join the official WhatsApp group now:** {whatsapp}\n\nPlease share this receipt and the group link with your team members. See you on **8 January 2027, 2 PM**.\n\n{members}' },
  paymentRejected: { label: 'Fee payment · could not be verified (to team leader)', title: 'Payment not verified',
    subject: 'SANKALP 2.0 — Payment could not be verified · {teamId} · {teamName}',
    body: 'Dear team leader,\n\n{teamDetails}\n\nWe could not verify the payment with transaction ID **{transactionId}**.\n\nReason: {adminNote}\n\nPlease check your payment app and submit the correct transaction ID again in the **Fee payment** section of the website: {website}. If you need help, contact the help desk on the website.' },
};
const EMAIL_VARS = ['teamId', 'teamName', 'leaderName', 'problemId', 'problemTitle', 'mentor', 'fee', 'teamFee', 'payBy', 'paymentLink', 'whatsapp', 'waitlistWhatsapp', 'resultsDate', 'website', 'teamDetails', 'members', 'dashboardAccess', 'amount', 'memberCount', 'transactionId', 'receiptNo', 'paidAt', 'receipt', 'adminNote'];
function tpl_(key) { const c = (getConfig_().emailTemplates || {})[key] || {}; const d = EMAIL_DEFAULTS[key]; return { title: d.title, subject: c.subject || d.subject, body: c.body || d.body }; }
function emailVars_(r, extra) {
  const s = settings_(); const n = members_(r).length; const fee = Number(s.feePerParticipant || 600);
  const link = (u, label) => (u ? '<a href="' + esc_(u) + '">' + esc_(label || u) + '</a>' : '(link will follow)');
  return Object.assign({
    teamId: esc_(r['Team ID']), teamName: esc_(r['Team name']), leaderName: esc_((members_(r)[0] || {}).name || ''),
    problemId: esc_(r['Problem ID']), problemTitle: esc_(r['Problem title']),
    mentor: r['Mentor'] ? '<b>' + esc_(r['Mentor']) + '</b>' + (r['Mentor dept'] ? ' (' + esc_(r['Mentor dept']) + ')' : '') : 'not requested',
    fee: '₹' + fee, teamFee: '₹' + fee * n, payBy: fmtDateTime_(s.paymentClosesAt, '25 December 2026, 11:59 PM'),
    paymentLink: link(s.paymentLink || (truthy_(s.paymentEnabled) ? SITE_URL + '/#payment' : ''), s.paymentLink ? 'payment link' : 'Fee payment section on the website'),
    whatsapp: link(s.whatsappShortlisted), waitlistWhatsapp: link(s.whatsappWaitlisted), resultsDate: fmtDate_(s.resultsPublishAt, '21 December 2026'),
    website: link(SITE_URL), teamDetails: teamHead_(r), members: memberTable_(r), dashboardAccess: '',
    amount: '₹' + fee * n, memberCount: String(n), transactionId: esc_(r['Transaction ID'] || payOf_(r).utr || '—'), receiptNo: receiptNo_(r),
    paidAt: esc_(fmtDateTime_(payOf_(r).confirmedAt || payOf_(r).at, '—')), receipt: receiptHtml_(r), adminNote: esc_(payOf_(r).note || '—'),
  }, extra || {});
}
/** Turns template text into email HTML. */
function renderTpl_(text, vars) {
  const blocks = String(text || '').replace(/\r/g, '').split(/\n\s*\n/);
  const inline = (t) => esc_(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)).replace(/\n/g, '<br>');
  return blocks.map((b) => {
    const t = b.trim(); if (!t) return '';
    if (/^\{(teamDetails|members|dashboardAccess|receipt)\}$/.test(t)) return vars[t.slice(1, -1)] || '';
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
  return { subject, title: t.title, inner: renderTpl_(t.body, v) };
}
/** Admin: preview a template for one team (or a sample team) without sending anything. */
function emailPreview_(b) {
  const key = EMAIL_DEFAULTS[b.key] ? b.key : 'shortlisted';
  const status = { shortlisted: 'Shortlisted', waitlisted: 'Waitlisted', notShortlisted: 'Not shortlisted' }[key];
  const all = regs_(); let r = all.find((x) => x['Team ID'] === b.teamId) || (status ? all.find((x) => x['Status'] === status) : null) || (b.key === 'paymentReceipt' ? all.find(isPaid_) : null) || all[0];
  if (!r) r = { 'Team ID': 'SANKALP201', 'Team name': 'Sample Team', 'Problem ID': 'SK-CSE-01', 'Problem title': 'Sample problem', 'Mentor': '', 'M1 Name': 'Sample Leader', 'M1 Roll no': '23331A0501', 'M1 Branch': 'CSE', 'M1 Email': 'leader@example.com' };
  if (b.subject !== undefined || b.body !== undefined) { // preview of unsaved text
    const v = emailVars_(r, { dashboardAccess: key === 'shortlisted' || key === 'dashboardCode' ? dashCodeHtml_(r, '123456') : '' });
    const subject = String(b.subject || '').replace(/\{(\w+)\}/g, (m, k) => (k in v ? plain_(v[k]) : m));
    return { ok: true, teamId: r['Team ID'], team: r['Team name'], to: toOf_(key, r), subject, html: mailHtml_(EMAIL_DEFAULTS[key].title, renderTpl_(b.body, v)), recipients: recipientsOf_(key), list: b.withList ? recipientList_(key, b.teamIds) : undefined };
  }
  const e = buildEmail_(key, r, { dashboardAccess: key === 'shortlisted' || key === 'dashboardCode' ? dashCodeHtml_(r, '123456') : '' });
  return { ok: true, teamId: r['Team ID'], team: r['Team name'], to: toOf_(key, r), subject: e.subject, html: mailHtml_(e.title, e.inner), recipients: recipientsOf_(key), list: b.withList ? recipientList_(key, b.teamIds) : undefined };
}
/** Who gets this email for one team: the registration email goes to every member, the others to the team leader. */
const toOf_ = (key, r) => (key === 'registration' ? emailsOf_(r) : leaderEmail_(r)).join(', ');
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
function recipientList_(key, teamIds) {
  if (key === 'paymentReceipt') {
    const ids = Array.isArray(teamIds) ? teamIds.map(String) : null;
    return regs_().filter((r) => isPaid_(r) && (!ids || ids.indexOf(String(r['Team ID'])) >= 0)).map((r) => ({ teamId: r['Team ID'], team: r['Team name'], leader: (members_(r)[0] || {}).name || '',
      email: leaderEmail_(r)[0] || '', members: members_(r).length, emailed: String(r['Emailed']).indexOf('Receipt ✓') >= 0 }));
  }
  const status = { shortlisted: 'Shortlisted', waitlisted: 'Waitlisted', notShortlisted: 'Not shortlisted' }[key];
  if (!status) return [];
  const ids = Array.isArray(teamIds) ? teamIds.map(String) : null;
  return regs_().filter((r) => (ids ? ids.indexOf(String(r['Team ID'])) >= 0 : r['Status'] === status)).map((r) => ({
    teamId: r['Team ID'], team: r['Team name'], leader: (members_(r)[0] || {}).name || '', email: leaderEmail_(r)[0] || '', members: members_(r).length,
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
function bust_() { try { CacheService.getScriptCache().remove('pubcfg'); } catch (e) { /* ignore */ } }

function publicConfig_() {
  const cfg = getConfig_();
  const s = cfg.settings || {};
  const pub = {}; Object.keys(s).forEach((k) => { if (PRIVATE_SETTINGS.indexOf(k) < 0) pub[k] = s[k]; });
  if (s.paymentShowQr === false || String(s.paymentShowQr) === 'false') { delete pub.paymentQr; delete pub.paymentUpiId; } // QR hidden by the admin
  const res = { ok: true, config: { settings: pub } };
  const hidden = ['settings', 'dayProblems', 'judgeAssign', 'finalOverride', 'viewers', 'finance', 'helpdesk', 'studentShow', 'emailTemplates']; // judge assignments stay private
  Object.keys(cfg).forEach((k) => { if (hidden.indexOf(k) < 0) res.config[k] = cfg[k]; });
  if (cfg.dayProblems && now_() >= ms_(s.dayRevealAt, Infinity)) res.config.dayProblems = cfg.dayProblems;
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
  const w = pptWindow_(s); const pay = truthy_(s.paymentEnabled);
  const res = { ok: true, team: r['Team name'], teamId: r['Team ID'], problem: r['Problem ID'], status: st, paid: isPaid_(r), published,
    members: members_(r).map((m) => ({ index: m.index, name: m.name, roll: m.roll, branch: m.branch })), modification: String(r['Modification'] || ''),
    leader: String(r['M1 Email']).toLowerCase() === clean_(email, 120).toLowerCase(), pptChange: pptState_(r), pptRequestOpen: w.enabled && now_() <= w.reqClose,
    pptUploadOpen: now_() <= w.upClose, pptUploadUntil: new Date(w.upClose).toISOString(), payState: payStateOf_(r), payOnSite: pay && !payOpen_(s) };
  // With fee payment on the website, the shortlisted WhatsApp group link is given after the payment is confirmed.
  if (published && st === 'Shortlisted' && (!pay || isPaid_(r))) res.whatsapp = s.whatsappShortlisted || '';
  if (published && st === 'Shortlisted') res.paymentLink = s.paymentLink || (pay ? SITE_URL + '/#payment' : '');
  if (published && st === 'Waitlisted') res.whatsapp = isPaid_(r) ? s.whatsappShortlisted || '' : s.whatsappWaitlisted || '';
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
    if (a === 'listPayments') return out_(listPayments_());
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
    if (a === 'listProgress') return out_(listProgress_());
    if (a === 'sendDashCodes') { lock.waitLock(25000); return out_(sendDashCodes_(b)); }
    if (a === 'reverifyRepos') { lock.waitLock(25000); return out_(reverifyRepos_(b)); }
    if (a === 'passwordOtp') return out_(passwordOtp_(b));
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

function requestChange_(b) {
  const s = settings_();
  if (now_() > ms_(s.changeRequestsCloseAt, ms_('2027-01-05T23:59:59+05:30', 0))) return { ok: false, error: 'Change requests are closed.' };
  const r = findTeam_(b.teamId, b.email);
  if (!r) return { ok: false, error: 'No team found with this Team ID and email.' };
  if (String(r['M1 Email']).toLowerCase() !== clean_(b.email, 120).toLowerCase()) return { ok: false, error: 'Only the team leader can raise a change request (use the leader’s email).' };
  if (r['Modification'] || table_(SH.REQ, REQ_HEADERS).some((q) => q['Team ID'] === r['Team ID'] && q['Type'] !== PPT_TYPE)) return { ok: false, error: 'Your team has already used its one change request.' };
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
  if (q['Type'] === PPT_TYPE) return decidePpt_(q, r, !!b.approve, note);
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
  [['Status', b.approve ? 'Approved' : 'Rejected'], ['Decided at', new Date()], ['Admin note', note]].forEach(([h, v]) => { if (REQ_HEADERS.indexOf(h) >= 0) setCell_(SH.REQ, REQ_HEADERS, row, h, v); });
  setCell_(SH.REG, REG_HEADERS, r._row, 'Modification', (b.approve ? 'Approved' : 'Rejected') + ' (' + q['Type'] + ')');
  const fresh = regs_().find((x) => x['Team ID'] === r['Team ID']);
  const to = emailsOf_(fresh);
  mail_(to, 'SANKALP 2.0 — Change request ' + (b.approve ? 'approved' : 'rejected') + ' · ' + r['Team ID'], 'Change request ' + (b.approve ? 'approved' : 'rejected'),
    '<p>Dear team,</p>' + teamHead_(fresh) + '<p>Your change request <b>' + q['Request ID'] + '</b> is <b>' + (b.approve ? 'approved — the change is applied' : 'rejected — no change was made') + '</b>.' + (note ? '<br>Note: ' + esc_(note) : '') + '</p>' +
    (b.approve ? memberTable_(fresh) : '') + '<p>No further change requests are possible for this team.</p>');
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
    row('Members', f.n + ' × ₹' + f.fee) + row('Amount paid', '₹' + (p.amount || f.amount)) + row('Transaction ID', esc_(p.utr || r['Transaction ID'] || '—')) +
    row('Paid on', esc_(fmtDateTime_(p.at, '—'))) + row('Confirmed on', esc_(fmtDateTime_(p.confirmedAt, '—'))) + '</table>';
}
function payOpen_(s) {
  if (!truthy_(s.paymentEnabled)) return 'Fee payment is not open now.';
  if (now_() > ms_(s.paymentClosesAt, ms_('2026-12-28T23:59:59+05:30', 0))) return 'Fee payment is closed.';
  return '';
}
function payEligible_(r, s) {
  if (!s.resultsPublished) return 'Results are not out yet. Only shortlisted teams pay the fee.';
  if (r['Status'] === 'Shortlisted') return '';
  if (r['Status'] === 'Waitlisted' && truthy_(s.paymentAllowWaitlisted)) return '';
  return r['Status'] === 'Waitlisted' ? 'Your team is on the waitlist. Payment opens for waitlisted teams only if places become free.' : 'Only shortlisted teams pay the fee.';
}
const payStateOf_ = (r) => (isPaid_(r) ? 'paid' : /^Pending/.test(String(r['Payment status'])) ? 'pending' : /^Rejected/.test(String(r['Payment status'])) ? 'rejected' : 'unpaid');
/** Public: Team ID → name, leader, members, amount and payment state. No phone numbers or emails are returned. */
function payLookup_(teamId) {
  const s = settings_(); const closed = payOpen_(s); if (closed) return { ok: false, error: closed };
  const id = clean_(teamId, 20).toUpperCase().replace(/\s+/g, '');
  const r = regs_().find((x) => String(x['Team ID']).toUpperCase() === id);
  if (!r) return { ok: false, error: 'No team found with this Team ID.' };
  const el = payEligible_(r, s); if (el) return { ok: false, error: el };
  const f = feeOf_(r, s); const st = payStateOf_(r);
  return { ok: true, teamId: r['Team ID'], team: r['Team name'], leader: (members_(r)[0] || {}).name || '', members: f.n, fee: f.fee, amount: f.amount, state: st,
    note: st === 'rejected' ? String(r['Payment status']).replace(/^Rejected:?\s*/, '') : '' };
}
/** Public: the leader submits the transaction ID after paying. */
function paySubmit_(b) {
  const s = settings_(); const closed = payOpen_(s); if (closed) return { ok: false, error: closed };
  const id = clean_(b.teamId, 20).toUpperCase().replace(/\s+/g, '');
  const r = regs_().find((x) => String(x['Team ID']).toUpperCase() === id);
  if (!r) return { ok: false, error: 'No team found with this Team ID.' };
  const el = payEligible_(r, s); if (el) return { ok: false, error: el };
  if ((leaderEmail_(r)[0] || '') !== clean_(b.email, 120).toLowerCase()) return { ok: false, error: 'Enter the team leader’s email (the one given at registration). The confirmation email is sent there.' };
  if (isPaid_(r)) return { ok: true, state: 'paid', receiptNo: receiptNo_(r) };
  if (payStateOf_(r) === 'pending') return { ok: false, error: 'Your payment details are already waiting for verification. After verification the team leader gets the confirmation email.' };
  const utr = clean_(b.utr, 30).toUpperCase().replace(/[\s-]+/g, '');
  if (!/^[A-Z0-9]{10,22}$/.test(utr)) return { ok: false, error: 'Enter the transaction ID / UTR exactly as shown in your payment app (usually 12 digits).' };
  if (regs_().some((x) => x['Team ID'] !== r['Team ID'] && String(x['Transaction ID']).toUpperCase() === utr)) return { ok: false, error: 'This transaction ID is already used by another team. Please check it.' };
  if (!b.shot || !b.shot.data) return { ok: false, error: 'Upload the payment screenshot (image or PDF).' };
  const f = feeOf_(r, s);
  const prev = payOf_(r);
  const pay = { utr, amount: f.amount, members: f.n, fee: f.fee, payer: clean_(b.payer, 80), at: new Date().toISOString(), history: (prev.history || []).concat(prev.utr ? [{ utr: prev.utr, at: prev.at, note: prev.note || '' }] : []) };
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
/** Marks the fee paid (no email). A paying waitlisted team becomes Shortlisted. The admin sends the confirmation email next. */
function confirmPay_(r, pay, how, by) {
  pay.confirmedAt = new Date().toISOString(); pay.how = how; pay.by = by || 'Admin'; pay.receipt = receiptNo_(r); delete pay.note; delete pay.rejectedBy;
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
  regs_().filter((r) => isPaid_(r) && (ids ? ids.indexOf(String(r['Team ID'])) >= 0 : true)).forEach((r) => {
    const done = String(r['Emailed']).indexOf('Receipt ✓') >= 0;
    if (done && !ids) { skipped++; return; }
    const em = buildEmail_('paymentReceipt', r);
    if (mail_(leaderEmail_(r), em.subject, em.title, em.inner)) { if (!done) addEmailed_(r, 'Receipt ✓'); sent++; } else failed++;
  });
  return { ok: true, sent, skipped, failed, quotaLeft: MailApp.getRemainingDailyQuota() };
}
/** Admin: every team that may pay, with the payment details. */
function listPayments_() {
  const s = settings_();
  const rows = regs_().filter((r) => r['Status'] === 'Shortlisted' || r['Status'] === 'Waitlisted' || r['Transaction ID'] || r['Payment status'] || isPaid_(r)).map((r) => {
    const p = payOf_(r); const f = feeOf_(r, s);
    return { teamId: r['Team ID'], team: r['Team name'], status: r['Status'], leader: (members_(r)[0] || {}).name || '', email: leaderEmail_(r)[0] || '', phone: String((members_(r)[0] || {}).phone || '').replace(/^'/, ''),
      members: f.n, amount: f.amount, paid: isPaid_(r), state: payStateOf_(r), payStatus: String(r['Payment status'] || ''), utr: String(r['Transaction ID'] || p.utr || ''),
      payer: p.payer || '', at: p.at || '', confirmedAt: p.confirmedAt || '', by: p.by || '', rejectedBy: p.rejectedBy || '', shot: p.shot || '', receipt: String(r['Emailed']).indexOf('Receipt ✓') >= 0, history: p.history || [] };
  });
  return { ok: true, rows, open: !payOpen_(s), closedWhy: payOpen_(s), closesAt: s.paymentClosesAt || '2026-12-28T23:59:59+05:30', enabled: truthy_(s.paymentEnabled) };
}
/** Admin: verify (mark paid, no email) or reject (team is emailed and can submit again). Rejecting a paid team un-marks the fee. */
function decidePayment_(b) {
  const r = regs_().find((x) => x['Team ID'] === clean_(b.teamId, 20));
  if (!r) return { ok: false, error: 'Team not found.' };
  const p = payOf_(r);
  if (b.approve) {
    if (isPaid_(r)) return { ok: false, error: 'This team is already marked paid.' };
    if (!p.utr && !r['Transaction ID']) { p.utr = ''; p.amount = feeOf_(r).amount; p.at = new Date().toISOString(); }
    confirmPay_(r, p, p.utr || r['Transaction ID'] ? 'verified' : 'manual tick', b.by || 'Admin');
    return { ok: true };
  }
  const note = clean_(b.note, 300) || 'The transaction could not be found.';
  p.note = note; p.rejectedAt = new Date().toISOString(); p.rejectedBy = b.by || 'Admin'; delete p.by; delete p.confirmedAt;
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment (JSON)', JSON.stringify(p)); r['Payment (JSON)'] = JSON.stringify(p);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Payment status', 'Rejected: ' + note);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Fee paid', false);
  const em = buildEmail_('paymentRejected', r); mail_(leaderEmail_(r), em.subject, em.title, em.inner);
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

function notify_(status) {
  if (STATUSES.indexOf(status) < 1) return { ok: false, error: 'Choose Shortlisted, Waitlisted or Not shortlisted.' };
  const s = settings_();
  let sent = 0, skipped = 0, failed = 0;
  regs_().filter((r) => r['Status'] === status).forEach((r) => {
    const tag = status + ' ✓';
    if (String(r['Emailed']).indexOf(tag) >= 0) { skipped++; return; }
    const key = status === 'Shortlisted' ? 'shortlisted' : status === 'Waitlisted' ? 'waitlisted' : 'notShortlisted';
    const em = buildEmail_(key, r, { dashboardAccess: key === 'shortlisted' ? dashCodeHtml_(r, newDashCode_(r)) : '' });
    if (mail_(leaderEmail_(r), em.subject, em.title, em.inner)) { addEmailed_(r, tag); sent++; }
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
  return {
    ok: true, judge: j, round, criteria: criteria_()[round], assignedCount: mineIds.length,
    teams: teams.map((r) => ({ teamId: r['Team ID'], team: r['Team name'], problemId: r['Problem ID'], problemTitle: r['Problem title'], size: r['Team size'],
      branches: members_(r).map((m) => m.branch), github: (fin[r['Team ID']] || {}).github || '', demo: (fin[r['Team ID']] || {}).demo || '', githubStatus: ghOf_(r).status || 'none', locked: round === 'final' && !finalOpen_(r), ppt: fileId_(r['PPT link']) ? 'https://drive.google.com/file/d/' + fileId_(r['PPT link']) + '/preview' : '', mine: mine[r['Team ID']] || null })),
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

/* Dashboard access: only the team leader, with the leader's email and a 6-digit code emailed to them. Admin can resend. */
const ghOf_ = (r) => { try { return JSON.parse(r['GitHub check'] || '{}'); } catch (e) { return {}; } };
function newDashCode_(r) {
  const code = String(Math.floor(100000 + Math.random() * 900000)); const salt = Utilities.getUuid().slice(0, 8);
  setCell_(SH.REG, REG_HEADERS, r._row, 'Dashboard code', salt + ':' + hash_(salt, code));
  return code;
}
function dashCodeHtml_(r, code) {
  return '<p><b>Team dashboard (team leader only)</b><br>Link: <a href="' + SITE_URL + '/team">' + SITE_URL + '/team</a><br>Login email: <b>' + esc_(leaderEmail_(r)[0] || '') + '</b><br>Access code: <b style="font-size:18px;letter-spacing:3px">' + code + '</b></p>' +
    '<p>Use the dashboard during the 24 hours to post progress at each checkpoint and to submit your public GitHub repository at the end. Keep the code private; if you lose it, ask the organisers to resend it.</p>';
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
function teamLogin_(b) {
  const c = CacheService.getScriptCache(); const fails = Number(c.get('tfails') || 0);
  if (fails >= 30) return { ok: false, error: 'Too many attempts. Try again in 10 minutes.' };
  const email = clean_(b.email, 120).toLowerCase(); const code = String(b.code || '').replace(/\D/g, '');
  const r = regs_().find((x) => x['Status'] === 'Shortlisted' && (leaderEmail_(x)[0] || '') === email);
  const stored = r ? String(r['Dashboard code'] || '') : '';
  const [salt, h] = stored.split(':');
  if (!r || !salt || hash_(salt, code) !== h) { c.put('tfails', String(fails + 1), 600); Utilities.sleep(700); return { ok: false, error: 'Wrong email or access code. Only the team leader of a shortlisted team can log in. Lost the code? Ask the organisers to resend it.' }; }
  const token = Utilities.getUuid(); c.put('ttok_' + token, r['Team ID'], 12 * 3600);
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
  return { ok: true, now: new Date().toISOString(), team: { teamId: r['Team ID'], name: r['Team name'], problemId: r['Problem ID'], members: members_(r).map((m) => m.name) }, checkpoints: checkpoints_(), updates: mine, github: ghOf_(r), finalOpen: finalOpen_(r) };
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
  const teams = regs_().filter((r) => r['Status'] === 'Shortlisted').map((r) => ({ teamId: r['Team ID'], team: r['Team name'], problemId: r['Problem ID'], leader: leaderEmail_(r)[0] || '', hasCode: !!r['Dashboard code'], github: ghOf_(r), override: over.indexOf(r['Team ID']) >= 0 }));
  return { ok: true, checkpoints: checkpoints_(), teams, rows };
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
function listViewers_() { return { ok: true, viewers: viewers_().map((v) => ({ username: v.username, name: v.name, active: v.active !== false, created: v.created })) }; }
function saveViewer_(b) {
  const u = clean_(b.username, 40).toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (u.length < 3) return { ok: false, error: 'Username: at least 3 letters or numbers.' };
  const list = viewers_(); const ex = list.find((v) => v.username === u);
  if (!ex && String(b.password || '').length < 6) return { ok: false, error: 'Password: at least 6 characters.' };
  const v = ex || { username: u, created: new Date().toISOString() };
  v.name = clean_(b.name, 80) || v.name || u; v.active = b.active !== false;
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
  const teams = regs_().map((r) => ({
    teamId: r['Team ID'], team: r['Team name'], submittedAt: r['Submitted at'] instanceof Date ? r['Submitted at'].toISOString() : String(r['Submitted at'] || ''),
    problemId: r['Problem ID'], problemTitle: r['Problem title'], size: r['Team size'], status: r['Status'] || 'Submitted',
    feePaid: r['Fee paid'] === true || String(r['Fee paid']).toUpperCase() === 'TRUE', mentor: r['Mentor'] || '', mentorDept: r['Mentor dept'] || '',
    ppt: r['PPT link'] || '', folder: r['Team folder'] || '',
    members: members_(r).map((m) => ({ name: m.name, roll: m.roll, branch: m.branch, batch: m.batch, year: m.year, section: m.section, phone: m.phone.replace(/^'/, ''), email: m.email, idCard: m.idCard })),
  }));
  return { ok: true, name: (viewers_().find((v) => v.username === u) || {}).name || u, teams, at: new Date().toISOString() };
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
  return Object.assign(listPayments_(), { name: v.name, canEmail: truthy_(settings_().financeCanEmail), at: new Date().toISOString() });
}
function financeDecide_(b) {
  let v; try { v = finUser_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  return decidePayment_(Object.assign({}, b, { by: v.name + ' (finance)' }));
}
function financeSend_(b) {
  let v; try { v = finUser_(b.token); } catch (e) { return { ok: false, error: e.message, expired: true }; }
  if (!truthy_(settings_().financeCanEmail)) return { ok: false, error: 'Confirmation emails are sent by the admin.' };
  return sendPayConfirm_(b);
}
