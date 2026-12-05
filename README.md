# SANKALP 2.0 — Official Website

24-hour offline software hackathon · Department of CSE, MVGR College of Engineering (Autonomous), Vizianagaram
**Fri 8 Jan 2027, 2:00 PM → Sat 9 Jan 2027, 2:00 PM** · In collaboration with HackerRank

Built with Vite + React + TypeScript + Tailwind CSS + Framer Motion. No backend, no database — a static site that deploys free on Vercel.

---

## 1. Run it on your computer

Needs **Node.js 18 or newer** (check with `node -v`).

```bash
npm install
npm run dev        # opens http://localhost:5173
```

To test the production build:

```bash
npm run build
npm run preview    # opens http://localhost:4173
```

**Preview any moment of the event:** add `?now=` to the URL, for example
`http://localhost:5173/?now=2027-01-08T23:30:00%2B05:30` shows the site as it looks at 11:30 PM on Day 1 (live countdown, "Now" highlight in the schedule).

---

## 2. Push to GitHub

1. Create an **empty** repository on GitHub (no README, no .gitignore), e.g. `sankalp-2.0`.
2. In this folder run:

```bash
git init            # skip if the folder already has a .git folder
git add .
git commit -m "SANKALP 2.0 website"
git branch -M main
git remote add origin https://github.com/<your-username>/sankalp-2.0.git
git push -u origin main
```

---

## 3. Deploy on Vercel

1. Go to <https://vercel.com> → sign in with GitHub.
2. **Add New → Project** → import the `sankalp-2.0` repository.
3. Vercel detects **Vite** automatically (settings are also in `vercel.json`):
   - Build command: `npm run build`
   - Output directory: `dist`
4. Click **Deploy**. You get a link like `https://sankalp-2-0.vercel.app`.

Every later `git push` to `main` redeploys the site automatically.

To use the existing project (`sankalp-2-0-beige.vercel.app`): open it in Vercel → **Settings → Git** → connect this repository, or push this code to the repository that project already uses.

---

## 4. Registration backend and admin panel

The website has its own registration form (team, batch and contact details + PPT upload), a team status check, and an admin panel at **`/admin`**.
They need a free Google Apps Script backend that saves to **your** Google Sheet and Drive.
**Follow `apps-script/README.md`** (about 15 minutes), then set `API_URL` in `src/config/event.ts`.

Until `API_URL` is set, the site works normally with the values in the files below, and the form shows "opening soon".

## 4b. What to edit before going live

All event facts live in **two files**. You do not need to touch any other code.

### `src/config/event.ts`

| What | Where | Notes |
|---|---|---|
| Registration Google Form | `LINKS.registration` | While empty, the button shows "Form opening soon". After 14 Dec 11:59 PM it switches to "Registration closed" by itself. |
| Screening problem statements | `LINKS.problemStatements` | Drive/PDF link |
| Round 1 PPT template | `LINKS.pptTemplate` | Put the file in `public/docs/` and use `'/docs/round1-template.pptx'` |
| Consent letter, rulebook | `LINKS.consentLetter`, `LINKS.rulebook` | Optional |
| Key dates | `KEY_DATES` | Status (Done / Now / upcoming) updates automatically |
| Event-day schedule | `SCHEDULE` | Start (2:00 PM Fri) and code freeze (2:00 PM Sat) are fixed; other slots are planned timings — adjust as needed |
| Prize pool, fee | `EVENT.prizePool`, `EVENT.feePerParticipant` | |
| Rules, facilities, FAQ | `RULE_GROUPS`, `FACILITIES`, `FAQ` | |

### Other data files (in `src/data/`)

| File | What it controls |
|---|---|
| `problems.ts` | Round 1 problem statements (ID, theme, departments, details). **The current list is a draft — review or replace it.** |
| `results.ts` | Shortlisted teams, waitlisted teams (team name + leader), final winners. Lists appear from `RESULTS_PUBLISH_AT` (18 Dec, 10 AM). |
| `updates.ts` | Announcements. Each appears automatically on its date; the newest also shows in the hero. |
| `gallery.ts` | Slider photos. Put files in `public/gallery/` with the listed names. Until then a "Photo coming soon" slide shows. |

### `src/data/team.ts` — organising team with photos

1. Copy photos into `public/team/` (see `public/team/README.md`).
2. Add or edit entries, e.g.
   ```ts
   { name: 'K. Example', role: 'Student Organiser · F1 & F3', dept: 'CSE · IV', photo: '/team/k-example.jpg', linkedin: 'https://www.linkedin.com/in/k-example' },
   ```
   Groups: Leadership (Director, Principal, HODs) · Faculty Organisers · Faculty Coordinators · Student Organisers · Student Coordinators · Student Volunteers.
   `linkedin` adds a LinkedIn button, `website` a globe button; tapping the photo opens the profile.
   Download the photo and keep it in `public/team/` — LinkedIn image links expire.
3. A card with no photo (or a wrong file name) shows the person's initials — the site never breaks.
4. Groups with no members are hidden automatically.

---

## 5. Features

- Animated hero with interactive network background, letter-by-letter title and a **phase-aware countdown** (registration closes → hackathon starts → code freeze → done)
- **Add to calendar** (.ics) and **Share** buttons
- Key-dates timeline with automatic Done / Now status and scroll-drawn progress line
- How-it-works steps, Round 1 PPT structure, Round 2 day plan
- Hour-by-hour schedule with Day 1 / Day 2 tabs, 24-hour progress bar and live "Now" highlight
- Prize pool with count-up, evaluation criteria (Round 1 / Final) with animated bars, team **fee calculator**
- Rules accordion, facilities, what-to-bring list
- Organising team with photo cards (initials fallback), function teams
- **Readiness checklist** that saves progress on the student's device
- Searchable, filterable FAQ
- Scroll progress bar, active-section nav, mobile menu, back-to-top
- Respects "reduce motion" settings; keyboard and screen-reader friendly

## 6. Folder structure

```
public/
  logos/      MVGR logo (background removed), HackerRank logo
  team/       team photos go here
  docs/       PPT template / PDFs (optional)
src/
  config/event.ts   ← all event facts
  data/team.ts      ← organising team
  sections/         page sections (Hero, Timeline, Schedule, …)
  components/       Navbar, shared UI, animated canvas
  lib/, hooks/      time and phase helpers
```
