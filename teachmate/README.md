# TeachMate — free teacher toolkit (no coins)

A local web app that generates classroom-ready material for African curricula:
lesson notes, lesson plans, schemes of learning, quizzes, exams with marking
schemes, teaching slides and classroom activities.

It does the same core job as a teacher-utility app like EduMate Africa, but there
is **no coin, credit, subscription or account system**. You bring your own free
AI engine.

---

## 1. Start it

Double-click **`start.bat`**.

It serves the folder at <http://127.0.0.1:8080/> and opens your browser.
Keep the black window open while you work.

> If Windows warns about running a `.bat`, that is expected — it only starts a
> local web server with Python (or Node if Python is missing).

### Install it like an app

In Chrome or Edge: **⋮ → Cast, save and share → Install page as app**
(or the **Install** button in the app header). It then opens in its own window,
works offline, and can be added to your phone's home screen.

---

## 2. Choose an AI engine (both free)

Open **Settings → AI source**. Default is **Auto**.

> **Built-in server AI (optional).** If you run the app through `server.js`
> (`npm install`, set `GEMINI_API_KEY`, then `npm start` → <http://localhost:3000>),
> TeachMate can use that server-side Gemini connection with no key in the browser.
> Everything below still works with the plain static app (`start.bat`).

### Option A — Ollama (offline, private, no key)

1. Install Ollama: <https://ollama.com/download>
2. Open a terminal and pull one model:
   ```
   ollama pull qwen2.5:3b
   ```
   (`qwen2.5:7b`, `llama3.2` and `gemma2` also work well.)
3. Leave Ollama running. `start.bat` starts it for you if it is installed but not
   running; TeachMate finds it at `http://localhost:11434`.

Everything then works with the internet switched off.

### Option B — Built-in cloud AI (online, optional)

Only available when you run the app through `server.js` (see above). Open
**Settings → AI source → Cloud only** (or leave **Auto** on) and press
**Test connection**.

With **Auto**, TeachMate tries the built-in Cloud AI first and falls back to
Ollama automatically — so the **Generate** button still works on the plain
static `start.bat` setup even if the stored source says "Cloud only". In that
case TeachMate switches the source back to Auto for you.

### Option C — Your own cloud key (Gemini, Groq, OpenRouter or custom)

Open **Settings → AI source → Your own cloud key**, pick a **Provider preset**
(Gemini AI Studio, Groq, OpenRouter, …) and paste the key. The base URL and a
current model are filled in for you; leave the preset on **Custom** to type
your own OpenAI-compatible URL and model.

If the provider answers that the chosen model is not available on your key
(for example, Groq retired an older Llama preset with HTTP 404), TeachMate asks
the provider which models the key can use, switches to the best available chat
model, saves it in Settings and tells you with a toast. **Test connection** does
the same check and names the model it switched to.

---

## 3. Use it

1. **Create** → pick a resource (plan, notes, scheme, quiz, exam, slides, activities).
   The app remembers the resource type you picked last. **Lesson Notes** and
   **Lesson Plan** both generate the official GES Weekly Lesson Notes / Lesson
   Plan sheet — cover page, header grid (with Content Standard and Indicator)
   and the Phase / Duration | Learners Activities | Resources table — whether
   you are online or offline. If an offline model writes loose Markdown instead
   of the exact section headings, TeachMate still lays it out as the GES sheet.
2. Fill in country, class, subject and topic. Country changes the class list and
   the subject suggestions.
3. **Strand and sub-strand are pickers for Ghana, KG is free text, SHS is free
   text.** Pick the subject and class, then choose the strand and sub-strand
   exactly as they appear in the NaCCA curriculum. If your strand or sub-strand
   is not in the list, click **"✎ Type my own"** above the field and type it.
   For other countries or subjects the field stays free text — so you are never
   blocked.
4. Add extra instructions if you want (chips at the bottom of the form).
5. **Generate** (Ctrl+Enter). **Stop** keeps whatever has been written so far.
6. **Save** to the Library, **Copy**, **Download .md**, or **Print → Save as PDF**.
   Word (.doc) and PDF exports are built in and work offline.

**Weekly Pack** builds a whole week in two steps: set country, class, term, week
and tick the subjects you teach (nothing is ticked by default — only the ticked
subjects are sent to the AI, shown in the scheme and offered for lesson plans),
generate one Weekly Learning Scheme covering only those subjects (multi-strand
subjects rotate strands Monday–Friday), then generate the Lesson Plans for each
subject from that scheme. Indicators and content standards are restricted to the
selected class (for example, JHS RME never shows Basic 1–6 indicators). Export
them individually or together as one PDF / Word file.

**Every subject gets all its days.** Small offline models sometimes write the
first subjects in full and then shorten a middle subject to one day. After the
scheme is written, TeachMate checks each selected subject against its scheduled
days; any subject missing a day is regenerated on its own (one compact
single-subject prompt, one retry, then merged back in its original place). The
toast tells you when subjects were completed, or which ones are still missing if
the model failed twice.

**Pinning an indicator to a day.** In the Weekly Pack setup, the
**Official Strands & Indicators Selector** lets you add a rule for any subject.
Each rule has a **Day** selector: leave it on **Whole week (any day)** for a
general rule, or pick **Monday–Friday** to pin that exact Strand, Sub-strand,
Content Standard and Indicator to that lesson day. Add another rule for the same
subject and day when more than one indicator is taught that day (they are joined
with `; `). Day-pinned rules are written into the scheme and lesson-plan prompts,
included in the weekly schedule (a subject gains a lesson if needed), and are
also applied after generation so the scheme preview, lesson plans and exports
show the chosen indicator(s) on the chosen day even if the AI places them
elsewhere. Day changes refresh an open scheme preview immediately.

**Indicators** lets you browse the official NaCCA indicators by class, subject,
strand and sub-strand, or search by code or keyword. Copy an indicator or press
**Use in Create** to start a resource with it already filled in.

**Library** keeps everything you save on this device, with search. **Ask** is a
quick chat for lesson ideas and classroom questions.

**Which strand lists are built in?** Ghana only, straight from the NaCCA
curricula:

| Level | Subjects | Source |
|---|---|---|
| JHS 1–3 | English Language, Mathematics, Integrated Science, Social Studies, Computing, Creative Arts and Design, Career Technology, Ghanaian Language, Religious and Moral Education, French, Physical Education | Common Core Programme, Sept 2020 |
| Basic 4–6 | English Language, Mathematics, Science, Our World Our People, Creative Arts, Ghanaian Language, History, Computing, Religious and Moral Education, Physical Education | Standards-Based Curriculum, 2019 |
| Basic 1–3 | the same ten, minus Computing | Standards-Based Curriculum, 2019 |

That is 136 strands and 556 sub-strands across the three levels. Sub-strand lists
cover the whole phase (B1–B3 or B4–B6), so a Basic 2 class can show a sub-strand
that is taught in Basic 3 of the same phase. KG and SHS are not published in a
form that can be listed reliably, so those stay free text — and you can always
type your own.

**Ask** is a plain chat assistant for quick questions ("how do I teach fractions
with bottle caps?").

## 4. Where your data lives

- Saved work: browser `localStorage` on this device.
- API key: same place. It never leaves your browser except in requests to the
  provider.
- **Settings → Your data → Export library** makes a JSON backup. Restore with
  **Import backup**.

Clearing browser data deletes saved work, so export first.

## 5. Troubleshooting

**"Ollama is not reachable"**
Ollama is not running. Start the Ollama app (or `start.bat`, which starts it for
you when installed), then run `ollama list` in a terminal to confirm models exist.
If the saved model name is not installed, TeachMate automatically picks one that
is (preferring `qwen2.5`).

**Ollama works in the terminal but not in the app**
Restart Ollama with browser origins allowed:
```
set OLLAMA_ORIGINS=*
ollama serve
```

**AI source says "Cloud only" but Generate fails on `start.bat`**
The plain static server (`start.bat`) has no `/api/ai` backend. Switch
**Settings → AI source** to **Auto** or **Ollama only** — TeachMate also does
this automatically as soon as it sees Ollama is ready.

**"Built-in AI server is not available on this address"**
You are on the static `start.bat` server. Use Ollama, or launch with
`npm start` (port 3000) and a `GEMINI_API_KEY`.

**It still shows the older TeachMate (no Weekly Pack / old look)**
Older copies shipped a cache-first service worker that keeps serving the old
screen. The current build replaces it automatically and refreshes the page once;
if an old tab is still showing, press **Ctrl+F5** (or close the tab and open
`http://127.0.0.1:8080/` again). Running `start.bat` from this folder always
serves the current version — check that the window title says "Starting
TeachMate on http://127.0.0.1:8080/".

**Print produces a blank page**
Allow pop-ups for `127.0.0.1`, then print again.

**Phone can't reach it**
`127.0.0.1` only works on the same computer. To use it on your phone over Wi-Fi,
run `python -m http.server 8080 --bind 0.0.0.0` and open
`http://<your-PC-IP>:8080` from the phone (allow it through the Windows firewall).
For the AI, the phone must be able to reach the same Ollama or cloud key.

## 6. Files

```
teachmate/
  index.html            app shell (hero, tabs, headings)
  assets/styles.css     theme, layout, illustrations, motion
  assets/img/           original SVG artwork (hero, Weekly, Indicators, Library)
  assets/data.js        country / class / subject data
  assets/curriculum.js  official NaCCA strand / sub-strand lists
  assets/indicators.js  official NaCCA learning indicators (3,300+)
  assets/core.js        storage, settings, download helpers
  assets/markdown.js    offline Markdown renderer + print layout
  assets/ai.js          Ollama + OpenAI-compatible streaming
  assets/app.js         forms, prompts, library, chat
  assets/weekly.js      Weekly Pack generator
  vendor/               bundled jsPDF + AutoTable (offline PDF export)
  sw.js                 offline cache (app shell + artwork + vendor libs)
  manifest.webmanifest  installable app metadata
  icon.svg
  start.bat             local server + open browser
```

The interface uses hand-drawn SVG illustrations stored locally (no CDN, no image
hosting), subtle entrance/hover motion, and an animated aurora background. All
motion is switched off automatically when the device asks for reduced motion,
and print styles hide the hero, cards and decoration so only the document prints.

## 7. Honest limits

- AI output can be wrong. Check facts, marks and curriculum codes before printing
  for a class or an exam.
- This app is independent. It is not affiliated with EduMate, GES, NaCCA, WAEC,
  NERDC, KICD, CAPS, Cambridge or any exam body.
- Strand and sub-strand names are copied by hand from the published NaCCA
  curricula, with light punctuation tidy-ups. They are not copied from any other
  app. If NaCCA revises a document, the picker can lag behind — use "Type my own"
  until it is updated.
- AI models do not have official past papers. Ask for *exam-style* questions,
  not claims of real past papers.
