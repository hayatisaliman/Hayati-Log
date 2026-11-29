# Hayati Log

![Hayati Log](docs/hero.png)

**Log one row a day. Get a dozen reports for free.**
Write down your plan, state, sleep and to-dos once. Hayati Log turns that single log into multiple reports; sleep charts, work life balance, cycle-phase moods, procrastination patterns and any patterns you want to track. You no longer need five different apps.

> **TL;DR**
> - 📝 **One row per day**: plan, to-dos, state, sleep, habits, notes
> - 📊 **That row feeds every report**: monthly, quarterly, by cycle phase, by habit, by pattern
> - ⏱️ A stopwatch, timer and note in your **Mac menu bar**. Every run lands on today's row (Windows version less tested)
> - 🩸 Built-in **menstrual cycle** tracking
> - 🏷️ **Customisable patterns**: track behaviour, health, lifestyle, anything, with an emoji
> - 🔒 **Private**: Your data stays on your device. No account, no cloud
> - 📩 Import data from Notion and Appflowy app
> - 💾 Optional: Export as markdown or CSV for **Excel and Google Sheets**

![Daily log](docs/daily-log.png)

---

## 🔗 One row, many reports

You fill in a day once. The app does the rest:

| You log | You get |
| --- | --- |
| Wake up and bedtime | Sleep pattern, average sleep, sleep by cycle phase |
| State (High / Mid / Low Dopa, Brainfog…) | A daily state line, state mix by cycle phase, quarterly state trend |
| To-dos you finish, carry or park | Task Patterns: what slips, how long it waits, what slip days have in common |
| Stopwatch runs | Time blocks, work vs rest hours, time by category and group |
| Habit checkboxes | Habit totals per month and quarter, Compare Averages |
| Any column you pick | Shown in the report when you hover a day: turn on **Include report** in its header |

Nothing to set up. Fill in what you like, skip what you don't. The more you log, the sharper the reports get.

---

## 💛 Made for

- **ADHD brains:** See time, track procrastination and dopamine, get reminders.
- **Women:** See how each cycle phase influence other factors.
- **Anyone** Tired of juggling five tracking apps and scatter notes.

---

## ✨ Features

**⏱️ Menu bar stopwatch, timer and note.** One clock you can start from the menu bar, sidebar or any to-do. Every run becomes a time block. The note keeps today's focus in sight.

![Mac menu bar](docs/menu-bar.png)

![Timer check-in](docs/timer-done.png)

**🩸 Cycle tracking.** Mark your period start; the app counts days, shows phases and flags late periods.

**🧠 State and dopamine.** Rate each day with labels you name, like *High / Mid / Low / Super Low Dopa* or *Brainfog*. Labels in the State group join into one line on the report graphs.

**🔁 Reminders.** Daily, weekly or monthly to-dos that appear in your Day Plan on their own.

**↓ → Procrastination, kindly.** Carry a task to tomorrow or park it in Pending. A counter shows how long it's waited.

**🏷️ Custom patterns.** Track anything with an emoji: 🤕 headaches, 📱 doom-scrolling, 🏝️ holidays.

**📊 Reports, built from your rows.** Monthly and quarterly views of habits, sleep, work vs rest, procrastination and your patterns, also by cycle phase. No separate entry: it's all read from the Daily Log.

![Quarterly report](docs/quarterly-report.png)

![Compare averages](docs/compare-averages.png)

![Work and rest, state mix, Pattern Marks](docs/work-rest-state-marks.png)

![Monthly report](docs/monthly-report.png)

![Task patterns](docs/task-patterns.png)

![Daily rhythm](docs/daily-rhythm.png)

![Home](docs/home.png)

![Weekly plan](docs/weekly-plan.png)

![Welcome note](docs/welcome-note.png)

![Settings](docs/settings.png)

![Light theme](docs/light-theme.png)

**✨ Custom Theme.** Upload your font. Choose light or dark theme. Change any data colour. Use your own colour palette.

---

## 🚀 Get started

1. Download the latest from [**Releases**](https://github.com/hayatisaliman/Hayati-Log/releases/latest): `.dmg` for Mac (Apple Silicon), `-setup.exe` for Windows (less tested).
2. Open it. Explore the **example data** and read the **Welcome note**.
3. Ready? Go to Settings ⚙️ → Restore Data → **Delete All Data**, and start your first log.

---

## 🔒 Your data, forever private

- One file on your computer. No account, no cloud.
- Backed up daily (last 7 kept). Export to **CSV**, **JSON** or **Markdown** anytime.
- **⌘Z** undoes almost anything.

---

## 📄 License

[MIT](LICENSE). Free to use, change and share.

---

<details>
<summary><b>🛠️ For developers</b></summary>

### Run

```bash
npm install
npm run tauri:dev
```

`npm run dev` opens it in a browser at http://localhost:5188, reading and writing the same data file as the app.
Add `?demo` to the URL to load the example data without saving anything.

### Build

```bash
npm run tauri:build
```

- Mac app: `src-tauri/target/release/bundle/macos/Hayati Log.app`
- Mac installer: `src-tauri/target/release/bundle/dmg/Hayati Log_<version>_aarch64.dmg`
- Windows: GitHub **Actions → Windows build → Run workflow** (or push a `v*` tag), then download the `hayati-log-windows` artifact. On a Windows machine: `npm run tauri:build:win`.

Installers and `latest.json` are attached to each [GitHub Release](https://github.com/hayatisaliman/Hayati-Log/releases); `release/` is a local staging folder and is not tracked.

### Data notes

- Data file: `~/Library/Application Support/hayati.log/report.json` (Mac), `%APPDATA%\hayati.log\report.json` (Windows).
- Notes are stored one file per note in `notes/`, pasted images in `media/`.
- Only keep one copy open at a time (the app *or* the dev browser tab). Both write to the same file.
- Older versions used a `com.hayati.report` folder. The app renames it to `hayati.log` on first start.

### Import from Notion or AppFlowy

Export the table as CSV (Notion: page **⋯ → Export → Markdown & CSV**, then unzip. AppFlowy: open the table, **Share → CSV**), quit the app, then:

```bash
npm run import -- --dry-run path/to/export.csv
npm run import -- path/to/export.csv
```

One row per day, with a date column. Every other column keeps its own name: it fills the Daily Log column with the same name or becomes a new column, and labels keep their names. If the dates have no year, put the month and year in the file name, e.g. `Nov 2026`. Rows merge into the data file, keeping a copy in `backups/` first. Days that already have data are left alone unless you add `--force`. Works on Mac and Windows; needs Node.js.

### Layout

- `src/lib/` — time parsing, schema and colours, store, undo and saving, sample data
- `src/components/Table.jsx`, `cells.jsx` — the daily log table and its cells
- `src/components/TimeBlocks.jsx`, `TimeBlocksPage.jsx` — time blocks and stopwatch
- `src/components/MonthReport.jsx`, `QuarterReport.jsx`, `Procrastination.jsx` — reports
- `src/components/NoteEditor.jsx`, `NotePanel.jsx` — notes (also used by Weekly Plan and memos)
- `src/components/Sidebar.jsx`, `Settings.jsx` — sidebar and settings
- `src-tauri/` — desktop shell, menu bar (`menubar.rs`), Windows taskbar (`taskbar.rs`), saving and backups

</details>
