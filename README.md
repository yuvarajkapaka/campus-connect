# Campus Connect

**The college notice board, brought online.** Notices, events, team-finding, lost and found and chats for students, plus the academic side of campus: attendance registers, marks and results, and fee payments, each seen differently by students, faculty and the academic office.

> **Live demo: [campus-connect-9mv5.onrender.com](https://campus-connect-9mv5.onrender.com)** · sign in with one click as a student, a faculty member or the office. No sign-up needed. It runs on Render's free plan, so the first visit after a quiet spell can take up to a minute to wake up.

![The board, signed in as a student](docs/screenshots/02-board.png)

---

## Try it as three different people

| Role | Account | What to look at |
|---|---|---|
| **Student** | Ananya Reddy, CSE-3A | Attendance (she is short in one subject), her marksheets and CGPA, paying a fee and printing the receipt |
| **Faculty** | Dr. Lakshmi Narayanan | Taking attendance for today's period, entering marks for DBMS |
| **Academic office** | Admin | The shortage list, publishing semester 5 results, raising a fee for a whole section, pinning a notice |

The sign-in page has a button for each. Every demo password is `campus123`.

## What it does

**Community**
- **Board:** notices with replies, saves, categories and links that open straight to a notice. You can edit or take down your own; the office can take down anyone's, and the author is told. Faculty and office notices are tagged, and the office can pin to the top.
- **Events:** tickets with RSVP, grouped into today, this week and later.
- **Team Finder:** sticky-note requests with skill chips. "I'm in" opens a chat with the poster.
- **Lost & Found:** polaroid cards, with a photo if you have one. "That's mine" messages whoever found it.
- **Chats:** one-to-one messages with unread counts.
- **Notifications:** replies to your notices, new fees, published results and falling below 75% attendance.
- **Search:** <kbd>Ctrl</kbd>+<kbd>K</kbd> or <kbd>/</kbd> searches everything, and <kbd>N</kbd> pins a new notice.

**Academics**
- **Attendance.** Faculty mark a register per period, with everyone present by default because tapping the absentees is faster. Students see each subject against the 75% rule, plus the sum everyone does in their head: *"You can miss 3 more"* or *"Attend the next 9 in a row to get back to 75%."* The office gets a shortage list for condonation.
- **Results.** Faculty enter internal (out of 40) and external (out of 60) marks with live totals and grades. Every change is logged with who, what, from and to. The office publishes a semester once every mark is in, which locks the sheets and shows students a printed-style marksheet with SGPA and CGPA on a 10-point scale.
- **Fees.** Dues appear as challans. Checkout offers UPI, card or net banking and issues a numbered receipt with the amount in words, Indian style ("Sixty-two thousand five hundred rupees only"), that prints cleanly. The office sees collection against what's expected and can raise a fee for a whole section.
- **People.** New sign-ups wait for the office to give them a section and roll number, which is what opens attendance, results and fees to them.

| | |
|---|---|
| ![Student attendance](docs/screenshots/03-attendance-student.png) | ![Statement of grades](docs/screenshots/04-results-student.png) |
| ![Faculty register](docs/screenshots/07-register-faculty.png) | ![Demo checkout](docs/screenshots/05-checkout.png) |
| ![Office shortage list](docs/screenshots/08-attendance-office.png) | ![Team Finder](docs/screenshots/06-team-finder.png) |
| ![Events in dark mode](docs/screenshots/09-events-dark.png) | ![Lost & Found in dark mode](docs/screenshots/10-lost-found-dark.png) |

<p>
  <img src="docs/screenshots/11-phone-board.png" width="260" alt="Board on a phone">
  <img src="docs/screenshots/12-phone-attendance.png" width="260" alt="Attendance on a phone">
</p>

## Decisions worth explaining

**Who sees what is enforced on the server, not hidden in the UI.** Every server action checks the caller's role and ownership: faculty can only mark or grade subjects they teach, students only ever query their own rows, and receipts belong to the student who paid. External marks stay hidden from students until the office publishes.

**Marks have a paper trail.** Any change to a mark writes a log entry with the old value, the new value, who changed it and when. Publishing locks the sheet; after that, changes go through the exam cell.

**The demo keeps itself current.** Seeded data is written relative to the day it was created, so left alone it goes stale: last week's "today" events, a register that stopped days ago, fees going overdue on their own. A small *demo clock* (`src/lib/demo-clock.ts`) carries everything forward once per day:
- past moments shift by the exact time elapsed, so "2h ago" stays "2h ago";
- calendar dates shift by whole days, so a 5 pm event stays at 5 pm;
- class registers shift by whole weeks, so Monday's lecture stays on a Monday, and the gap is backfilled from the timetable using each student's own attendance rate.

**Photos are treated as hostile until proven otherwise.** The browser crops and shrinks them first, which also strips the location data phones embed. The server then checks size and reads the file type from the bytes rather than trusting the label, and only signed-in people can load them.

**Payment is simulated, and says so.** Checkout marks the fee paid without calling a gateway, and every receipt is stamped *demo receipt*. A real deployment would swap `payFee` for a Razorpay order plus webhook verification; nothing else would need to change.

**Designed to not look generated.** The visual brief was a college notice board, not a SaaS template: blue-black fountain-pen ink on exam-paper grey, one marigold accent, 1px rules instead of shadows, and no gradients or emoji icons. Type is Abhaya Libre for headings, Atma for anything handwritten (sticky notes, polaroid captions), Atomic Age only for the wordmark and ticket dates, IBM Plex Sans for UI and JetBrains Mono for metadata. The main pages are checked against WCAG 2.1 AA in both themes by automated tests. The full system is documented at `/styleguide`.

**Things move like what they are.** Notices hang from their pins and swing straight under the cursor; taken down, they fall off the board. Saying yes to an event stamps its ticket and tears the stub. Photos in Lost & Found clear like a developing polaroid, a paid fee slides down to the paid pile, and dialogs grow out of the button you clicked. The navigation marker moves on click instead of waiting for the server. Nothing loops, anything opened from the keyboard appears instantly, and `prefers-reduced-motion` turns movement off.

## Stack

- **Next.js 16** (App Router, Server Components, Server Actions) and **React 19**, in **TypeScript**
- **Tailwind CSS 4**, with design tokens as CSS variables and the default palette switched off
- **SQLite** through Node's built-in `node:sqlite`, with no ORM: around 45 hand-written queries in `src/lib/queries.ts` and `src/lib/academics.ts`
- **Motion** (`motion/react`) for animation and **Lucide** for icons
- Auth is hand-rolled: scrypt-hashed passwords and random session tokens, stored only as SHA-256 hashes, in HTTP-only cookies

## Run it locally

Needs **Node 24** or newer (for `node:sqlite`).

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The database is created and seeded in `./data/campus.db` on first request. Delete that folder, or use **Reset demo data** as the office, to start over.

| Environment variable | Default | What it does |
|---|---|---|
| `DATA_DIR` | `./data` | Where the SQLite file lives |
| `DEMO_CLOCK` | on | Set to `off` to stop carrying demo dates forward |
| `DEMO_DAILY_RESET` | off | Set to `on` to wipe and re-seed once a day instead (used for the public demo) |

## Tests

```bash
npm test                              # rules and demo data, no browser, a few seconds
npx playwright install chromium      # once
npm run build && npm run test:e2e     # the real app in a real browser
```

- **Unit tests** cover grading, the 75% sums (every tally up to 60 classes), Indian number words, photo checks, and the demo data: seeded on 73 dates across a year and carried forward for weeks, it must always leave the demo student short in exactly one subject.
- **Browser tests** walk the main flows as all three roles, check that pages and receipts stay closed to the wrong people, and run axe on the main pages for each role in light and dark.

Browser tests use a throwaway database, never `./data`. GitHub Actions runs everything on each push.

## Deploy

`render.yaml` is a [Render](https://render.com) Blueprint for one free web service. Connect the repository in Render under **New → Blueprint** and it builds with `npm ci && npm run build` and starts with `npm start`.

The free plan's disk is wiped on every restart and deploy. For a public demo that's deliberate: each boot seeds a fresh campus, and `DEMO_DAILY_RESET=on` clears visitors' posts every day.

## Project layout

```
src/
  app/
    (auth)/            sign in, sign up
    (app)/             everything behind sign-in: board, events, team, lost-found,
                       chats, attendance, results, fees, people, notifications,
                       account (one page per feature, with a view per role)
    styleguide/        the design system, every component in light and dark
  components/
    ui/                design-system pieces: tickets, sticky notes, polaroids, meters…
    app/               the shell: nav, right rail, composer, command palette
  lib/
    db.ts              schema, migrations, seeding, connection
    demo-clock.ts      keeps demo dates current
    queries.ts         community reads        actions.ts           community writes
    academics.ts       academic reads         academic-actions.ts  academic writes
    grades.ts          grading, SGPA/CGPA, the 75% sums
tests/
  unit/                rules and demo data
  e2e/                 flows, permissions, accessibility
```

## Status

A portfolio project, not a production system. The parts that would need more before a real college could use it are known and deliberate: a real payment gateway, email verification, password reset, and office tools for creating subjects and sections.
