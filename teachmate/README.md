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

### Option A — Ollama (offline, private, no key)

1. Install Ollama: <https://ollama.com/download>
2. Open a terminal and pull one model:
   ```
   ollama pull llama3.2
   ```
   (`qwen2.5:7b` and `gemma2` also work well.)
3. Leave Ollama running. TeachMate finds it at `http://localhost:11434`.

Everything then works with the internet switched off.

### Option B — Free cloud API (online, any device)

Open **Settings → Free cloud API**, pick a preset and paste a key:

| Preset | Where to get a free key |
|---|---|
| Google Gemini (AI Studio) | <https://aistudio.google.com/apikey> |
| Groq | <https://console.groq.com/keys> |
| OpenRouter (free models) | <https://openrouter.ai/keys> |

Press **Test connection**. The key is stored only in your browser
(`localStorage`) and is sent only to the provider you chose.

With **Auto**, TeachMate uses Ollama when it is running and the cloud key when
it is not — so it works at home and on the road.

---

## 3. Use it

1. **Create** → pick a resource (notes, plan, scheme, quiz, exam, slides, activities).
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
Ollama is not running. Start the Ollama app, then run `ollama list` in a
terminal to confirm models exist.

**Ollama works in the terminal but not in the app**
Restart Ollama with browser origins allowed:
```
set OLLAMA_ORIGINS=*
ollama serve
```

**Cloud test fails with a network/CORS error**
Some providers block direct browser calls. Try Gemini or OpenRouter, or switch
to Ollama.

**"Free-tier rate limit reached"**
Wait a minute, pick a smaller/other model, or switch to Ollama.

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
  index.html            app shell
  assets/styles.css     theme and layout
  assets/data.js        country / class / subject data
  assets/curriculum.js  official NaCCA strand / sub-strand lists
  assets/core.js        storage, settings, download helpers
  assets/markdown.js    offline Markdown renderer + print layout
  assets/ai.js          Ollama + OpenAI-compatible streaming
  assets/app.js         forms, prompts, library, chat
  sw.js                 offline cache (app shell only)
  manifest.webmanifest  installable app metadata
  icon.svg
  start.bat             local server + open browser
```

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
