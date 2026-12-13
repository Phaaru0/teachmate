/* TeachMate — app shell, forms, prompts, library, chat */
(function () {
  'use strict';

  const TM = window.TM;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ------------------------------------------------------------------ */
  /* Resource types                                                      */
  /* ------------------------------------------------------------------ */
  const TYPES = [
    { id: 'notes', label: 'Lesson Notes', icon: '📘', blurb: 'Full notes with phases, examples and assessment', fields: ['periods', 'periodLen', 'classSize'] },
    { id: 'plan', label: 'Lesson Plan', icon: '🗒️', blurb: 'GES-style plan table with competencies', fields: ['periods', 'periodLen', 'classSize'] },
    { id: 'scheme', label: 'Scheme of Learning', icon: '📅', blurb: 'Week-by-week scheme of work for the term', fields: ['term', 'weekStart', 'weeks'] },
    { id: 'quiz', label: 'Quiz / Class Test', icon: '✍️', blurb: 'MCQ, short answer and true/false with answers', fields: ['count', 'marks', 'difficulty'] },
    { id: 'exam', label: 'Exam + Marking Scheme', icon: '📝', blurb: 'End-of-term paper with full marking scheme', fields: ['marks', 'duration', 'difficulty'] },
    { id: 'slides', label: 'Teaching Slides', icon: '📊', blurb: 'Slide-by-slide outline with speaker notes', fields: ['slides'] },
    { id: 'activities', label: 'Lesson Activities', icon: '🧩', blurb: 'Hands-on, low-resource classroom activities', fields: ['count', 'periods', 'classSize'] }
  ];

  const FIELDS = {
    country: { label: 'Country / curriculum', type: 'select', req: true, opts: () => window.CURRICULA.map(c => c.name) },
    level: { label: 'Class / level', type: 'select', req: true, opts: () => TM.levelsFor($('#f_country') ? $('#f_country').value : TM.settings().country) },
    subject: { label: 'Subject', type: 'input', req: true, list: 'subjectOptions' },
    strand: { label: 'Strand / topic', type: 'topic', req: true, wide: true, ph: 'e.g. Fractions and decimals / Photosynthesis / The 1992 Constitution' },
    substrand: { label: 'Sub-strand / indicator (optional)', type: 'topic', wide: true, ph: 'e.g. B7.1.2.1 Compare and order fractions' },
    term: { label: 'Term', type: 'select', opts: () => ['Term 1', 'Term 2', 'Term 3'] },
    weeks: { label: 'Number of weeks', type: 'number', value: 12, min: 1, max: 14 },
    weekStart: { label: 'Start at week', type: 'number', value: 1, min: 1, max: 14 },
    periods: { label: 'Number of periods', type: 'number', value: 1, min: 1, max: 8 },
    periodLen: { label: 'Period length (minutes)', type: 'number', value: 40, min: 20, max: 120 },
    classSize: { label: 'Class size (learners)', type: 'number', value: 40, min: 5, max: 150 },
    count: { label: 'Number of questions', type: 'number', value: 10, min: 3, max: 40 },
    marks: { label: 'Total marks', type: 'number', value: 50, min: 10, max: 100 },
    duration: { label: 'Exam duration (minutes)', type: 'number', value: 90, min: 20, max: 240 },
    difficulty: { label: 'Difficulty', type: 'select', opts: () => ['Mixed (recommended)', 'Easy', 'Standard', 'Challenging'] },
    slides: { label: 'Number of slides', type: 'number', value: 12, min: 4, max: 30 },
    language: { label: 'Language of instruction', type: 'select', opts: () => window.LANGUAGES },
    extra: {
      label: 'Extra instructions (optional)', type: 'textarea', wide: true, chips: true,
      ph: 'e.g. Use market examples, include group work, keep it to one page, no calculators'
    }
  };

  const CHIPS = [
    'Use local examples', 'Include group work', 'Low-cost materials only',
    'Add core competencies', 'Support slow learners', 'Add extension tasks',
    'Bilingual explanations', 'Exam-style questions'
  ];

  /* ------------------------------------------------------------------ */
  /* Prompts                                                             */
  /* ------------------------------------------------------------------ */
  const SYSTEM = [
    'You are TeachMate, an experienced curriculum specialist and teacher trainer who prepares classroom-ready materials for schools in Africa.',
    'Follow the official curriculum and terminology of the stated country (for example Ghana GES/NaCCA, Nigeria NERDC, Kenya KICD/CBC, South Africa CAPS, or Cambridge International).',
    'Write for the stated class level in clear, simple English. If another language of instruction is requested, write learner-facing text in that language and keep technical terms in English in brackets.',
    'Use low-cost teaching and learning resources that are genuinely available in an African classroom.',
    'Use local names, places, markets, foods, prices and everyday examples that learners recognise.',
    'Be concrete and accurate. Never invent official document numbers, circulars, page references or policy quotes.',
    'Do not write a preamble, an apology, a closing note or any meta-comment. Do not mention that you are an AI. Output only the finished Markdown document.'
  ].join(' ');

  const CHAT_SYSTEM = [
    'You are TeachMate, a practical teaching assistant for teachers in Africa.',
    'Give short, concrete, classroom-ready answers. Show example questions, activities, phrasing or mark allocations when useful.',
    'Respect the teacher\'s curriculum and class level. Keep answers in plain English.',
    'If a request is ambiguous, make a sensible assumption and state it in one short line.'
  ].join(' ');

  function num(v, d) { const n = Number(v); return isFinite(n) && n > 0 ? n : d; }

  function specFor(type, f) {
    const periods = num(f.periods, 1);
    const periodLen = num(f.periodLen, 40);
    const minutes = periods * periodLen;
    const starters = Math.max(3, Math.round(periodLen * 0.12));
    const close = Math.max(3, Math.round(periodLen * 0.15));

    switch (type) {
      case 'notes':
        return [
          'Write complete, ready-to-teach LESSON NOTES.',
          '',
          'Use exactly these headings and order:',
          '# ' + (f.strand || 'Lesson') + ' — Lesson Notes',
          'A two-column Markdown table with rows: Class | Subject | Strand | Sub-strand | Content Standard | Indicator | Core Competencies | Key Words | Duration.',
          '## Learning Objectives — 3 to 5 measurable objectives, each starting "By the end of the lesson, the learner will be able to…".',
          '## Teaching and Learning Resources — a bullet list of real, cheap materials.',
          '## Starter (' + starters + ' minutes) — exactly what the teacher says and does, with 2 activating questions and their expected answers.',
          '## Lesson Development — a table with columns: Phase and Time | Teacher Activity | Learner Activity | Assessment. Use three phases only: Introduction, Core Content (2–3 steps), Conclusion. The times must add up to ' + minutes + ' minutes.',
          '## Key Content Notes — explain the content plainly: definitions, 2 or 3 worked examples, and 2 common misconceptions with the correction.',
          '## Class Activity — one activity all learners do, with instructions.',
          '## Assessment — 5 questions with expected answers, mixing recall, application and one higher-order question.',
          '## Differentiation — support for struggling learners and extension for fast learners.',
          '## Homework — short, practical, doable without internet.',
          '## Teacher\'s Notes — 3 reflection prompts plus any safety or classroom-management tip.',
          '',
          'Class size: ' + num(f.classSize, 40) + ' learners.'
        ].join('\n');

      case 'plan':
        return [
          'Write a LESSON PLAN a head teacher can sign, in the standard African school format.',
          '',
          'Structure:',
          '# Lesson Plan — ' + (f.strand || f.subject),
          'A two-column table with rows: School | Teacher | Class | Subject | Strand | Sub-strand | Content Standard | Indicator | Week Ending | Duration | Class size.',
          '## Core Competencies and Values — bullet list of 3–5 specific competencies.',
          '## Learning Objectives — 3 objectives beginning "By the end of the lesson, the learner will be able to…".',
          '## Teaching and Learning Resources',
          '## Lesson Development — a table with columns: Phase and Time | Teacher Activity | Learner Activity | Assessment. Phases: Starter, Main teaching (2–3 steps), Conclusion. Total time = ' + minutes + ' minutes over ' + periods + ' period(s).',
          '## Assessment and Evaluation — 3 questions with expected answers.',
          '## Differentiation',
          '## Remarks / Assignment',
          '## Signature lines — "Teacher:" and "Head teacher:" as plain lines.',
          '',
          'Class size: ' + num(f.classSize, 40) + ' learners.'
        ].join('\n');

      case 'scheme':
        return [
          'Write a SCHEME OF LEARNING (scheme of work) for ' + (f.term || 'the term') + '.',
          '',
          'Structure:',
          '# ' + f.subject + ' — Scheme of Learning, ' + (f.term || 'Term'),
          'A short two-column table: School | Class | Subject | Term | Year | Teacher | Number of weeks.',
          '## Weekly Scheme',
          'A Markdown table with columns: Week | Strand | Sub-strand | Content Standard / Indicator | Core Competencies | Teaching and Learning Resources | Assessment | References.',
          'Start at Week ' + num(f.weekStart, 1) + ' and run for ' + num(f.weeks, 12) + ' weeks. One row per week. Distribute the strand/topic logically across the term, moving from simple to complex, and leave the final week for revision and end-of-term assessment.',
          '## Notes for the Teacher — 3 bullets: pacing, revision points, and what to prepare ahead of time.'
        ].join('\n');

      case 'quiz':
        return [
          'Write a CLASS QUIZ / CLASS TEST worth exactly ' + num(f.marks, 50) + ' marks in total, with about ' + num(f.count, 10) + ' questions. Difficulty: ' + (f.difficulty || 'Mixed'),
          '',
          'Structure:',
          '# Quiz — ' + (f.strand || f.subject),
          'A short table: Class | Subject | Topic | Time allowed | Total marks | Instructions (one line).',
          '## Section A — Multiple Choice — about half of the questions. Number them and give options A, B, C, D on separate lines. Four options only, one clearly correct.',
          '## Section B — Short Answer — the rest of the questions, with space implied.',
          '## Section C — True or False (optional, keep only if it fits the marks).',
          '## Answer Key and Marking Guide — a table with columns: Question | Answer | Marks | Why / explanation. Marks must add up to exactly ' + num(f.marks, 50) + '.',
          '',
          'Do not repeat the same question in two sections.'
        ].join('\n');

      case 'exam':
        return [
          'Write an END-OF-TERM EXAMINATION paper plus a full MARKING SCHEME.',
          '',
          'Structure:',
          '# ' + f.subject + ' — End-of-Term Examination',
          'A two-column table: School | Class | Subject | Term | Time allowed | Total marks | Examiner.',
          '## Instructions to Candidates — 4 short numbered instructions.',
          '## SECTION A — OBJECTIVES — 20 multiple-choice questions (20 marks).',
          '## SECTION B — STRUCTURED QUESTIONS — 3 to 4 questions with sub-parts (a), (b), (c), worth the middle band of the marks.',
          '## SECTION C — ESSAY / LONG ANSWER — 2 questions, candidate answers 1.',
          'Then a page break (---) and:',
          '## MARKING SCHEME',
          'Give the answer or expected points for EVERY question, with the marks for each point in brackets, e.g. "(2 marks)".',
          'Finish with a grading table: Grade | Mark range | Remark.',
          '',
          'The paper must total exactly ' + num(f.marks, 50) + ' marks and last ' + num(f.duration, 90) + ' minutes. Difficulty: ' + (f.difficulty || 'Mixed') + '. Show the mark for each section in its heading.'
        ].join('\n');

      case 'slides':
        return [
          'Write a TEACHING SLIDE DECK outline with about ' + num(f.slides, 12) + ' slides.',
          '',
          'Structure:',
          '# ' + (f.strand || f.subject) + ' — Teaching Slides',
          'One line: the class, subject and duration.',
          '## Deck Plan',
          'A Markdown table with columns: Slide | Title | On-screen content | Visual suggestion | Speaker notes.',
          'Rules: on-screen content must be 3–5 short bullets per slide; speaker notes must be 1–2 sentences telling the teacher what to say; visual suggestions must be low-cost or no-cost.',
          'Slide 1 is the title slide. Slide 2 lists learning objectives. The final two slides are a quick quiz and a summary/homework slide.',
          '## Board Work — what stays written on the board during the lesson.'
        ].join('\n');

      case 'activities':
        return [
          'Write ' + num(f.count, 5) + ' HANDS-ON CLASSROOM ACTIVITIES for ' + (f.strand || f.subject) + '.',
          '',
          'Structure:',
          '# ' + (f.strand || f.subject) + ' — Classroom Activities',
          'For EACH activity use this exact template:',
          '### Activity N — <name>',
          '**Objective:** one line.',
          '**Time:** minutes.',
          '**Group size:** pairs / groups of 4 / whole class.',
          '**Materials:** only cheap or no-cost items.',
          '**Steps:** numbered, 4–6 steps a teacher can follow without preparation beyond the materials.',
          '**Differentiation:** one support move and one extension move.',
          '**Assessment:** what the teacher looks for.',
          '',
          'At the end add:',
          '## Low-Resource Variations — 3 bullets for classes with no materials.',
          '## Safety and Classroom Management — 3 bullets.',
          '',
          'Total lesson time available: ' + (num(f.periods, 1) * num(f.periodLen, 40)) + ' minutes; class size ' + num(f.classSize, 40) + ' learners.'
        ].join('\n');

      default:
        return 'Write the requested teaching document.';
    }
  }

  function contextLines(f) {
    const rows = [
      ['Country / curriculum', f.country],
      ['Class / level', f.level],
      ['Subject', f.subject],
      ['Strand / topic', f.strand],
      ['Sub-strand / indicator', f.substrand],
      ['Term', f.term],
      ['Number of periods', f.periods ? f.periods + ' × ' + num(f.periodLen, 40) + ' minutes' : ''],
      ['Class size', f.classSize ? f.classSize + ' learners' : ''],
      ['Language of instruction', f.language]
    ].filter(r => r[1] !== undefined && r[1] !== null && String(r[1]).trim() !== '' && String(r[1]).trim() !== '0');

    return rows.map(r => r[0] + ': ' + r[1]).join('\n');
  }

  function buildMessages(type, f) {
    const parts = [
      'CONTEXT',
      contextLines(f),
      '',
      'TASK',
      specFor(type, f),
      '',
      'FORMAT RULES',
      '- Output valid Markdown only. Use # / ## / ### headings, bullet lists and tables as specified.',
      '- Every table row must have the same number of columns as its header.',
      '- Do not wrap the whole answer in a code fence.',
      '- Keep it complete enough to teach from, but do not pad with filler.'
    ];
    if (f.extra) parts.push('', 'TEACHER\'S EXTRA INSTRUCTIONS (follow these over the defaults above):', f.extra);
    return [
      { role: 'system', content: SYSTEM },
      { role: 'user', content: parts.join('\n') }
    ];
  }

  /* ------------------------------------------------------------------ */
  /* State                                                               */
  /* ------------------------------------------------------------------ */
  let S = TM.settings();
  const state = {
    type: 'notes',
    output: '',
    title: '',
    meta: '',
    streaming: false,
    ctrl: null,
    library: TM.store.get('library', []),
    chat: [],
    chatBusy: false,
    dlgId: null,
    installEvent: null
  };

  const draft = () => TM.store.get('draft', {});
  const setDraft = (k, v) => { const d = draft(); d[k] = v; TM.store.set('draft', d); };
  const typeDef = id => TYPES.find(t => t.id === id) || TYPES[0];

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */
  function init() {
    applyTheme();
    buildTypeGrid();
    buildForm();
    renderLibrary();
    hydrateSettings();
    wire();
    updateLibCount();
    refreshStatus();
    seedChat();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  function wire() {
    $('#tabs').addEventListener('click', e => {
      const btn = e.target.closest('button[data-view]');
      if (btn) showView(btn.dataset.view);
    });

    $('#themeBtn').addEventListener('click', () => {
      S = TM.saveSettings({ theme: TM.settings().theme === 'dark' ? 'light' : 'dark' });
      applyTheme();
    });

    $('#genForm').addEventListener('submit', e => { e.preventDefault(); generate(); });
    $('#stopBtn').addEventListener('click', stop);
    $('#copyBtn').addEventListener('click', () => copyDoc(state.output));
    $('#saveBtn').addEventListener('click', saveCurrent);
    $('#printBtn').addEventListener('click', () => TM.printDoc(state.title, state.output));
    $('#dlBtn').addEventListener('click', () => {
      TM.download(TM.slug(state.title) + '.md', state.output);
    });

    $('#fields').addEventListener('input', e => {
      const role = e.target.dataset.role;
      if (role === 'strand-own' || role === 'substrand-own') {
        const key = role.replace('-own', '');
        const d = draft();
        d[key] = e.target.value;
        d[key + 'Own'] = true;
        TM.store.set('draft', d);
        const hidden = e.target.parentNode.querySelector('input[type="hidden"][data-key="' + key + '"]');
        if (hidden) hidden.value = e.target.value;
        if (key === 'strand') renderSubstrandOnly();
        return;
      }
      const k = e.target.dataset.key;
      if (!k) return;
      setDraft(k, e.target.value);
      if (k === 'subject') renderTopics();
    });

    $('#fields').addEventListener('change', e => {
      const role = e.target.dataset.role;
      if (role === 'strand' || role === 'substrand') {
        const key = role;
        const d = draft();
        d[key] = e.target.value;
        d[key + 'Own'] = false;
        if (key === 'strand') {
          d.substrand = '';
          d.substrandOwn = false;
          d.substrandPrev = '';
        }
        TM.store.set('draft', d);
        renderTopics();
        return;
      }

      const k = e.target.dataset.key;
      if (!k) return;
      setDraft(k, e.target.value);
      if (k === 'country') { buildForm(); return; }
      if (k === 'level') { syncSubjectList(); return; }
      if (k === 'subject') {
        const d = draft();
        const strands = TM.strandsFor(
          $('#f_country') ? $('#f_country').value : TM.settings().country,
          $('#f_level') ? $('#f_level').value : '',
          e.target.value
        );
        if (strands.length && d.strand && !strands.some(s => s.name === d.strand)) {
          d.strand = '';
          d.substrand = '';
          d.strandOwn = false;
          d.substrandOwn = false;
          TM.store.set('draft', d);
        }
        renderTopics();
      }
    });

    $('#fields').addEventListener('click', e => {
      const modeBtn = e.target.closest('button[data-role="mode"]');
      if (modeBtn) {
        e.preventDefault();
        const key = modeBtn.dataset.topic;
        const want = modeBtn.dataset.mode;
        const d = draft();
        const opts = key === 'strand'
          ? topicContext().strands.map(s => s.name)
          : TM.subsFor(
              $('#f_country') ? $('#f_country').value : TM.settings().country,
              $('#f_level') ? $('#f_level').value : '',
              $('#f_subject') ? $('#f_subject').value.trim() : '',
              d.strand
            );
        if (want === 'own') {
          d[key + 'Own'] = true;
          if (!d[key] && d[key + 'Prev']) d[key] = d[key + 'Prev'];
        } else {
          d[key + 'Own'] = false;
          if (d[key] && opts.indexOf(d[key]) === -1) {
            d[key + 'Prev'] = d[key];
            d[key] = '';
          }
          if (key === 'strand') { d.substrand = ''; d.substrandOwn = false; }
        }
        TM.store.set('draft', d);
        renderTopics();
        const focusEl = document.querySelector('#slot-' + key + ' [data-role="' + (want === 'own' ? key + '-own' : key) + '"]');
        if (focusEl) focusEl.focus();
        return;
      }

      const chip = e.target.closest('button[data-chip]');
      if (!chip) return;
      const ta = $('#f_extra');
      if (!ta) return;
      const text = chip.dataset.chip;
      ta.value = ta.value.trim() ? ta.value.trim().replace(/[.\s]+$/, '') + '. ' + text + '.' : text + '.';
      setDraft('extra', ta.value);
      ta.focus();
    });

    $('#libSearch').addEventListener('input', renderLibrary);
    $('#libList').addEventListener('click', e => {
      const item = e.target.closest('[data-id]');
      if (item) openDoc(item.dataset.id);
    });

    $('#dlgClose').addEventListener('click', closeDialog);
    $('#docDialog').addEventListener('close', () => { state.dlgId = null; });
    $('#dlgCopy').addEventListener('click', () => {
      const it = findLib(state.dlgId);
      if (it) copyDoc(it.content);
    });
    $('#dlgDl').addEventListener('click', () => {
      const it = findLib(state.dlgId);
      if (it) TM.download(TM.slug(it.title) + '.md', it.content);
    });
    $('#dlgPrint').addEventListener('click', () => {
      const it = findLib(state.dlgId);
      if (it) TM.printDoc(it.title, it.content);
    });
    $('#dlgDel').addEventListener('click', () => {
      const it = findLib(state.dlgId);
      if (!it) return;
      if (!confirm('Delete "' + it.title + '" from the library? This cannot be undone.')) return;
      state.library = state.library.filter(x => x.id !== it.id);
      TM.store.set('library', state.library);
      closeDialog();
      renderLibrary();
      updateLibCount();
      toast('Deleted', 'good');
    });

    wireChat();
    wireSettings();

    $('#statusChip').addEventListener('click', () => showView('settings'));
    $('#installBtn').addEventListener('click', installApp);

    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && isView('create')) {
        e.preventDefault();
        generate();
      }
    });

    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      state.installEvent = e;
      $('#installBtn').hidden = false;
    });
  }

  function applyTheme() {
    document.documentElement.dataset.theme = TM.settings().theme;
    $('#themeBtn').textContent = TM.settings().theme === 'dark' ? '☀️' : '🌙';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = TM.settings().theme === 'dark' ? '#0b0f14' : '#f4f1ea';
  }

  function isView(name) {
    const el = $('#view-' + name);
    return el && el.classList.contains('active');
  }

  function showView(name) {
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
    $$('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    if (name === 'library') renderLibrary();
    if (name === 'assistant') { renderChat(); $('#chatInput').focus(); }
    if (name === 'settings') { hydrateSettings(); refreshStatus(); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------------ */
  /* Create view                                                         */
  /* ------------------------------------------------------------------ */
  function buildTypeGrid() {
    $('#typeGrid').innerHTML = TYPES.map(t => (
      '<button type="button" class="type-card' + (t.id === state.type ? ' active' : '') + '" data-type="' + t.id + '">' +
        '<span class="ico">' + t.icon + '</span>' +
        '<b>' + TM.esc(t.label) + '</b>' +
        '<span>' + TM.esc(t.blurb) + '</span>' +
      '</button>'
    )).join('');

    $('#typeGrid').addEventListener('click', e => {
      const card = e.target.closest('[data-type]');
      if (!card || state.streaming) return;
      state.type = card.dataset.type;
      $$('#typeGrid .type-card').forEach(c => c.classList.toggle('active', c.dataset.type === state.type));
      buildForm();
    });
  }

  /* Strand / sub-strand pickers -------------------------------------- */
  function topicContext() {
    const country = $('#f_country') ? $('#f_country').value : TM.settings().country;
    const level = $('#f_level') ? $('#f_level').value : '';
    const subject = $('#f_subject') ? $('#f_subject').value.trim() : '';
    return { country: country, level: level, subject: subject, strands: TM.strandsFor(country, level, subject) };
  }

  function plainTopicInput(key, d) {
    const f = FIELDS[key];
    return '<label class="fld wide">' +
      '<span>' + TM.esc(f.label) + (f.req ? '<em>*</em>' : '') + '</span>' +
      '<input id="f_' + key + '" data-key="' + key + '" value="' + TM.esc(d[key] || '') +
      '" placeholder="' + TM.esc(f.ph || '') + '"' + (f.req ? ' required' : '') + '>' +
      '</label>';
  }

  /* A picker with two modes: choose from the official list, or type your own. */
  function topicFieldHtml(key, d) {
    const f = FIELDS[key];
    const ctx = topicContext();
    if (!ctx.strands.length) return plainTopicInput(key, d);

    const isStrand = key === 'strand';
    const val = String(d[key] || '');
    const opts = isStrand
      ? ctx.strands.map(s => s.name)
      : TM.subsFor(ctx.country, ctx.level, ctx.subject, d.strand);

    if (!opts.length) return plainTopicInput(key, d);

    const own = !!d[key + 'Own'] || (val !== '' && opts.indexOf(val) === -1);
    const mode = own ? 'own' : 'list';
    const listable = opts.indexOf(val) !== -1;

    const select =
      '<select id="f_' + key + '" data-role="' + key + '" aria-label="' + TM.esc(f.label) + '">' +
      '<option value="">' + (isStrand ? 'Choose a strand…' : 'Choose a sub-strand…') + '</option>' +
      opts.map(o => '<option value="' + TM.esc(o) + '"' + (o === val ? ' selected' : '') + '>' + TM.esc(o) + '</option>').join('') +
      '</select>';

    const ownInput =
      '<input type="text" id="f_' + key + '" data-role="' + key + '-own" value="' + TM.esc(val) +
      '" placeholder="' + TM.esc(f.ph || '') + '" aria-label="' + TM.esc(f.label) + '">';

    const toggle =
      '<span class="mode-switch" role="group" aria-label="How to enter the ' + TM.esc(f.label.toLowerCase()) + '">' +
      '<button type="button" data-role="mode" data-topic="' + key + '" data-mode="list"' +
      (mode === 'list' ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>From list</button>' +
      '<button type="button" data-role="mode" data-topic="' + key + '" data-mode="own"' +
      (mode === 'own' ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>✎ Type my own</button>' +
      '</span>';

    const note = isStrand
      ? '<small class="src">' + (TM.strandSourceFor ? TM.strandSourceFor(ctx.country, ctx.level) : '') +
        (mode === 'own' ? ' — type any strand or topic you need.' : '') + '</small>'
      : '';

    return '<div class="fld wide topic">' +
      '<span>' + TM.esc(f.label) + (f.req ? '<em>*</em>' : '') + toggle + '</span>' +
      '<input type="hidden" data-key="' + key + '" value="' + TM.esc((listable || mode === 'own') ? val : '') + '">' +
      (mode === 'own' ? ownInput : select) + note +
      '</div>';
  }

  function renderTopics() {
    const d = draft();
    const a = $('#slot-strand');
    const b = $('#slot-substrand');
    if (a) a.innerHTML = topicFieldHtml('strand', d);
    if (b) b.innerHTML = topicFieldHtml('substrand', d);
  }

  function renderSubstrandOnly() {
    const b = $('#slot-substrand');
    if (b) b.innerHTML = topicFieldHtml('substrand', draft());
  }

  function fieldHtml(key, d) {
    const f = FIELDS[key];
    if (!f) return '';
    if (f.type === 'topic') return topicFieldHtml(key, d);
    const id = 'f_' + key;
    const wide = f.wide ? ' wide' : '';

    let val = d[key];
    if (val === undefined || val === null || val === '') {
      if (key === 'country') val = TM.settings().country;
      else if (key === 'language') val = TM.settings().language;
      else if (f.value !== undefined) val = f.value;
      else val = '';
    }

    if (key === 'level') {
      const opts = TM.levelsFor(d.country || TM.settings().country);
      if (opts.indexOf(val) === -1) val = '';
    }

    if (f.type === 'select') {
      const opts = typeof f.opts === 'function' ? f.opts() : (f.opts || []);
      return '<label class="fld' + wide + '">' +
        '<span>' + TM.esc(f.label) + (f.req ? '<em>*</em>' : '') + '</span>' +
        '<select id="' + id + '" data-key="' + key + '"' + (f.req ? ' required' : '') + '>' +
        '<option value="">Select…</option>' +
        opts.map(o => '<option' + (o === val ? ' selected' : '') + '>' + TM.esc(o) + '</option>').join('') +
        '</select></label>';
    }

    if (f.type === 'textarea') {
      return '<label class="fld' + wide + '">' +
        '<span>' + TM.esc(f.label) + '</span>' +
        '<textarea id="' + id + '" data-key="' + key + '" rows="3" placeholder="' + TM.esc(f.ph || '') + '">' + TM.esc(val) + '</textarea>' +
        (f.chips ? '<div class="chips">' + CHIPS.map(c => '<button type="button" data-chip="' + TM.esc(c) + '">+ ' + TM.esc(c) + '</button>').join('') + '</div>' : '') +
        '</label>';
    }

    if (f.type === 'number') {
      return '<label class="fld' + wide + '">' +
        '<span>' + TM.esc(f.label) + '</span>' +
        '<input id="' + id + '" data-key="' + key + '" type="number" inputmode="numeric" value="' + TM.esc(val) + '"' +
        (f.min !== undefined ? ' min="' + f.min + '"' : '') +
        (f.max !== undefined ? ' max="' + f.max + '"' : '') + '>' +
        '</label>';
    }

    return '<label class="fld' + wide + '">' +
      '<span>' + TM.esc(f.label) + (f.req ? '<em>*</em>' : '') + '</span>' +
      '<input id="' + id + '" data-key="' + key + '"' + (f.list ? ' list="' + f.list + '"' : '') +
      ' value="' + TM.esc(val) + '" placeholder="' + TM.esc(f.ph || '') + '"' + (f.req ? ' required' : '') + '>' +
      '</label>';
  }

  function buildForm() {
    const t = typeDef(state.type);
    const d = draft();
    $('#formTitle').textContent = t.label;
    $('#formBlurb').textContent = t.blurb;

    const keys = ['country', 'level', 'subject', 'strand', 'substrand']
      .concat(t.fields || [])
      .concat(['language', 'extra']);

    let html = '';
    keys.forEach(k => {
      if (k === 'strand') {
        html += '<div class="topic-fields">' +
          '<div class="slot" id="slot-strand"></div>' +
          '<div class="slot" id="slot-substrand"></div>' +
          '</div>';
      } else if (k === 'substrand') {
        /* rendered inside the topic-fields wrapper above */
      } else {
        html += fieldHtml(k, d);
      }
    });

    $('#fields').innerHTML = html;
    $('#fields').insertAdjacentHTML('beforeend', '<datalist id="subjectOptions"></datalist>');
    syncSubjectList();
  }

  function syncSubjectList() {
    const dl = $('#subjectOptions');
    if (!dl) return;
    const country = $('#f_country') ? $('#f_country').value : TM.settings().country;
    const level = $('#f_level') ? $('#f_level').value : '';
    dl.innerHTML = TM.subjectsFor(country, level).map(s => '<option value="' + TM.esc(s) + '"></option>').join('');
    renderTopics();
  }

  function readForm() {
    const out = {};
    $$('#fields [data-key]').forEach(el => {
      const k = el.dataset.key;
      out[k] = el.type === 'number' ? Number(el.value || 0) : el.value.trim();
    });
    return out;
  }

  function titleFor(type, f) {
    const base = typeDef(type).label;
    const topic = f.strand || f.subject || '';
    return base + ' — ' + f.subject + (topic && topic !== f.subject ? ' · ' + topic : '');
  }

  function confidenceNote(type) {
    if (type === 'exam') return 'Exam + marking scheme';
    if (type === 'quiz') return 'Quiz with answer key';
    return '';
  }

  async function generate() {
    if (state.streaming) return;
    const f = readForm();

    if (!f.level) return focusField('level', 'Choose a class / level.');
    if (!f.subject) return focusField('subject', 'Type the subject.');
    if (!f.strand) return focusField('strand', 'Choose a strand or type your own topic.');

    const messages = buildMessages(state.type, f);
    state.title = titleFor(state.type, f);
    state.meta = [f.level, f.country, confidenceNote(state.type)].filter(Boolean).join(' · ');
    state.output = '';
    state.streaming = true;
    state.ctrl = new AbortController();

    $('#output').hidden = false;
    $('#outputTitle').textContent = state.title;
    $('#outputMeta').textContent = state.meta;
    $('#doc').innerHTML = '<p class="muted">Thinking…</p><p class="muted tiny">' + AI_hint() + '</p>';
    $('#doc').classList.add('loading');
    $('#genBtn').disabled = true;
    $('#stopBtn').hidden = false;
    $('#output').scrollIntoView({ behavior: 'smooth', block: 'start' });

    let lastPaint = 0;
    try {
      for await (const chunk of TM.ai.stream(messages, { temperature: 0.3, signal: state.ctrl.signal })) {
        state.output += chunk;
        const now = Date.now();
        if (now - lastPaint > 140) {
          lastPaint = now;
          $('#doc').innerHTML = TM.md(state.output);
        }
      }
      state.output = cleanOutput(state.output);
      if (!state.output.trim()) throw new Error('The AI returned nothing. Try again, or switch AI source in Settings.');
      $('#doc').innerHTML = TM.md(state.output);
      toast('Generated — save it if you want to keep it', 'good');
    } catch (err) {
      const aborted = err && (err.name === 'AbortError' || /abort/i.test(err.message || ''));
      if (aborted && state.output.trim()) {
        state.output = cleanOutput(state.output);
        $('#doc').innerHTML = TM.md(state.output);
        toast('Stopped — partial result kept', 'good');
      } else {
        displayError(aborted ? 'Stopped.' : (err.message || 'Something went wrong.'));
      }
    } finally {
      state.streaming = false;
      state.ctrl = null;
      $('#doc').classList.remove('loading');
      $('#genBtn').disabled = false;
      $('#stopBtn').hidden = true;
    }
  }

  function AI_hint() {
    const s = TM.settings();
    if (s.mode === 'cloud') return 'Using the cloud key from Settings.';
    if (s.mode === 'ollama') return 'Using Ollama on this computer.';
    return s.cloudKey ? 'Using Ollama if available, otherwise the cloud key.' : 'Using Ollama on this computer.';
  }

  function focusField(key, msg) {
    toast(msg, 'bad');
    const el = $('#f_' + key);
    if (el) { el.focus(); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }

  function stop() {
    if (state.ctrl) state.ctrl.abort();
  }

  function cleanOutput(text) {
    let t = String(text || '').trim();
    const fence = t.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i);
    if (fence) t = fence[1].trim();
    return t.replace(/^\s*```(?:markdown|md)?\s*\n/i, '').replace(/\n```\s*$/, '');
  }

  function displayError(msg) {
    $('#doc').innerHTML = '<div class="error-box"><b>Could not generate</b>' + TM.esc(msg) +
      '<div class="tiny" style="margin-top:8px">Check the AI source in Settings. Tip: with Ollama running you can work fully offline.</div></div>';
  }

  /* ------------------------------------------------------------------ */
  /* Library                                                             */
  /* ------------------------------------------------------------------ */
  function findLib(id) { return state.library.find(x => x.id === id); }

  function renderLibrary() {
    const q = $('#libSearch').value.trim().toLowerCase();
    const items = state.library.filter(it =>
      !q || (it.title + ' ' + it.meta + ' ' + it.content).toLowerCase().indexOf(q) !== -1
    );
    const host = $('#libList');

    if (!items.length) {
      host.innerHTML = '<div class="empty"><b>' + (state.library.length ? 'No matches' : 'Nothing saved yet') + '</b>' +
        (state.library.length
          ? 'Try a different search word.'
          : 'Generate something in Create, then press Save. Saved work stays on this device.') + '</div>';
      return;
    }

    host.innerHTML = items.map(it => {
      const snippet = TM.clip(String(it.content || '').replace(/^#+\s*/gm, ''), 110);
      return '<button type="button" class="lib-item" data-id="' + it.id + '">' +
        '<span class="badge">' + TM.esc(typeDef(it.type).label) + '</span>' +
        '<b>' + TM.esc(it.title) + '</b>' +
        '<p>' + TM.esc(snippet) + '</p>' +
        '<time>' + TM.esc(TM.dateShort(it.ts)) + '</time>' +
        '</button>';
    }).join('');
  }

  function saveCurrent() {
    if (!state.output.trim()) return toast('Nothing to save yet', 'bad');
    if (state.library.some(x => x.content === state.output)) return toast('Already saved', 'good');
    const item = {
      id: TM.uid(),
      type: state.type,
      title: state.title,
      meta: state.meta,
      content: state.output,
      ts: Date.now()
    };
    state.library.unshift(item);
    const ok = TM.store.set('library', state.library);
    if (!ok) return toast('Could not save — storage is full', 'bad');
    renderLibrary();
    updateLibCount();
    toast('Saved to library', 'good');
  }

  function openDoc(id) {
    const it = findLib(id);
    if (!it) return;
    state.dlgId = id;
    $('#dlgTitle').textContent = it.title;
    $('#dlgMeta').textContent = [it.meta, TM.dateShort(it.ts)].filter(Boolean).join(' · ');
    $('#dlgDoc').innerHTML = TM.md(it.content);
    const dlg = $('#docDialog');
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  function closeDialog() {
    const dlg = $('#docDialog');
    if (typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
  }

  async function copyDoc(text) {
    if (!String(text || '').trim()) return toast('Nothing to copy', 'bad');
    const ok = await TM.copyText(text);
    toast(ok ? 'Copied to clipboard' : 'Copy failed — select and copy manually', ok ? 'good' : 'bad');
  }

  function updateLibCount() {
    const n = state.library.length;
    $('#libCount').textContent = n
      ? n + ' saved item' + (n === 1 ? '' : 's') + ' in this browser.'
      : 'No saved items yet.';
  }

  /* ------------------------------------------------------------------ */
  /* Chat                                                                */
  /* ------------------------------------------------------------------ */
  function seedChat() {
    if (state.chat.length) return;
    state.chat.push({
      role: 'assistant',
      content: 'Hello. I can help with lesson ideas, exam questions, marking, curriculum wording, classroom management — anything you are working on. Ask in plain English.'
    });
    renderChat();
  }

  function renderChat() {
    const log = $('#chatLog');
    log.innerHTML = state.chat.map((m, i) => {
      const me = m.role === 'user';
      return '<div class="msg' + (me ? ' me' : '') + '" data-i="' + i + '">' +
        '<span class="who">' + (me ? 'You' : 'TM') + '</span>' +
        '<div class="bubble">' + (me ? TM.esc(m.content).replace(/\n/g, '<br>') : TM.md(m.content || '…')) + '</div>' +
        '</div>';
    }).join('');
    log.scrollTop = log.scrollHeight;
  }

  function wireChat() {
    $('#chatForm').addEventListener('submit', e => { e.preventDefault(); sendChat(); });
    $('#chatInput').addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); }
    });
    $('#chatClear').addEventListener('click', () => {
      state.chat = [];
      seedChat();
      toast('Started a new chat');
    });
  }

  async function sendChat() {
    if (state.chatBusy) return;
    const input = $('#chatInput');
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    state.chat.push({ role: 'user', content: text });
    const idx = state.chat.push({ role: 'assistant', content: '' }) - 1;
    state.chatBusy = true;
    renderChat();

    const s = TM.settings();
    const context = 'The teacher works in ' + s.country + ' and prefers ' + s.language + '.';
    const messages = [{ role: 'system', content: CHAT_SYSTEM + ' ' + context }]
      .concat(state.chat.slice(0, -1).map(m => ({ role: m.role, content: m.content })));

    let lastPaint = 0;
    try {
      for await (const chunk of TM.ai.stream(messages, { temperature: 0.55 })) {
        state.chat[idx].content += chunk;
        const now = Date.now();
        if (now - lastPaint > 140) {
          lastPaint = now;
          const bubble = $('#chatLog .msg[data-i="' + idx + '"] .bubble');
          if (bubble) { bubble.innerHTML = TM.md(state.chat[idx].content); $('#chatLog').scrollTop = $('#chatLog').scrollHeight; }
        }
      }
      state.chat[idx].content = cleanOutput(state.chat[idx].content) || '…';
    } catch (e) {
      state.chat[idx].content = '⚠️ ' + (e.message || 'Request failed.');
    } finally {
      state.chatBusy = false;
      renderChat();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Settings                                                            */
  /* ------------------------------------------------------------------ */
  function hydrateSettings() {
    S = TM.settings();
    $$('#modeRow input').forEach(r => { r.checked = r.value === S.mode; });
    $('#setOllamaUrl').value = S.ollamaUrl;
    $('#setOllamaModel').value = S.ollamaModel;
    $('#setCloudBase').value = S.cloudBase;
    $('#setCloudKey').value = S.cloudKey;
    $('#setCloudModel').value = S.cloudModel;
    $('#setTheme').value = S.theme;

    $('#setCountry').innerHTML = window.CURRICULA.map(c =>
      '<option' + (c.name === S.country ? ' selected' : '') + '>' + TM.esc(c.name) + '</option>').join('');
    $('#setLanguage').innerHTML = window.LANGUAGES.map(l =>
      '<option' + (l === S.language ? ' selected' : '') + '>' + TM.esc(l) + '</option>').join('');

    const preset = $('#setCloudPreset');
    preset.innerHTML = Object.keys(TM.PRESETS).map(k =>
      '<option value="' + k + '"' + (k === S.cloudPreset ? ' selected' : '') + '>' + TM.esc(TM.PRESETS[k].label) + '</option>').join('');

    updateKeyHint();
  }

  function updateKeyHint() {
    const p = TM.PRESETS[$('#setCloudPreset').value] || TM.PRESETS.custom;
    $('#keyHint').innerHTML = p.keyUrl
      ? 'Get a free key: <a href="' + p.keyUrl + '" target="_blank" rel="noopener">' + p.keyUrl.replace(/^https?:\/\//, '') + '</a>. The key is kept in this browser only.'
      : 'Any provider that speaks the OpenAI chat-completions format works.';
  }

  function wireSettings() {
    $('#modeRow').addEventListener('change', e => {
      if (e.target.name === 'mode') {
        TM.saveSettings({ mode: e.target.value });
        refreshStatus();
        toast('AI source: ' + e.target.value);
      }
    });

    const bind = (sel, key, evt) => {
      const el = $(sel);
      el.addEventListener(evt || 'change', () => {
        const patch = {};
        patch[key] = el.value;
        TM.saveSettings(patch);
        if (key === 'theme') applyTheme();
        if (key === 'country' || key === 'language') {
          const d = draft();
          d[key] = el.value;
          TM.store.set('draft', d);
        }
      });
    };

    bind('#setOllamaUrl', 'ollamaUrl');
    bind('#setOllamaModel', 'ollamaModel');
    bind('#setCloudBase', 'cloudBase');
    bind('#setCloudKey', 'cloudKey');
    bind('#setCloudModel', 'cloudModel');
    bind('#setCountry', 'country');
    bind('#setLanguage', 'language');
    bind('#setTheme', 'theme');

    $('#setCloudPreset').addEventListener('change', () => {
      const key = $('#setCloudPreset').value;
      const p = TM.PRESETS[key];
      if (p && key !== 'custom') {
        $('#setCloudBase').value = p.base;
        $('#setCloudModel').value = p.model;
        TM.saveSettings({ cloudPreset: key, cloudBase: p.base, cloudModel: p.model });
        TM.saveSettings({ cloudPreset: key });
      } else {
        TM.saveSettings({ cloudPreset: key });
      }
      updateKeyHint();
      refreshStatus();
    });

    $('#btnTestOllama').addEventListener('click', async () => {
      const res = $('#resOllama');
      res.textContent = 'Checking…';
      try {
        const models = await TM.ai.ollamaTags($('#setOllamaUrl').value || 'http://localhost:11434', 4000);
        if (!models.length) {
          res.textContent = 'Connected, but no models. Run: ollama pull llama3.2';
          return;
        }
        $('#ollamaModels').innerHTML = models.map(m => '<option value="' + TM.esc(m) + '"></option>').join('');
        if (!$('#setOllamaModel').value) {
          const pick = TM.ai.pickModel(models);
          $('#setOllamaModel').value = pick;
          TM.saveSettings({ ollamaModel: pick });
        }
        res.textContent = 'Connected — ' + models.length + ' model(s)';
        toast('Ollama connected', 'good');
        refreshStatus();
      } catch (e) {
        res.textContent = e.message + ' — is Ollama running?';
        toast('Ollama not reachable', 'bad');
      }
    });

    $('#btnTestCloud').addEventListener('click', async () => {
      const res = $('#resCloud');
      res.textContent = 'Checking…';
      const s = TM.settings();
      try {
        const models = await TM.ai.testCloud(s);
        res.textContent = models.length ? 'Connected — ' + models.length + ' model(s)' : 'Connected';
        toast('Cloud key works', 'good');
        refreshStatus();
      } catch (e) {
        res.textContent = e.message;
        toast('Cloud key test failed', 'bad');
      }
    });

    $('#btnExport').addEventListener('click', () => {
      const payload = {
        app: 'TeachMate',
        version: 1,
        exportedAt: new Date().toISOString(),
        library: state.library,
        settings: Object.assign({}, TM.settings(), { cloudKey: '' })
      };
      TM.download('teachmate-backup-' + new Date().toISOString().slice(0, 10) + '.json',
        JSON.stringify(payload, null, 2), 'application/json');
      toast('Backup downloaded', 'good');
    });

    $('#btnImport').addEventListener('click', () => $('#importFile').click());
    $('#importFile').addEventListener('change', async e => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        const incoming = Array.isArray(data) ? data : (data.library || []);
        if (!Array.isArray(incoming)) throw new Error('No library found in file');
        let added = 0;
        for (const it of incoming) {
          if (!it || !it.content) continue;
          if (state.library.some(x => x.id === it.id || x.content === it.content)) continue;
          state.library.unshift({
            id: it.id || TM.uid(),
            type: TYPES.some(t => t.id === it.type) ? it.type : 'notes',
            title: it.title || 'Untitled',
            meta: it.meta || '',
            content: it.content,
            ts: it.ts || Date.now()
          });
          added++;
        }
        TM.store.set('library', state.library);
        renderLibrary();
        updateLibCount();
        toast(added ? 'Imported ' + added + ' item(s)' : 'Nothing new to import', 'good');
      } catch (err) {
        toast('Import failed: ' + err.message, 'bad');
      }
    });

    $('#btnClear').addEventListener('click', () => {
      if (!confirm('Delete all saved work in this browser? Your AI settings and API key stay.')) return;
      state.library = [];
      TM.store.set('library', []);
      TM.store.remove('draft');
      renderLibrary();
      updateLibCount();
      buildForm();
      toast('Saved work deleted', 'good');
    });
  }

  /* ------------------------------------------------------------------ */
  /* Status, install, toast                                              */
  /* ------------------------------------------------------------------ */
  async function refreshStatus() {
    const chip = $('#statusChip');
    const label = $('#statusText');
    chip.className = 'chip';
    label.textContent = 'Checking AI…';

    let st;
    try { st = await TM.ai.status(); } catch (e) {
      chip.className = 'chip bad';
      label.textContent = 'AI unavailable';
      return;
    }

    const set = $('#setStatus');
    const parts = [];
    if (st.ollama.ok) parts.push('Ollama ready' + (st.ollama.model ? ' · ' + st.ollama.model : ''));
    else if (st.ollama.error) parts.push('Ollama offline');
    if (st.cloud.ok) parts.push('Cloud key saved');

    $('#ollamaModels').innerHTML = st.ollama.models.map(m => '<option value="' + TM.esc(m) + '"></option>').join('');
    if (st.ollama.ok && !TM.settings().ollamaModel && st.ollama.model) {
      TM.saveSettings({ ollamaModel: st.ollama.model });
      $('#setOllamaModel').value = st.ollama.model;
    }

    if (st.ollama.ok || st.cloud.ok) {
      chip.classList.add('ok');
      label.textContent = st.ollama.ok ? ('Ollama · ' + (st.ollama.model || 'ready')) : ('Cloud · ' + (st.cloud.model || 'ready'));
    } else {
      chip.classList.add('bad');
      label.textContent = 'Set up AI in Settings';
    }

    if (set) {
      set.className = 'chip ' + ((st.ollama.ok || st.cloud.ok) ? 'ok' : 'bad');
      set.querySelector('span:last-child').textContent = parts.join(' · ') || 'No provider ready';
    }
  }

  async function installApp() {
    if (!state.installEvent) return;
    state.installEvent.prompt();
    try { await state.installEvent.userChoice; } catch (e) {}
    state.installEvent = null;
    $('#installBtn').hidden = true;
  }

  function toast(message, kind) {
    const host = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = message;
    host.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity .25s';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  /* ------------------------------------------------------------------ */
  init();
})();
