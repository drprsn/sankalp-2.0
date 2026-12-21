# SANKALP 2.0 — Google backend setup

## ⚡ Update 33 (Survivathon puzzle game · /survivathon)

1. Script → paste `Code.gs` → Ctrl + S → Deploy → Manage deployments → Edit → New version → Deploy.
   **No need to run setup**: the two new tabs “Survivathon Puzzles” and “Survivathon Answers” are created by themselves
   the first time they are used. No other tab is changed; Registrations is only read (Team ID + email at login).
2. Website: copy the zip → `git add .` → `git commit -m "Update 33: Survivathon"` → `git push`.
3. Admin → **Survivathon** → Puzzles → **Add starter puzzles** → **Save puzzles** (50 puzzles in 5 rounds; edit freely).
4. Admin → Survivathon → **Organisers**: add a login for each student organiser who will run the rounds.
5. Before the event: do a practice run, then Points & leaderboard → **Start a fresh game** (old answers are kept in a
   renamed tab). Open the game for teams with **Open for teams** when the Survivathon begins.

- Pages: teams **/survivathon** (Team ID + any member's email; shortlisted teams by default), projector
  **/survivathon/screen** (no login), organisers **/survivathon/host**.
- **Rights:** the admin does everything (puzzles, settings, points, bonus, logins, reset). Organisers can only start,
  close, reveal and extend (+30 s) a puzzle, and see an answer only after it is revealed.
- **Points:** fastest correct teams get the most (default 100 · 80 · 65 · 55 · 50 · 45 · 40 %, then 30 %), double-points
  puzzles count twice, a hint costs 30 %. All of this can be changed in Survivathon → Settings.
- **Fair timing:** the order is the time the server received each answer; every screen counts down on the server's clock.
- Answers are saved without the global lock, so many teams can answer at the same moment. Teams refresh every 3–4 s;
  Google Apps Script handles about 30 requests at once, which is enough for the expected number of teams. Do the
  practice run with as many devices as possible.

## ⚡ Update 32 (approved PPT change replaces and deletes the old PPT · safety notes)

1. Script → paste `Code.gs` → Ctrl + S → Deploy → Manage deployments → Edit → New version → Deploy.
   (If Updates 29–31 were not installed yet, run **setup** once first.)
2. Website: copy the zip → `git add .` → `git commit -m "Update 32"` → `git push`.

- **PPT change:** after the admin approves a request, the leader uploads the new PPT once. The new file gets the same
  name as the original, the sheet's PPT link points to it, and the **old PPT is deleted automatically** (moved to
  Drive trash — restorable for 30 days if ever needed). Judges and the admin see only the new PPT.
- **Access is given by the admin only:** judge, mentor, help desk (/desk) and finance (/finance) logins and team
  dashboard codes can be created, turned off or removed only from the admin panel. There is no self sign-up.
- **Existing registrations are never disturbed:** setup only adds missing columns at the END of the sheet and never
  moves, rewrites or reorders team rows or existing columns (columns are found by their header name, so a column
  inserted by hand is also safe). A full backup copy of the sheet is saved before setup runs. Tested on a sheet with
  existing teams: 0 existing cells changed.

## ⚡ Update 31 (finance team dashboard · /finance)

1. Script → paste `Code.gs` → Ctrl + S → Deploy → Manage deployments → Edit → New version → Deploy.
   (If Updates 29–30 were not installed yet, run **setup** once first.)
2. Website: copy the zip → `git add .` → `git commit -m "Update 31"` → `git push`.
3. Admin → Payments → **Finance team logins**: add a login (name, username, password) for each finance team member.
   Optional: tick “Finance team can also send the confirmation emails”.
4. Share the link **https://sankalp2027.vercel.app/finance** and each member’s login.

What the finance team sees: every shortlisted team (and waitlisted teams that can pay) with amount, transaction ID,
payment screenshot and status; counts; total confirmed vs expected; CSV export. They **Verify · mark paid** or **Reject**.
A verified team is marked paid at once everywhere: Admin → Registrations / Payments, the website shortlist (✓ = fee
paid, place confirmed), the help desk view and the team’s own status check. Every decision records who made it
(e.g. “by Dr. N. Gopi Chand (finance)”). Logins can be turned off, reset or removed any time; passwords are stored only
as salted hashes and are never shown on the website.

## ⚡ Update 30 (fee payment: manual verification only · quick deadline controls)

1. Script → paste `Code.gs` → Ctrl + S → Deploy → Manage deployments → Edit → New version → Deploy (if Update 29 was not
   installed yet, run **setup** once first — see below).
2. Website: copy the zip → `git add .` → `git commit -m "Update 30"` → `git push`.

How fee payment works now:
- The Fee payment section appears on the website **only when the admin switches it on** (Admin → Payments → *Show on
  website*, or Settings → Fee payment). It does not open by itself when registration closes. It closes after the
  **last date to pay**, which the admin can extend any time (Admin → Payments → *Last date to pay*).
- Team leader: Team ID → team, leader, members, amount → pays with the QR code → enters the transaction ID and
  uploads the payment **screenshot (required)** → "Pending verification" (an acknowledgement email is sent).
- Admin → Payments: check the transaction ID and screenshot with the account statement → **Verify · mark paid**
  (no email yet) → **Send confirmation email** (receipt + WhatsApp group link) for one team, or
  **Send confirmation to N paid teams** at once (preview with every recipient first). Reject = the leader is emailed to
  submit again. There is no automatic confirmation.
- Registration closing date: extend it in Admin → Registrations (*Registration closes* → Save date) or Settings.
  PPT change requests stay open at least until registration closes.

## ⚡ Update 29 (one-time PPT re-upload · email check with every recipient · fee payment with QR code)

1. Script → paste `Code.gs` → Ctrl + S → run **setup** (backup first; adds 4 columns at the END of Registrations:
   PPT change, Payment status, Transaction ID, Payment (JSON) — no existing data moves). Deploy → Manage deployments →
   Edit → New version → Deploy.
2. Website: copy the zip → `git add .` → `git commit -m "Update 29"` → `git push`.
3. Admin → Settings → **Fee payment on the website (QR code)**: upload the QR, set payee / UPI ID, last date, choose
   automatic or manual confirmation → Save. Turn on **Show the Fee payment section** when payment should start (it works
   only after registration closes). Set the WhatsApp link (shortlisted) — it is now given after the payment.
4. Admin → Settings → **PPT re-upload**: check the two last times (asking / uploading). Requests appear in Change requests.
5. If you edited the "Shortlisted" email before, open Admin → Emails → Shortlisted and check the payment step.

What is new:
- **PPT re-upload (one time):** website → Team status → Change PPT. Leader asks once → admin approves/rejects once →
  leader uploads a new PPT once. The old file stays in the team folder; "PPT link" points to the new file.
- **Email check before sending:** "Email shortlisted / waitlisted / not shortlisted" (and the shortlist panel) show every
  team that will receive the email — Team ID, team, leader, email, already-emailed — and the exact email for any team.
- **Fee payment:** Team ID → team, leader, members, amount → QR code → transaction ID (+ optional screenshot) →
  automatic: receipt + WhatsApp link at once; manual: Admin → **Payments** → Verify & send receipt / Reject.
  Payments tab: counts, total received, CSV export to match with the bank statement, resend receipt, mark paid.
  Note: a UPI QR code cannot confirm a payment by itself, so automatic mode trusts the transaction ID entered
  (repeats are blocked). Manual verification is safer.

## ⚡ Update 23 (registration data protection · backups · editable section texts · MVGR-only notice)

1. Script → paste `Code.gs` → Ctrl + S → run **setup** (it first saves a full backup copy of the sheet, then installs a
   daily backup; allow the new permission). Deploy → Manage deployments → Edit → New version → Deploy.
2. Website: copy the zip → `git add .` → `git commit -m "Update 23"` → `git push`.

Data safety rules (from now on): registration columns are found by their header names; setup never moves, rewrites or
reorders team rows; new columns are only ever added at the end; a backup copy is saved before every setup and once a day
in Drive folder "SANKALP 2.0 — Backups" (last 30 kept): sheet copy, settings JSON and a copy of every uploaded file. Run **BACKUP** or Admin → Settings → Back up now any time.

## Update 20 (evaluators: judges + faculty mentors, lab locations, Round 2A/2B/2C names)

1. Script → paste `Code.gs` → Ctrl + S → run **setup** (adds Type and Locations columns to the Jury tab) → Deploy → Manage deployments → Edit → New version → Deploy.
2. Website: copy the zip → `git add .` → `git commit -m "Update 20"` → `git push`.

## Update 19 (faculty associates in the sheet · mobile menu fix)

1. Script → paste `Code.gs` → Ctrl + S → run **setup** (adds the **Faculty associates** tab) → Deploy → Manage deployments → Edit → New version → Deploy.
2. Website: copy the zip → `git add .` → `git commit -m "Update 19"` → `git push`.
3. /admin → Team & faculty → Faculty list → **Save faculty list** once (fills the new tab).

## Update 18 (team in the Google Sheet · levels · scrolling volunteers · password code by email)

1. Script *MVGR SANKALP* → `Code.gs` → paste → Ctrl + S → choose **setup** → **Run**.
2. Project Settings → Script properties → add `ADMIN_EMAIL` = the email that receives the password-change code.
3. **Deploy → Manage deployments → ✏ Edit → New version → Deploy.**
4. Website: copy the zip → `git add .` → `git commit -m "Update 18"` → `git push`.
5. /admin → Team & faculty → Organising committee → **Save team** once. This fills the new **Team** tab in the sheet.

## Update 16 (form-based content editing · fields you can add or remove · student email)

1. Script *MVGR SANKALP* (sankalp@mvgrce.edu.in) → `Code.gs` → paste the new file → Ctrl + S →
   **Deploy → Manage deployments → ✏ Edit → New version → Deploy.** (No setup needed.)
2. Website: copy the zip over the local folder → `git add .` → `git commit -m "Update 16"` → `git push`.

## Update 15 (help desk · view-only logins · faculty team changes)

Runs in **sankalp@mvgrce.edu.in** (script *MVGR SANKALP* in Drive folder SANKALP-2027).
1. Script → `Code.gs` → select all → paste the new file → Ctrl + S. (No need to run setup.)
2. **Deploy → Manage deployments → ✏ Edit → Version: New version → Deploy.** The URL stays the same.
3. Website: copy the zip over the local folder → `git add .` → `git commit -m "Update 15"` → `git push`.
4. /admin → **Help desk** tab: pick help desk students, choose the details to show, create view-only logins for /desk.

## Update 14 (judge assignment · leader dashboard · GitHub check · move to sankalp@mvgrce.edu.in)

The full step-by-step guide is in **SANKALP-2.0-Update-14-Guide.pdf**. Short version:

**A. Move to the new account (do this once, before anything else).**
1. Old account (sankalpmvgrce@gmail.com): Admin → Registrations → tick **Pause registration form** → Save.
2. Old account, Drive: share the **Registrations sheet**, the **Teams folder** and the **Website images folder** with
   sankalp@mvgrce.edu.in (Viewer is enough). Old script → Project Settings → Script properties: copy
   SHEET_ID, FOLDER_ID, ASSET_FOLDER_ID.
3. New account: Drive → New → More → **Google Apps Script** → name it *SANKALP 2.0 backend* → paste `Code.gs` → Save.
4. New script → Project Settings → Script properties → add:
   `OLD_SHEET_ID` (= old SHEET_ID), `OLD_TEAMS_FOLDER_ID` (= old FOLDER_ID), `OLD_ASSETS_FOLDER_ID` (= old ASSET_FOLDER_ID),
   `ADMIN_USER` = drprsn, `ADMIN_PASS` = your current admin password. Optional: `GITHUB_TOKEN` (a GitHub token with no scopes).
5. Choose **MIGRATE** → Run → allow access. If the log says *run MIGRATE again*, run it again until it says **MIGRATION COMPLETE**.
   Everything is copied into the Drive folder **SANKALP-2027** and all links are updated.
6. Choose **setup** → Run.
7. **Deploy → New deployment → Web app**, Execute as **Me**, Who has access **Anyone** → Deploy → copy the Web app URL.
8. Website repo: `src/config/event.ts` line 14 → put the new URL in `API_URL` → `git add . / commit / push`.
9. After Vercel finishes: /admin (log in again) → check teams and files → untick **Pause registration form** → Save.
   Keep the old sheet and script as a backup; do not delete them.

**B. New features**
- **Jury → Assign teams to judges:** pick a round, tick teams per judge, or *Auto-distribute evenly* → Save assignments.
  Judges see and score only their teams.
- **Team dashboard:** only the team leader, with the leader's email + a 6-digit code. The code is in the Shortlisted
  email. Progress → *Resend code* gives a new code (old one stops working). *Send codes to leaders without one* for
  teams shortlisted before this update.
- **GitHub check:** the final submission must be a public repository with code pushed after Hour 0. Judges cannot give
  final marks until it is verified. Progress → *re-check* / *Re-check all* / *override* (only for genuine problems).
  A push after code freeze is flagged in red.
- **Student team:** roll number, department, fixed role, functionality, contact number (shown on the website only if
  *Show number on website* is ticked), LinkedIn, website, description. Volunteers now show as cards like the others.


## Earlier updates (10–13)

(Before 10 Dec 2026 this ran in the old sankalpmvgrce@gmail.com account. It now runs in **sankalp@mvgrce.edu.in**.) All of this runs in the backend account (the one that owns the sheet and the script). Emails are sent from it.

1. Open **SANKALP 2.0 backend** → `Code.gs` → select all → paste the new `apps-script/Code.gs` → **Ctrl + S**.
2. Choose **`setup`** → **Run**. This adds two new columns to the Registrations sheet: **Mentor** and **Mentor dept**. (Safe to run again — it never deletes data.)
3. **Deploy → Manage deployments → ✏ Edit → Version: New version → Deploy.** The URL stays the same.
4. Website **/admin → Settings → "Reset to website defaults"** so the new dates show (registration closes 19 Dec, shortlist 21 Dec).

### What is new
- **Round 1 mentor (optional):** teams choose Yes/No → department → faculty member. Each mentor takes at most 2 teams
  (Settings → Round 1 mentors). Per-person limits or "not available": Team & faculty → Round 1 mentor limits.
  Move a team to another mentor in Registrations → Mentor column → Save.
- **Emails:** the Round 1 submission confirmation goes to **every member**. Shortlist / waitlist / not-shortlisted
  emails go to the **team leader only**.
- **Shortlist from marks:** Registrations → "Shortlist from Round 1 marks" → choose Top N or a cut-off → check the
  preview → Apply & email leaders. Round 1 marks are never shown on the website.
- **Website switches (Settings → Registration and results):** show shortlist, show Round 1 submissions list,
  show event-day scoreboard.
- **Posters:** Content → Intro posters (upload images, text, button).

### Update 12 additions
- **Schedule:** Content → Event-day schedule — edit, add or delete rows (bin icon), then Save.
- **Delete a response:** Registrations → bin icon at the end of the row → type the Team ID. The row is removed and the
  team's Drive folder (PPT + ID cards) goes to Drive trash (restorable for 30 days).
- **Team IDs:** the next team gets the highest remaining number + 1. After deleting all test teams it starts again at
  SANKALP201. Change the starting number in Settings → Registration and results.
- **Files** are saved as `SANKALP201_Team_Name.pptx` and `SANKALP201_Team_Name_ID_M1_<roll>.jpg`.
- **Team names** must be unique (capitals, spaces and symbols are ignored). The form shows "Already taken" live.
- **PPT template / rule book / consent letter:** Settings → Links and contact → Upload.
- **Round 1 marks** are out of 50.

### Email limit
A free Gmail account can send to about **100 recipients per day**. A team of 4 uses 4. If the limit is reached,
the confirmation is not lost: click **Registrations → "Send pending registration emails"** the next day.

---

# First-time setup (about 15 minutes)

This connects the website to **your** Google account:

- Registrations go to a **Google Sheet** ("SANKALP 2.0 — Registrations")
- PPTs go to a **Google Drive folder** ("SANKALP 2.0 — Round 1 PPTs")
- The **admin panel** (`https://sankalp2027.vercel.app/admin`) can change dates, logos, text, announcements, problem statements, team, gallery and FAQ, set Shortlisted / Waitlisted, and email WhatsApp group links.

Use the Google account that should own the data (now sankalp@mvgrce.edu.in).

---

## Step 1 — Create the script

1. Open <https://script.google.com> → **New project**.
2. Rename it (top left) to `SANKALP 2.0 backend`.
3. Delete everything in `Code.gs`, then paste the full contents of **`apps-script/Code.gs`** from this folder. Press **Ctrl + S**.

## Step 2 — Run setup once

1. In the toolbar, choose the function **`setup`** and click **Run**.
2. Click **Review permissions** → choose your account → **Advanced** → **Go to SANKALP 2.0 backend (unsafe)** → **Allow**.
   (Google shows "unsafe" for every personal script; it is your own code.)
3. Open **Execution log**: it shows the links to the new Sheet and Drive folder.

## Step 3 — Set the admin login (kept secret, not in the code)

1. Left menu → **Project Settings** (gear icon) → scroll to **Script properties** → **Add script property**.
2. Add two properties:

| Property | Value |
|---|---|
| `ADMIN_USER` | your admin username |
| `ADMIN_PASS` | your admin password |

3. Click **Save script properties**.

> The password is stored only here, inside your Google account. It is never written in the website code, which is public on GitHub.

## Step 4 — Deploy as a web app

1. Top right → **Deploy** → **New deployment**.
2. Gear icon next to "Select type" → **Web app**.
3. Description: `v1` · **Execute as: Me** · **Who has access: Anyone**.
4. Click **Deploy** → copy the **Web app URL** (ends with `/exec`).

## Step 5 — Connect the website

1. Open `src/config/event.ts` and paste the URL:
   ```ts
   export const API_URL = 'https://script.google.com/macros/s/XXXXXXXX/exec';
   ```
2. Push:
   ```bash
   git add .
   git commit -m "Connect registration backend"
   git push
   ```
3. After Vercel updates, open `https://sankalp2027.vercel.app/admin` and log in.

## Step 6 — Test once

1. On the website, register a test team with a small PPT.
2. Check: a row appears in the Sheet, the PPT is in the Drive folder, and the leader email gets a confirmation with the Team ID.
3. Delete the test row from the Sheet and the test file from Drive.

---

## Using the admin panel

| Tab | What you can do |
|---|---|
| **Registrations** | See all teams, open PPTs, set status (Submitted / Shortlisted / Waitlisted / Not shortlisted), tick **Paid**, export CSV, publish results, email teams |
| **Settings** | Dates and times, pause registration, WhatsApp links (private), payment link, prize pool, fee, logos (upload), contact links |
| **Announcements** | Add / edit / delete updates; each appears at its date and time |
| **Content** | Edit lists as JSON: screening problems, **event-day problems (hidden until reveal time)**, key dates, schedule, team, judges, gallery, FAQ, winners. "Upload photo → get link" gives an image link for team or gallery photos |

### Shortlisting day (18 Dec)

1. **Registrations** → set each team's status → **Save changes**.
2. **Settings** → paste the WhatsApp group links (shortlisted, waitlisted) and payment link → **Save**.
3. **Registrations** → **Publish results** (the shortlist appears on the website).
4. Click **Email shortlisted**, then **Email waitlisted** (and **Email not shortlisted** if you wish).
   Teams can also check their status on the website with Team ID + leader email; shortlisted teams see the **Join WhatsApp group** button.

### Event day (8 Jan)

**Content → Event-day problem statements** → paste the list (2 per department) → **Save** before 1:40 PM.
The server keeps them hidden until the reveal time set in Settings, then the website shows them automatically.

---

## Good to know

- **Email limit:** emails go to **every team member**, so each team email uses 2–4 of the daily quota. A free Gmail account allows about **100 recipients per day**; a Google Workspace account (for example an @mvgrce.edu.in account) allows about **1,500**. For many teams, run the backend from a Workspace account. If the quota runs out, registrations are still saved; use **Send pending registration emails** the next day. Teams already emailed are always skipped.
- **Team IDs** are SANKALP201, SANKALP202, … Each team gets its own Drive folder with the PPT and every member's ID card.
- **PPT links** are viewable by anyone who has the link (needed for the jury preview). ID cards stay private.
- **Change requests:** one per team (team name or one member). Admin → Change requests → Approve applies it to the Sheet and emails all members.
- **Jury:** Admin → Jury → add a judge (username, password, rounds). Share `https://sankalp2027.vercel.app/jury` with them. Removing a judge ends their access immediately; their scores stay.
- **File limit:** PPT/PDF up to 10 MB.
- **Checks done by the server:** registration window, required details, 10-digit mobile, valid email, team name not repeated, **one team per roll number**, file type and size.
- **Changing the code later:** after pasting a new `Code.gs`, use **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. The URL stays the same.
- **Admin sessions** last 6 hours. After 10 wrong passwords, login is blocked for 10 minutes.

## Update 25 — editable emails with preview (includes updates 23 and 24)
- New admin tab **Emails**: change the subject and words of the registration email, the three Round 1 result emails and the dashboard-code email. Placeholders such as {teamName}, {teamFee}, {paymentLink} are filled for each team. "Original text" brings back the default.
- Before any result email is sent (Shortlist → Apply & email, or Email shortlisted / waitlisted / not shortlisted), a preview opens showing the exact email for one team, with **Edit text**. Nothing is sent until you click **Looks good — send**.
- Saved texts live only in Config → emailTemplates. They are never sent to the public website.
- No change to the Registrations columns or rows.

## Update 34 — admin control for results, payment, consent, crew, certificates (includes Update 33 Survivathon)

Existing registrations are safe: new columns are added at the right end of the Registrations sheet; nothing is moved or cleared.

### Deploy
1. Paste the new `Code.gs` into the Apps Script editor and save.
2. Run `setup()` once. Google asks for permission again (the script now also uses Drive and UrlFetch to turn PPTs into PDFs for the jury and to make consent-form PDFs). Allow it.
3. Deploy → Manage deployments → Edit → **New version** → Deploy. The web-app URL stays the same.
4. Push the website files to GitHub; Vercel builds by itself.

### Before results go out
- Settings → Payment: enter the **UPI ID** and **payee name**. Test the QR with ₹1 from a phone (some UPI apps limit a pre-filled amount on personal UPI IDs).
- Settings → Payment: the payment section on the website shows only when you turn it on. After 25 Dec 11:59 PM it closes by itself; late payment only for teams you approve.
- Dashboard tab → **Prepare all PPTs as PDF**, so judges open PPTs without Drive permission requests.

### What only the admin can do
- Publish results (shortlist count, tie choice, waitlist, include marks in email or not — marks are never on the website).
- Every email that the admin starts is shown first with the full team list. Emails → **Send an email now** sends any email to one team, picked teams or a whole group.
- Cross-check finance-verified payments before the WhatsApp link email. Finance cannot undo a confirmed payment and cannot send emails.
- Release unpaid seats and offer them to the next waitlisted teams.
- Turn on ID-card checking for the help desk, consent-form upload, crew page, team dashboard in the menu, member change requests.
- Certificates: upload the Principal and Director signatures, pick a design, preview, make PDFs, then email.

### New pages
`/consent` (consent team), `/crew` (organisers, coordinators, volunteers — login with roll number; you can change passwords), `/verify` (public certificate check).

### Security
- Admin username and password live only in Script properties `ADMIN_USER` / `ADMIN_PASS`. No password or contact number is in the website code.
- All login passwords are stored as hashes; no list returns them. Password boxes are masked.
- Admin, finance, desk, jury, consent, crew and team pages are not indexed by search engines and cannot be framed.

## Update 35 — team sizes, criteria-wise score tabs, Evaluation tab, crew team list
- **Dashboard:** cards for 2-, 3- and 4-member teams; click one to see those teams with a status filter and search. Registrations and the help desk page have a team-size filter too.
- **Sheet tabs:** "Round 1 Scores" and "Round 2 Scores" (2A, 2B, 2C) with one column per criterion. They are rebuilt from the "Scores" tab automatically after every judge saves, and by `setup()` or Admin → Jury → **Update sheet tabs**. Do not edit them by hand.
- **Jury → Scores:** criteria-wise averages per team, and each judge's criteria marks in brackets. The CSV export includes the criteria.
- **Evaluation tab:** assigning teams to judges moved here from the Jury tab.
- **Crew page:** Admin → Crew & duties → "Shortlisted teams & venues" Show/Hide. Crew see shortlisted teams (names and branches only, no phones or emails) with their Round 2 lab, filtered by round, venue and team size. The lab comes from the judge each team is assigned to in the Evaluation tab.

## Update 36 — results in three confirmed steps, no QR in email

Admin → Registrations → **Round 1 results · shortlist**:

1. **Save results** — type how many teams to shortlist; the panel shows teams *and* students. Confirm to save statuses only. Nothing goes to the website and no email is sent.
2. **Show results on the website** — tick what the public page shows (shortlist, waitlist, leader, department, problem ID, fee-paid tick, Team status lookup) and whether the **help desk** and **crew** see results (both off by default). *Review what will be shown* → *Confirm: show results now*. Can be hidden again.
3. **Email the team leaders** — choose groups and marks: none, total, or criteria-wise + total. Preview, then send. Teams already emailed are skipped.

Emails carry **no QR code**. The shortlisted email gives the amount and the link to the website's Fee payment section; there the team enters its Team ID and sees its exact amount and the QR. Turn on the Fee payment section (Payments tab) before step 3.

After pasting Code.gs: run `setup()` once, then Deploy → Manage deployments → Edit → New version. Existing registrations are not changed.

## Update 37 — event-day problems in the team dashboard, Survivathon login, parent calls, QR

- **Shortlist panel**: every group shows how many 2-, 3- and 4-member teams it has (step 1, saved results, email step).
- **Team dashboard login**: Team ID + the 6-digit code emailed to the team leader (the leader's email still works too).
- **Survivathon**: team leader only, with the same Team ID + dashboard code. Member emails no longer open it. Admin test codes (Progress → Test the team dashboard) work for both.
- **Event-day problems** (Admin → **Event problems**): add the problems there. They are never sent to the public website. At *Problems open in team dashboards at* (Settings or the Event problems tab) every shortlisted team sees all departments' problems in its dashboard and may pick any one within *Minutes to choose* (default 60; *Open now* and *Give more time* buttons). After the team confirms, the choice is locked, the other problems disappear and the dashboard shows only that problem, its checkpoints, a progress bar and alerts. Only the admin can set, change or clear a team's problem. Stored in the new column **Event problem (JSON)** at the end of Registrations. Round 2 judges and the crew see the chosen problem.
- **Alerts** (Admin → Event problems): messages shown at the top of team dashboards, to all teams or chosen Team IDs, now or from a set time. Dashboards also remind teams of time left to choose, checkpoints due and GitHub not verified.
- **Consent form PDF**: MVGR and SANKALP logos at the top (from `/logos/*-pdf.png` on the website — push the website first), a medicines and health box (the parent makes sure the student carries any medicines), a parent mobile line and the help desk names and numbers (Admin → Help desk). New text boxes in Admin → Consent forms.
- **Parent calls by the crew**: Admin → Crew & duties → *Parent calls (teams)*: `all` or Team IDs / ranges (`201-230, 245`). Only that person sees those parents' names and numbers (from the consent forms) at /crew and records each call (reached / not reached + note). The same call log appears in Admin → Consent forms and on /consent.
- **Payment QR**: larger and sharper (whole pixels, proper white border), *Enlarge QR* full-screen view and *Download QR*. Under the QR: "your UPI app must show the name …" — set **Account holder name** in Settings exactly as UPI apps show it after scanning.

After pasting Code.gs: run `setup()` once (adds the new column; existing rows are not changed), then Deploy → Manage deployments → Edit → New version.
