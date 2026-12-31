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
    { id: 'plan', label: 'Lesson Plan', icon: '🗒️', blurb: 'GES Weekly Lesson Notes template: cover, header grid and phases', fields: ['term', 'week', 'day', 'weekEnding', 'lessonNum', 'periods', 'periodLen', 'classSize', 'teacher'] },
    { id: 'notes', label: 'Lesson Notes', icon: '📘', blurb: 'Same GES Weekly Lesson Notes sheet with phases, examples and assessment', fields: ['term', 'week', 'day', 'weekEnding', 'lessonNum', 'periods', 'periodLen', 'classSize', 'teacher'] },
    { id: 'scheme', label: 'Scheme of Learning', icon: '📅', blurb: 'Week-by-week scheme of work for the term', fields: ['term', 'weekStart', 'weeks'] },
    { id: 'quiz', label: 'Quiz / Class Test', icon: '✍️', blurb: 'MCQ, short answer and true/false with answers', fields: ['count', 'marks', 'difficulty'] },
    { id: 'exam', label: 'Exam + Marking Scheme', icon: '📝', blurb: 'End-of-term paper with full marking scheme', fields: ['marks', 'duration', 'difficulty'] },
    { id: 'slides', label: 'Teaching Slides', icon: '📊', blurb: 'Slide-by-slide outline with speaker notes', fields: ['slides'] },
    { id: 'activities', label: 'Lesson Activities', icon: '🧩', blurb: 'Hands-on, low-resource classroom activities', fields: ['count', 'periods', 'classSize'] }
  ];

  /* Line-art icon for each resource card (inherits currentColor). */
  const TYPE_ART = {
    notes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 4.8 7 4.2 4 4.5v13c3-.3 6 .3 8 2 2-1.7 5-2.3 8-2v-13c-3-.3-6 .3-8 2Z"/><path d="M12 6.5v13"/><path d="M7.5 9.2c1 .1 2 .4 2.8.8M7.5 12.6c1 .1 2 .4 2.8.8M16.5 9.2c-1 .1-2 .4-2.8.8"/></svg>',
    plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="3"/><rect x="8.5" y="2.5" width="7" height="3.5" rx="1.5"/><path d="M9 10.5h6M9 14h6M9 17.5h3.5"/></svg>',
    scheme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M7.5 14h4M7.5 17.5h9M15 14h1.5"/></svg>',
    quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5l1.6 1.6L8.4 5"/><path d="M4 12.5l1.6 1.6 2.8-3.1"/><path d="M4 18.5l1.6 1.6 2.8-3.1"/><path d="M11.5 7H20M11.5 13H20M11.5 19H17"/></svg>',
    exam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8.5L19.5 8v13H6Z"/><path d="M14.5 3v5h5"/><circle cx="11.5" cy="13.5" r="2.6"/><path d="M9.8 16l-1 4.8 2.7-1.5 2.7 1.5-.9-4.8"/></svg>',
    slides: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="M12 17v3M8 21l4-3.5 4 3.5"/><path d="M7.5 12.5l3-3 2.5 2 3.5-4"/></svg>',
    activities: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3.5a2 2 0 0 1 4 0V5h3a1.5 1.5 0 0 1 1.5 1.5V9h1.2a2 2 0 1 1 0 4H18v3.5a1.5 1.5 0 0 1-1.5 1.5H13v-1.2a2 2 0 1 0-4 0V18H6a1.5 1.5 0 0 1-1.5-1.5V13h1.3a2 2 0 1 0 0-4H4.5V6.5A1.5 1.5 0 0 1 6 5h3.5Z"/></svg>'
  };

  const FIELDS = {
    country: { label: 'Country / curriculum', type: 'select', req: true, opts: () => window.CURRICULA.map(c => c.name) },
    level: { label: 'Class / level', type: 'select', req: true, opts: () => TM.levelsFor($('#f_country') ? $('#f_country').value : TM.settings().country) },
    subject: { label: 'Subject', type: 'input', req: true, list: 'subjectOptions' },
    strand: { label: 'Strand / topic', type: 'topic', req: true, wide: true, ph: 'e.g. Fractions and decimals / Photosynthesis / The 1992 Constitution' },
    substrand: { label: 'Sub-strand (optional)', type: 'topic', wide: true, ph: 'e.g. Fractions, Decimals and Percentages' },
    indicator: { label: 'Indicator (optional)', type: 'topic', wide: true, ph: 'e.g. B7.1.3.1.1 — Determine and recall percentages and decimals of benchmark fractions' },
    term: { label: 'Term', type: 'select', opts: () => ['Term 1', 'Term 2', 'Term 3'] },
    week: { label: 'Week number', type: 'number', value: 1, min: 1, max: 14 },
    day: {
      label: 'Day / Weekly coverage',
      type: 'select',
      value: 'Entire Week (Monday – Friday · 5 lessons)',
      opts: () => [
        'Entire Week (Monday – Friday · 5 lessons)',
        'Entire Week (4 lessons · Mon, Tue, Thu, Fri)',
        'Entire Week (3 lessons · Mon, Wed, Fri)',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday'
      ]
    },
    weekEnding: { label: 'Week ending (optional)', type: 'input', ph: 'e.g. Friday, 6 November 2026' },
    lessonNum: { label: 'Lesson (optional)', type: 'input', ph: 'e.g. 1 of 4' },
    weeks: { label: 'Number of weeks', type: 'number', value: 12, min: 1, max: 14 },
    weekStart: { label: 'Start at week', type: 'number', value: 1, min: 1, max: 14 },
    periods: { label: 'Number of periods', type: 'number', value: 1, min: 1, max: 8 },
    periodLen: { label: 'Period length (minutes)', type: 'number', value: 40, min: 20, max: 120 },
    classSize: { label: 'Class size (learners)', type: 'number', value: 40, min: 5, max: 150 },
    teacher: { label: 'Teacher name (optional)', type: 'input', ph: 'e.g. Mohammed Farudeen' },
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

  /* GES indicator codes look like B6.1.2.6.2 — the content standard is the same code without the last segment. */
  function contentStandardCode(indicator) {
    const ind = Array.isArray(indicator) ? indicator[0] : indicator;
    const m = String(ind || '').match(/^\s*(B\d+(?:\.\d+)+)\.\d+\b/i);
    return m ? m[1] : '';
  }

  /* Combine the derived content-standard code with the official statement (when
     we have it) or with the statement text a scheme may have supplied. */
  function planContentStandard(indicator, fallback, country, subject) {
    const ind = Array.isArray(indicator) ? indicator[0] : indicator;
    const code = contentStandardCode(ind);
    const fb = String(fallback || '').trim();
    if (!code) return fb;
    const known = (country && subject && TM.contentStandardFor) ? TM.contentStandardFor(country, subject, ind) : null;
    if (known) return known.code + ' — ' + known.text;
    if (!fb) return code + ' (add the official content standard statement for this indicator)';
    const m = fb.match(/^([A-Za-z]{1,5}[0-9A-Za-z]*(?:[.\-][0-9A-Za-z]+)*)\s*[—\-–:·]?\s*([\s\S]*)$/);
    const hasCode = !!(m && /\d/.test(m[1]));
    const statement = hasCode ? m[2].trim() : fb;
    return statement ? code + ' — ' + statement : code;
  }

  /* Form values handed to the GES renderer so the sheet keeps the official
     Lesson Plan / Weekly Lesson Notes layout even when an AI model (online or
     offline) writes loose Markdown instead of the exact ## HEADER / ## PHASE
     sections. */
  function gesMetaFromForm(f) {
    const periods = num(f.periods, 1);
    const periodLen = num(f.periodLen, 40);
    const knownCs = (f.indicator && TM.contentStandardFor) ? TM.contentStandardFor(f.country, f.subject, f.indicator) : null;
    return {
      term: f.term || '',
      week: f.week || '',
      weekEnding: f.weekEnding || '',
      day: f.day || '',
      lessonNum: f.lessonNum || '',
      teacher: f.teacher || '',
      subject: f.subject || '',
      level: f.level || '',
      classSize: num(f.classSize, 40),
      periods: periods,
      periodLen: periodLen,
      minutes: periods * periodLen,
      strand: f.strand || '',
      substrand: f.substrand || '',
      indicator: Array.isArray(f.indicator) ? f.indicator.join('; ') : (f.indicator || ''),
      contentStandard: knownCs ? knownCs.code + ' — ' + knownCs.text : ''
    };
  }

  /* The three-row phase table shared by Create → Lesson Plan and Weekly Pack plans.
     Mirrors the GES Weekly Lesson Notes sheet: Phase / Duration | Learners Activities | Resources. */
  function planPhaseScaffold(p1, p2, p3, focus) {
    const scope = focus ? ' for "' + focus + '"' : '';
    return [
      '## PHASE 1: STARTER (' + p1 + ' minutes)',
      '### Learners Activities',
      '[Short warm-up or recap of the previous lesson' + scope + '. Write what the teacher asks and what learners do, with 1–2 oral questions and expected answers.]',
      '### Resources',
      '[Board and simple aids used in the starter, e.g. whiteboard/chalkboard, markers/chalk.]',
      '',
      '## PHASE 2: NEW LEARNING (' + p2 + ' minutes)',
      '### Learners Activities',
      '**Teacher explains and shows:** [1–2 easy worked examples' + scope + ', step by step, with the answers.]',
      '**Learners practise together:** [One similar task for pairs or groups, with the simple materials they use and how the teacher helps.]',
      '**Learners practise alone:** [3–4 short exercises or questions for learners to solve in their books.]',
      '**Assessment:** [2–3 short questions' + scope + '.]',
      '### Resources',
      '[Low-cost materials for this phase, e.g. whiteboard/chalkboard, markers/chalk, counters, bottle caps or worksheets.]',
      '',
      '## PHASE 3: REFLECTION (' + p3 + ' minutes)',
      '### Learners Activities',
      '**Conclusion:** [Learners share one thing they learned or a problem they solved; the teacher sums up the key point in 1–2 sentences.]',
      '',
      '**Evaluation:** [What the teacher checks to see who understood the lesson and who still needs help.]',
      '### Resources',
      '[Board and any materials used in the reflection, or "Whiteboard/chalkboard, markers/chalk".]'
    ];
  }

  function specFor(type, f) {
    const periods = num(f.periods, 1);
    const periodLen = num(f.periodLen, 40);
    const minutes = periods * periodLen;

    switch (type) {
      case 'notes':
        // Lesson Notes uses the same GES Weekly Lesson Notes / Lesson Plan sheet.
        return specFor('plan', f);

      case 'plan': {
        const y = new Date().getFullYear();
        const acadYear = y + '/' + (y + 1) + ' Academic Year';
        const p1 = Math.max(5, Math.round(minutes * 0.15 / 5) * 5);
        const p3 = Math.max(5, Math.round(minutes * 0.15 / 5) * 5);
        const p2 = Math.max(10, minutes - p1 - p3);
        const termVal = f.term || 'Term 1';
        const weekVal = num(f.week, 1);
        const dayChoice = f.day || 'Entire Week (Monday – Friday · 5 lessons)';
        const weekEndVal = f.weekEnding || '-';
        const teacherVal = f.teacher || '-';
        const classSizeVal = num(f.classSize, 40);
        // Support both single indicator string and multiple indicators array
        const indicator = (Array.isArray(f.indicator) ? f.indicator : [f.indicator]).filter(Boolean);
        const indicatorText = indicator.join('; ');
        const csCode = contentStandardCode(indicator);
        const knownCs = (f.indicator && TM.contentStandardFor) ? TM.contentStandardFor(f.country, f.subject, indicator) : null;
        const contentStandardLine = knownCs
          ? 'Content Standard: ' + knownCs.code + ' — ' + knownCs.text + ' (use this exact content standard)'
          : csCode
            ? 'Content Standard: ' + csCode + ' — (the exact official content standard statement that belongs to this indicator; keep the code ' + csCode + ')'
            : 'Content Standard: (the exact official content standard statement for this topic; include a code only if you are sure of it — never invent one)';

        let weekDays = null;
        if (/4 lessons/i.test(dayChoice)) weekDays = ['Monday', 'Tuesday', 'Thursday', 'Friday'];
        else if (/3 lessons/i.test(dayChoice)) weekDays = ['Monday', 'Wednesday', 'Friday'];
        else if (/^Entire Week/i.test(dayChoice)) weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

        const blockTemplate = (dayLabel, lessonLabel, isFollowUp) => [
          '## HEADER',
          ...(isFollowUp ? [] : [
            'Academic Year: ' + acadYear,
            'Term: ' + termVal,
            'Week: ' + weekVal,
            'Week Ending: ' + weekEndVal
          ]),
          'Day: ' + dayLabel,
          ...(isFollowUp ? [] : [
            'Teacher: ' + teacherVal,
            'Subject: ' + (f.subject || ''),
            'Class: ' + (f.level || ''),
            'Class Size: ' + classSizeVal,
            'Duration: ' + minutes + ' minutes',
            'Strand: ' + (f.strand || ''),
            'Sub Strand: ' + (f.substrand || '(state the relevant sub-strand)')
          ]),
          'Lesson: ' + lessonLabel,
          ...(isFollowUp ? [] : [
            contentStandardLine,
            'Indicator: ' + (indicatorText || '(exact indicator code and wording from the curriculum for this topic)')
          ]),
          'Performance Indicator: Learners can … (one clear, observable sentence saying what learners will do in this lesson)',
          'Core Competencies: (2–4 specific NaCCA core competencies, e.g. Critical Thinking and Problem Solving, Communication and Collaboration, Personal Development and Leadership)',
          'References: (curriculum or teacher-guide name for this subject; add a page number only if the teacher supplied one — never invent a page number or circular)',
          'Keywords: (3–5 comma-separated lesson keywords)',
          '',
          ...planPhaseScaffold(p1, p2, p3)
        ].join('\n');

        if (weekDays) {
          // Support both single indicator string and multiple indicators array
        const hasIndicator = Array.isArray(f.indicator) ? f.indicator.length > 0 : !!(f.indicator && String(f.indicator).trim());
        const isLangMulti = /\b(english|ghanaian\s+language|french)\b/i.test(f.subject || '') && !f.substrand && !hasIndicator;
          const langNote = isLangMulti
            ? [
                '- IMPORTANT FOR LANGUAGE SUBJECTS: Teach a DIFFERENT curriculum strand on each day across the week (for example: Monday = Oral Language / Listening & Speaking, Tuesday = Reading, Wednesday = Grammar Usage / Writing Conventions, Thursday = Writing, Friday = Extensive Reading / Literature).',
                '- In EVERY day\'s ## HEADER (Monday through Friday), explicitly include that day\'s own `Strand:`, `Sub Strand:`, `Content Standard:`, and `Indicator:` lines so each daily sheet displays its own strand.'
              ]
            : [];
          return [
            'Write a complete ' + weekDays.length + '-lesson FULL WEEK GES / NaCCA WEEKLY LESSON NOTES / LESSON PLAN covering ' + weekDays.join(', ') + ' in sequence.',
            'It is shown as the official bordered template: a cover block ("Lesson Plan" + term/academic year + Teacher/Subject/Class), then one sheet per day with the header grid (Week Ending, DAY, Subject, Duration, Strand, Class, Class Size, Sub Strand, Content Standard, Indicator, Lesson, Performance Indicator, Core Competencies, References, Keywords) and a three-row table: Phase / Duration | Learners Activities | Resources.',
            '',
            'Rules:',
            '- Output ALL ' + weekDays.length + ' days completely from start to finish. Do NOT skip days or write "same as Monday".',
            '- Progress logically across the week (Lesson 1 introduces the concept with concrete examples, middle lessons build fluency and application, and the final lesson consolidates problem solving/practice).',
            '- Every day must have its own specific worked examples, activities and assessment items — never repeat the same content on different days.',
            '- Keep each lesson clear and simple for the class: short sentences, easy examples, and only the key ideas for that day. Phase 2 should be short and step by step — not long or complicated.',
            ...langNote,
            '- Replace every [bracketed hint] with real content for this lesson. Never copy template hints, and never output square brackets or placeholders.',
            '- Copy the given header values exactly where they appear (term, week, week ending, teacher, subject, class, class size, duration, strand, sub strand, content standard, indicator).',
            '- Output ONLY the exact Markdown sections below for each day (no # titles, no extra prose, and do NOT use Markdown pipe tables):',
            '',
            weekDays.map((dName, i) => blockTemplate(dName, (i + 1) + ' of ' + weekDays.length, i > 0 && !isLangMulti)).join('\n\n')
          ].join('\n');
        }

        return [
          'Write a complete GES / NaCCA WEEKLY LESSON NOTES sheet (the "Lesson Plan" document) for ONE lesson in the exact structured format below.',
          'It is shown as the official bordered template: a cover block ("Lesson Plan" + term/academic year + Teacher/Subject/Class), a header grid ("1 TERM / WEEKLY LESSON NOTES / WEEK N", Week Ending, DAY, Subject, Duration, Strand, Class, Class Size, Sub Strand, Content Standard, Indicator, Lesson, Performance Indicator, Core Competencies, References, Keywords) and a three-row table: Phase / Duration | Learners Activities | Resources.',
          '',
          'Output ONLY these exact Markdown sections in this exact order (no # title above ## HEADER, no extra sections, and do NOT use Markdown pipe tables):',
          '',
          blockTemplate(dayChoice, f.lessonNum || '1 of 4', false),
          '',
          'CONTENT RULES:',
          '- Replace every [bracketed hint] with real, specific content for this lesson. Never copy template hints, and never output square brackets or placeholders.',
          '- Copy the given header values exactly (term, week, week ending, teacher, subject, class, class size, duration, strand, sub strand, content standard, indicator, lesson).',
          '- Learners Activities must be concrete and subject-specific: real worked examples with numbers or words, real questions, real practice problems — never generic filler like "teach the topic" or "ask questions".',
          '- Keep the lesson clear and simple for the class: short sentences, easy examples, and only the key ideas for this lesson. Keep the starter short, the new learning short and step by step (teacher explains and shows 1–2 easy examples, learners practise together, then practise alone, then a short assessment), and the reflection brief.'
        ].join('\n');
      }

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
    const cs = (f.indicator && TM.contentStandardFor) ? TM.contentStandardFor(f.country, f.subject, f.indicator) : null;
    const indicatorVal = Array.isArray(f.indicator) ? f.indicator.join('; ') : f.indicator;
    const rows = [
      ['Country / curriculum', f.country],
      ['Class / level', f.level],
      ['Subject', f.subject],
      ['Strand / topic', f.strand],
      ['Sub-strand', f.substrand],
      ['Content Standard', cs ? cs.code + ' — ' + cs.text : ''],
      ['Indicator', indicatorVal],
      ['Term', f.term],
      ['Week', f.week],
      ['Day', f.day],
      ['Week ending', f.weekEnding],
      ['Lesson', f.lessonNum],
      ['Teacher', f.teacher],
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
    if (type === 'plan' || type === 'notes') {
      parts.push('- MANDATORY LAYOUT: keep the exact "## HEADER" and "## PHASE 1/2/3" section names from TASK. Never rename, merge, reorder or replace them with another template, table or prose outline.');
    }
    return [
      { role: 'system', content: SYSTEM },
      { role: 'user', content: parts.join('\n') }
    ];
  }

  /* ------------------------------------------------------------------ */
  /* State                                                               */
  /* ------------------------------------------------------------------ */
  let S = TM.settings();
  const savedType = (TM.store.get('draft', {}) || {}).type;
  const state = {
    type: TYPES.some(t => t.id === savedType) ? savedType : 'plan',
    output: '',
    title: '',
    meta: '',
    gesMeta: null,
    streaming: false,
    ctrl: null,
    library: TM.store.get('library', []),
    chat: [],
    chatBusy: false,
    dlgId: null,
    installEvent: null,
    ind: { inited: false, limit: 100, rows: [] }
  };

  const draft = () => TM.store.get('draft', {});
  const setDraft = (k, v) => { const d = draft(); d[k] = v; TM.store.set('draft', d); };
  const typeDef = id => {
    if (id === 'weekly-scheme') return { id: 'weekly-scheme', label: 'Weekly Scheme', icon: '🗓️', blurb: 'All-subjects weekly learning scheme' };
    return TYPES.find(t => t.id === id) || TYPES[0];
  };

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */
  function init() {
    applyTheme();
    if (!TYPES.some(t => t.id === savedType)) setDraft('type', state.type);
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
    $('#printBtn').addEventListener('click', () => TM.printDoc(state.title, state.output, state.type, state.gesMeta));
    $('#pdfBtn').addEventListener('click', () => {
      TM.downloadPdf(TM.slug(state.title) + '.pdf', state.title, state.output, state.type, state.gesMeta);
    });
    $('#wordBtn').addEventListener('click', () => {
      TM.downloadWord(TM.slug(state.title) + '.doc', state.title, state.output, state.type, state.gesMeta);
    });
    $('#dlBtn').addEventListener('click', () => {
      TM.download(TM.slug(state.title) + '.md', state.output);
    });

    $('#fields').addEventListener('input', e => {
      const role = e.target.dataset.role;
      if (role === 'strand-own' || role === 'substrand-own' || role === 'indicator-own') {
        const key = role.replace('-own', '');
        const d = draft();
        d[key] = e.target.value;
        d[key + 'Own'] = true;
        TM.store.set('draft', d);
        const hidden = e.target.parentNode.querySelector('input[type="hidden"][data-key="' + key + '"]');
        if (hidden) hidden.value = e.target.value;
        if (key === 'strand') renderSubstrandOnly();
        else if (key === 'substrand') renderIndicatorOnly();
        return;
      }
      const k = e.target.dataset.key;
      if (!k) return;
      setDraft(k, e.target.value);
      if (k === 'subject') renderTopics();
    });

    $('#fields').addEventListener('change', e => {
      const role = e.target.dataset.role;
      if (role === 'strand' || role === 'substrand' || role === 'indicator') {
        const key = role;
        const d = draft();
        const selected = key === 'indicator'
          ? (e.target.multiple
              ? Array.from(e.target.options).filter(o => o.selected && o.value).map(o => o.value)
              : [e.target.value].filter(Boolean))
          : [];
        d[key] = key === 'indicator' ? packIndicatorValues(selected) : e.target.value;
        d[key + 'Own'] = false;
        if (key === 'strand') {
          d.substrand = '';
          d.substrandOwn = false;
          d.substrandPrev = '';
          d.indicator = '';
          d.indicatorOwn = false;
          d.indicatorPrev = '';
        } else if (key === 'substrand') {
          const ctx = topicContext();
          const inds = TM.indicatorsFor ? TM.indicatorsFor(ctx.country, ctx.level, ctx.subject, d.strand, d.substrand) : [];
          if (pruneIndicatorDraft(d, inds)) d.indicatorPrev = '';
        }
        TM.store.set('draft', d);
        if (key === 'indicator') {
          const hidden = e.target.parentNode.querySelector('input[type="hidden"][data-key="indicator"]');
          if (hidden) hidden.value = selected.join('; ');
          const noteEl = e.target.parentNode.querySelector('[data-ind-note]');
          if (noteEl) {
            if (selected.length) {
              const ctx = topicContext();
              const csLines = [];
              selected.forEach(v => {
                const cs = TM.contentStandardFor ? TM.contentStandardFor(ctx.country, ctx.subject, v) : null;
                if (cs) {
                  const line = cs.code + ' — ' + cs.text;
                  if (csLines.indexOf(line) === -1) csLines.push(line);
                }
              });
              noteEl.innerHTML = TM.esc(selected.join('; ')) +
                (csLines.length ? '<br><b>Content Standard:</b> ' + csLines.map(TM.esc).join('; ') : '');
            } else {
              const count = Math.max(0, e.target.options.length - 1);
              noteEl.textContent = count + ' indicator' + (count === 1 ? '' : 's') +
                (d.substrand ? ' for this sub-strand' : d.strand ? ' for this strand' : '') + '.';
            }
          }
          return;
        }
        renderTopics();
        return;
      }

      const k = e.target.dataset.key;
      if (!k) return;
      setDraft(k, e.target.value);
      if (k === 'country') { buildForm(); return; }
      if (k === 'level') {
        pruneTopicDraft(
          $('#f_country') ? $('#f_country').value : TM.settings().country,
          e.target.value,
          $('#f_subject') ? $('#f_subject').value.trim() : ''
        );
        syncSubjectList();
        return;
      }
      if (k === 'subject') {
        pruneTopicDraft(
          $('#f_country') ? $('#f_country').value : TM.settings().country,
          $('#f_level') ? $('#f_level').value : '',
          e.target.value.trim()
        );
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
        const ctx = topicContext();
        const opts = key === 'strand'
          ? ctx.strands.map(s => s.name)
          : key === 'substrand'
            ? TM.subsFor(ctx.country, ctx.level, ctx.subject, d.strand)
            : (TM.indicatorsFor ? TM.indicatorsFor(ctx.country, ctx.level, ctx.subject, d.strand, d.substrand).map(r => r.label) : []);
        if (want === 'own') {
          d[key + 'Own'] = true;
          if (!d[key] && d[key + 'Prev']) d[key] = d[key + 'Prev'];
        } else {
          d[key + 'Own'] = false;
          if (key === 'indicator') {
            const vals = indicatorValues(d.indicator);
            const bad = vals.filter(v => opts.indexOf(v) === -1);
            if (bad.length) {
              d.indicatorPrev = d.indicator;
              d.indicator = packIndicatorValues(vals.filter(v => opts.indexOf(v) !== -1));
            }
          } else if (d[key] && opts.indexOf(d[key]) === -1) {
            d[key + 'Prev'] = d[key];
            d[key] = '';
          }
          if (key === 'strand') {
            d.substrand = ''; d.substrandOwn = false;
            d.indicator = ''; d.indicatorOwn = false;
          } else if (key === 'substrand') {
            const inds = TM.indicatorsFor ? TM.indicatorsFor(ctx.country, ctx.level, ctx.subject, d.strand, d.substrand) : [];
            pruneIndicatorDraft(d, inds);
          }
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
    $('#dlgPdf').addEventListener('click', () => {
      const it = findLib(state.dlgId);
      if (it) TM.downloadPdf(TM.slug(it.title) + '.pdf', it.title, it.content, it.type, it.ges);
    });
    $('#dlgWord').addEventListener('click', () => {
      const it = findLib(state.dlgId);
      if (it) TM.downloadWord(TM.slug(it.title) + '.doc', it.title, it.content, it.type, it.ges);
    });
    $('#dlgPrint').addEventListener('click', () => {
      const it = findLib(state.dlgId);
      if (it) TM.printDoc(it.title, it.content, it.type, it.ges);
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

    wireIndicators();
    wireChat();
    wireSettings();

    $('#statusChip').addEventListener('click', () => showView('settings'));
    $('#installBtn').addEventListener('click', installApp);

    const heroStart = $('#heroStart');
    if (heroStart) heroStart.addEventListener('click', () => {
      const host = $('#typeGrid') || $('#genForm');
      if (host) host.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const subj = $('#f_subject');
      if (subj) setTimeout(() => subj.focus({ preventScroll: true }), 420);
    });
    $$('[data-goto]').forEach(btn => btn.addEventListener('click', () => showView(btn.dataset.goto)));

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
    if (name === 'weekly' && TM.weekly && TM.weekly.onOpen) TM.weekly.onOpen();
    if (name === 'indicators') openIndicatorsView();
    if (name === 'library') renderLibrary();
    if (name === 'assistant') { renderChat(); $('#chatInput').focus(); }
    if (name === 'settings') { hydrateSettings(); refreshStatus(); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------------ */
  /* Create view                                                         */
  /* ------------------------------------------------------------------ */
  function buildTypeGrid() {
    $('#typeGrid').innerHTML = TYPES.map((t, i) => (
      '<button type="button" class="type-card' + (t.id === state.type ? ' active' : '') + '" data-type="' + t.id + '" style="--i:' + i + '">' +
        '<span class="ico">' + (TYPE_ART[t.id] || '') + '</span>' +
        '<span class="type-text">' +
          '<b>' + TM.esc(t.label) + '</b>' +
          '<span class="type-desc">' + TM.esc(t.blurb) + '</span>' +
        '</span>' +
        '<span class="type-go" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>' +
      '</button>'
    )).join('');

    $('#typeGrid').addEventListener('click', e => {
      const card = e.target.closest('[data-type]');
      if (!card || state.streaming) return;
      state.type = card.dataset.type;
      setDraft('type', state.type); // remember the chosen resource type across reloads / offline
      $$('#typeGrid .type-card').forEach(c => c.classList.toggle('active', c.dataset.type === state.type));
      buildForm();
    });
  }

  /* Strand / sub-strand / indicator pickers -------------------------- */
  function topicContext() {
    const country = $('#f_country') ? $('#f_country').value : TM.settings().country;
    const level = $('#f_level') ? $('#f_level').value : '';
    const subject = $('#f_subject') ? $('#f_subject').value.trim() : '';
    return { country: country, level: level, subject: subject, strands: TM.strandsFor(country, level, subject) };
  }

  /* Indicator selection can be one string or an array when several are picked. */
  function indicatorValues(value) {
    if (Array.isArray(value)) return value.map(v => String(v || '').trim()).filter(Boolean);
    return String(value || '').trim() ? [String(value).trim()] : [];
  }

  function packIndicatorValues(list) {
    const vals = (list || []).map(v => String(v || '').trim()).filter(Boolean);
    return vals.length > 1 ? vals : (vals[0] || '');
  }

  /* Drop indicators that no longer belong to the current strand/sub-strand, keeping valid ones. */
  function pruneIndicatorDraft(d, inds) {
    if (!d.indicator || d.indicatorOwn) return false;
    const labels = (inds || []).map(r => r.label);
    const vals = indicatorValues(d.indicator);
    if (!vals.length) return false;
    const keep = vals.filter(v => labels.indexOf(v) !== -1);
    if (keep.length === vals.length) return false;
    d.indicator = packIndicatorValues(keep);
    if (!keep.length) d.indicatorOwn = false;
    return true;
  }

  function pruneTopicDraft(country, level, subject) {
    const d = draft();
    let changed = false;
    const strands = TM.strandsFor(country, level, subject);
    if (strands.length && d.strand && !d.strandOwn && !strands.some(s => s.name === d.strand)) {
      d.strand = '';
      d.substrand = '';
      d.indicator = '';
      d.strandOwn = false;
      d.substrandOwn = false;
      d.indicatorOwn = false;
      changed = true;
    }
    const subs = TM.subsFor(country, level, subject, d.strand);
    if (subs.length && d.substrand && !d.substrandOwn && subs.indexOf(d.substrand) === -1) {
      d.substrand = '';
      d.indicator = '';
      d.substrandOwn = false;
      d.indicatorOwn = false;
      changed = true;
    }
    const inds = TM.indicatorsFor ? TM.indicatorsFor(country, level, subject, d.strand, d.substrand) : [];
    if (inds.length && pruneIndicatorDraft(d, inds)) changed = true;
    if (changed) TM.store.set('draft', d);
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
    const isSub = key === 'substrand';
    const isInd = key === 'indicator';
    const vals = isInd ? indicatorValues(d[key]) : [];
    const val = isInd ? indicatorValues(d[key]).join('; ') : String(d[key] || '');
    const opts = isStrand
      ? ctx.strands.map(s => s.name)
      : isSub
        ? TM.subsFor(ctx.country, ctx.level, ctx.subject, d.strand)
        : (TM.indicatorsFor ? TM.indicatorsFor(ctx.country, ctx.level, ctx.subject, d.strand, d.substrand).map(r => r.label) : []);

    if (!opts.length) return plainTopicInput(key, d);

    const own = !!d[key + 'Own'] || (isInd
      ? vals.some(v => opts.indexOf(v) === -1)
      : (val !== '' && opts.indexOf(val) === -1));
    const mode = own ? 'own' : 'list';
    const listable = isInd
      ? vals.length > 0 && vals.every(v => opts.indexOf(v) !== -1)
      : opts.indexOf(val) !== -1;

    const emptyOpt = isStrand
      ? 'Choose a strand…'
      : isSub
        ? 'Choose a sub-strand…'
        : 'Choose an indicator…';

    // Support multiple indicator selection (user can Ctrl+click or the select will allow multiple)
    const multipleAttr = isInd ? ' multiple' : '';

    const select =
      '<select id="f_' + key + '" data-role="' + key + '" aria-label="' + TM.esc(f.label) + '"' + multipleAttr + '>' +
      '<option value="">' + emptyOpt + '</option>' +
      opts.map(o => '<option value="' + TM.esc(o) + '"' +
        ((isInd ? vals.indexOf(o) !== -1 : o === val) ? ' selected' : '') + '>' + TM.esc(o) + '</option>').join('') +
      '</select>';

    const ownInput =
      '<input type="text" id="f_' + key + '" data-role="' + key + '-own" value="' + TM.esc(isInd && vals.length > 1 ? vals.join('; ') : val) +
      '" placeholder="' + TM.esc(f.ph || '') + '" aria-label="' + TM.esc(f.label) + '">';

    const toggle =
      '<span class="mode-switch" role="group" aria-label="How to enter the ' + TM.esc(f.label.toLowerCase()) + '">' +
      '<button type="button" data-role="mode" data-topic="' + key + '" data-mode="list"' +
      (mode === 'list' ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>From list</button>' +
      '<button type="button" data-role="mode" data-topic="' + key + '" data-mode="own"' +
      (mode === 'own' ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>✎ Type my own</button>' +
      '</span>';

    let note = '';
    if (isStrand) {
      note = '<small class="src">' + (TM.strandSourceFor ? TM.strandSourceFor(ctx.country, ctx.level) : '') +
        (mode === 'own' ? ' — type any strand or topic you need.' : '') + '</small>';
    } else if (isInd) {
      const csLines = [];
      vals.forEach(v => {
        const cs = TM.contentStandardFor ? TM.contentStandardFor(ctx.country, ctx.subject, v) : null;
        if (cs) {
          const line = cs.code + ' — ' + cs.text;
          if (csLines.indexOf(line) === -1) csLines.push(line);
        }
      });
      const csHtml = csLines.length
        ? '<br><b>Content Standard:</b> ' + csLines.map(TM.esc).join('; ')
        : '';
      note = mode === 'own'
        ? '<small class="src">Type any indicator code or learning outcome you need.' + csHtml + '</small>'
        : '<small class="src" data-ind-note>' + (vals.length
            ? TM.esc(vals.join('; ')) + csHtml
            : (opts.length + ' indicator' + (opts.length === 1 ? '' : 's') +
               (d.substrand ? ' for this sub-strand' : d.strand ? ' for this strand' : '') + '.')) + '</small>';
    }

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
    const c = $('#slot-indicator');
    if (a) a.innerHTML = topicFieldHtml('strand', d);
    if (b) b.innerHTML = topicFieldHtml('substrand', d);
    if (c) c.innerHTML = topicFieldHtml('indicator', d);
  }

  function renderSubstrandOnly() {
    const d = draft();
    const b = $('#slot-substrand');
    const c = $('#slot-indicator');
    if (b) b.innerHTML = topicFieldHtml('substrand', d);
    if (c) c.innerHTML = topicFieldHtml('indicator', d);
  }

  function renderIndicatorOnly() {
    const c = $('#slot-indicator');
    if (c) c.innerHTML = topicFieldHtml('indicator', draft());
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

    const keys = ['country', 'level', 'subject', 'strand', 'substrand', 'indicator']
      .concat(t.fields || [])
      .concat(['language', 'extra']);

    let html = '';
    keys.forEach(k => {
      if (k === 'strand') {
        html += '<div class="topic-fields">' +
          '<div class="slot" id="slot-strand"></div>' +
          '<div class="slot" id="slot-substrand"></div>' +
          '<div class="slot" id="slot-indicator"></div>' +
          '</div>';
      } else if (k === 'substrand' || k === 'indicator') {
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
      if (k === 'indicator') {
        // The visible picker is a sibling of the hidden mirror input. Read the
        // visible select (supports several indicators) or the "type my own" box.
        const scope = el.parentNode || document;
        const select = el.tagName === 'SELECT' ? el : scope.querySelector('select[data-role="indicator"]');
        const own = el.tagName === 'SELECT' ? null : scope.querySelector('[data-role="indicator-own"]');
        if (select && select.options) {
          const selected = Array.from(select.options)
            .filter(opt => opt.selected && opt.value)
            .map(opt => opt.value);
          out[k] = selected.length > 1 ? selected : (selected[0] || '');
        } else if (own) {
          out[k] = own.value.trim();
        } else {
          out[k] = String(el.value || '').trim();
        }
      } else {
        out[k] = el.type === 'number' ? Number(el.value || 0) : el.value.trim();
      }
    });
    return out;
  }

  function titleFor(type, f) {
    const base = typeDef(type).label;
    const topic = f.strand || f.subject || '';
    const wk = (type === 'plan' && f.week) ? (' · Week ' + f.week) : '';
    return base + ' — ' + f.subject + wk + (topic && topic !== f.subject ? ' · ' + topic : '');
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
    state.gesMeta = gesMetaFromForm(f);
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
          $('#doc').innerHTML = TM.renderDoc(state.type, state.output, state.gesMeta);
        }
      }
      state.output = cleanOutput(state.output);
      if (!state.output.trim()) throw new Error('The AI returned nothing. Try again, or switch AI source in Settings.');
      $('#doc').innerHTML = TM.renderDoc(state.type, state.output, state.gesMeta);
      toast('Generated — save it if you want to keep it', 'good');
    } catch (err) {
      const aborted = err && (err.name === 'AbortError' || /abort/i.test(err.message || ''));
      if (aborted && state.output.trim()) {
        state.output = cleanOutput(state.output);
        $('#doc').innerHTML = TM.renderDoc(state.type, state.output, state.gesMeta);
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
    if (s.mode === 'cloud') return 'Using Cloud AI.';
    if (s.mode === 'ollama') return 'Using Ollama on this computer.';
    return TM.ai.hasCloudKey(s)
      ? 'Using Cloud AI first (faster), with Ollama as automatic backup.'
      : 'Using Cloud AI if available, otherwise Ollama on this computer.';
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
      '<div class="tiny" style="margin-top:8px">Check the AI source in Settings — paste a free cloud key under Cloud AI, or make sure Ollama is running.</div></div>';
  }

  /* ------------------------------------------------------------------ */
  /* Indicators                                                          */
  /* ------------------------------------------------------------------ */
  const IND_LEVELS = ['Basic 1', 'Basic 2', 'Basic 3', 'Basic 4', 'Basic 5', 'Basic 6', 'JHS 1', 'JHS 2', 'JHS 3'];

  function openIndicatorsView() {
    if (!state.ind.inited) {
      state.ind.inited = true;
      const lvlEl = $('#indLevel');
      lvlEl.innerHTML = '<option value="">All classes (Basic 1–JHS 3)</option>' +
        IND_LEVELS.map(l => '<option value="' + TM.esc(l) + '">' + TM.esc(l) + '</option>').join('');
      const d = draft();
      if (d.level && IND_LEVELS.indexOf(d.level) !== -1) lvlEl.value = d.level;
      syncIndicatorFilters(d.subject || '');
      if (d.strand && Array.from($('#indStrand').options).some(o => o.value === d.strand)) {
        $('#indStrand').value = d.strand;
        syncIndicatorFilters($('#indSubject').value);
      }
      if (d.substrand && Array.from($('#indSubstrand').options).some(o => o.value === d.substrand)) {
        $('#indSubstrand').value = d.substrand;
      }
    }
    renderIndicators();
  }

  function syncIndicatorFilters(preferredSubject) {
    const level = $('#indLevel').value;
    const subjEl = $('#indSubject');
    const strandEl = $('#indStrand');
    const subEl = $('#indSubstrand');

    const prevSubj = preferredSubject !== undefined ? preferredSubject : subjEl.value;
    const prevStrand = strandEl.value;
    const prevSub = subEl.value;

    const meta = TM.browseIndicators ? TM.browseIndicators({
      country: 'Ghana — GES / NaCCA',
      level: level,
      subject: prevSubj,
      strand: prevStrand
    }) : { subjects: [], strands: [], subs: [] };

    subjEl.innerHTML = '<option value="">All subjects</option>' +
      meta.subjects.map(s => '<option value="' + TM.esc(s) + '">' + TM.esc(s) + '</option>').join('');
    subjEl.value = meta.subjects.indexOf(prevSubj) !== -1 ? prevSubj : '';

    const activeSubj = subjEl.value;
    const meta2 = (TM.browseIndicators && activeSubj) ? TM.browseIndicators({
      country: 'Ghana — GES / NaCCA',
      level: level,
      subject: activeSubj,
      strand: prevStrand
    }) : { strands: [], subs: [] };

    strandEl.innerHTML = '<option value="">All strands</option>' +
      meta2.strands.map(s => '<option value="' + TM.esc(s) + '">' + TM.esc(s) + '</option>').join('');
    strandEl.disabled = !activeSubj || !meta2.strands.length;
    strandEl.value = meta2.strands.indexOf(prevStrand) !== -1 ? prevStrand : '';

    const activeStrand = strandEl.value;
    const meta3 = (TM.browseIndicators && activeSubj && activeStrand) ? TM.browseIndicators({
      country: 'Ghana — GES / NaCCA',
      level: level,
      subject: activeSubj,
      strand: activeStrand
    }) : { subs: [] };

    subEl.innerHTML = '<option value="">All sub-strands</option>' +
      meta3.subs.map(s => '<option value="' + TM.esc(s) + '">' + TM.esc(s) + '</option>').join('');
    subEl.disabled = !activeStrand || !meta3.subs.length;
    subEl.value = meta3.subs.indexOf(prevSub) !== -1 ? prevSub : '';
  }

  function renderIndicators() {
    const level = $('#indLevel').value;
    const subject = $('#indSubject').value;
    const strand = $('#indStrand').value;
    const sub = $('#indSubstrand').value;
    const query = $('#indSearch').value.trim();

    const res = TM.browseIndicators ? TM.browseIndicators({
      country: 'Ghana — GES / NaCCA',
      level: level,
      subject: subject,
      strand: strand,
      sub: sub,
      query: query
    }) : { rows: [] };

    state.ind.rows = res.rows;
    const total = res.rows.length;
    const shown = res.rows.slice(0, state.ind.limit);

    $('#indSummary').textContent = total
      ? (shown.length < total
          ? 'Showing ' + shown.length + ' of ' + total + ' indicators — use filters or search to narrow.'
          : total + ' indicator' + (total === 1 ? '' : 's') + ' · Ghana NaCCA')
      : 'No matching indicators.';

    const host = $('#indList');
    if (!total) {
      host.innerHTML = '<div class="empty"><b>No indicators match</b>Try clearing a filter or searching a different keyword.</div>';
      return;
    }

    let html = shown.map((r, i) => {
      const cs = r.contentStandard || null;
      return '<article class="ind-card" data-ind-i="' + i + '">' +
        '<div class="ind-card-head">' +
          '<span class="ind-code">' + TM.esc(r.code) + '</span>' +
          '<span class="ind-path">' + TM.esc([r.level, r.subject, r.strand, r.sub].filter(Boolean).join(' › ')) + '</span>' +
        '</div>' +
        (cs ? '<p class="ind-cs"><span class="ind-cs-k">Content Standard</span> ' + TM.esc(cs.code) + ' — ' + TM.esc(cs.text) + '</p>' : '') +
        '<p class="ind-text">' + TM.esc(r.text) + '</p>' +
        '<div class="ind-actions">' +
          '<button type="button" class="btn sm primary" data-ind-use="' + i + '">Use in Create</button>' +
          '<button type="button" class="btn sm" data-ind-copy="' + i + '">Copy</button>' +
        '</div>' +
      '</article>';
    }).join('');

    if (shown.length < total) {
      html += '<div class="ind-more"><button type="button" class="btn sm" id="indMoreBtn">Show more (' + (total - shown.length) + ' remaining)</button></div>';
    }
    host.innerHTML = html;
  }

  function wireIndicators() {
    $('#indLevel').addEventListener('change', () => {
      state.ind.limit = 100;
      syncIndicatorFilters();
      renderIndicators();
    });
    $('#indSubject').addEventListener('change', () => {
      state.ind.limit = 100;
      $('#indStrand').value = '';
      $('#indSubstrand').value = '';
      syncIndicatorFilters();
      renderIndicators();
    });
    $('#indStrand').addEventListener('change', () => {
      state.ind.limit = 100;
      $('#indSubstrand').value = '';
      syncIndicatorFilters();
      renderIndicators();
    });
    $('#indSubstrand').addEventListener('change', () => {
      state.ind.limit = 100;
      renderIndicators();
    });
    $('#indSearch').addEventListener('input', () => {
      state.ind.limit = 100;
      renderIndicators();
    });
    $('#indReset').addEventListener('click', () => {
      $('#indLevel').value = '';
      $('#indSubject').value = '';
      $('#indStrand').value = '';
      $('#indSubstrand').value = '';
      $('#indSearch').value = '';
      state.ind.limit = 100;
      syncIndicatorFilters('');
      renderIndicators();
    });
    $('#indList').addEventListener('click', async e => {
      if (e.target.id === 'indMoreBtn') {
        state.ind.limit += 150;
        renderIndicators();
        return;
      }
      const copyBtn = e.target.closest('[data-ind-copy]');
      if (copyBtn) {
        const item = state.ind.rows[Number(copyBtn.dataset.indCopy)];
        if (!item) return;
        const ok = await TM.copyText(item.label);
        toast(ok ? 'Indicator copied' : 'Copy failed', ok ? 'good' : 'bad');
        return;
      }
      const useBtn = e.target.closest('[data-ind-use]');
      if (useBtn) {
        const item = state.ind.rows[Number(useBtn.dataset.indUse)];
        if (!item) return;
        const d = draft();
        d.country = 'Ghana — GES / NaCCA';
        d.level = item.level;
        d.subject = item.subject;
        d.strand = item.strand;
        d.strandOwn = false;
        d.substrand = item.sub;
        d.substrandOwn = false;
        d.indicator = item.label;
        d.indicatorOwn = false;
        const strands = TM.strandsFor(d.country, d.level, d.subject);
        if (strands.length && !strands.some(s => s.name === d.strand)) d.strandOwn = true;
        const subs = TM.subsFor(d.country, d.level, d.subject, d.strand);
        if (subs.length && subs.indexOf(d.substrand) === -1) d.substrandOwn = true;
        const inds = TM.indicatorsFor ? TM.indicatorsFor(d.country, d.level, d.subject, d.strand, d.substrand) : [];
        if (inds.length && indicatorValues(d.indicator).some(v => !inds.some(r => r.label === v))) d.indicatorOwn = true;
        TM.store.set('draft', d);
        buildForm();
        showView('create');
        toast('Loaded ' + item.code + ' into Create', 'good');
      }
    });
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
      host.innerHTML = '<div class="empty"><img class="empty-art" src="assets/img/library-empty.svg" alt="" width="260" height="170"><b>' + (state.library.length ? 'No matches' : 'Nothing saved yet') + '</b>' +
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
      ges: state.gesMeta || null,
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
    $('#dlgDoc').innerHTML = TM.renderDoc(it.type, it.content, it.ges);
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
    $('#setTheme').value = S.theme;

    $('#setCountry').innerHTML = window.CURRICULA.map(c =>
      '<option' + (c.name === S.country ? ' selected' : '') + '>' + TM.esc(c.name) + '</option>').join('');
    $('#setLanguage').innerHTML = window.LANGUAGES.map(l =>
      '<option' + (l === S.language ? ' selected' : '') + '>' + TM.esc(l) + '</option>').join('');

    const preset = $('#setCloudPreset');
    if (preset) {
      preset.innerHTML = Object.keys(TM.PRESETS).map(k =>
        '<option value="' + k + '"' + (k === (S.cloudPreset || 'gemini') ? ' selected' : '') + '>' +
        TM.esc(TM.PRESETS[k].label) + '</option>').join('');
    }
    if ($('#setCloudBase')) $('#setCloudBase').value = S.cloudBase || '';
    if ($('#setCloudKey')) $('#setCloudKey').value = S.cloudKey || '';
    if ($('#setCloudModel')) $('#setCloudModel').value = S.cloudModel || '';
    updateKeyHint();
  }

  function updateKeyHint() {
    const presetEl = $('#setCloudPreset');
    if (!presetEl) return;
    const p = TM.PRESETS[presetEl.value] || TM.PRESETS.custom;
    const hint = $('#keyHint');
    if (hint) {
      hint.innerHTML = (p.keyUrl
        ? 'Get a free key: <a href="' + p.keyUrl + '" target="_blank" rel="noopener">' + p.keyUrl.replace(/^https?:\/\//, '') + '</a>. '
        : 'Any provider that speaks the OpenAI chat-completions format works. ') +
        'The key is saved in this browser only. If no key is saved, TeachMate tries the built-in server AI (<code>server.js</code>).';
    }
    const dl = $('#cloudModels');
    if (dl) {
      dl.innerHTML = Object.keys(TM.PRESETS)
        .filter(k => TM.PRESETS[k].model)
        .map(k => '<option value="' + TM.esc(TM.PRESETS[k].model) + '"></option>').join('');
    }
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
      if (!el) return;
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
        if (/^cloud/.test(key)) refreshStatus();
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

    const presetEl = $('#setCloudPreset');
    if (presetEl) {
      presetEl.addEventListener('change', () => {
        const key = presetEl.value;
        const p = TM.PRESETS[key];
        if (p && key !== 'custom') {
          if ($('#setCloudBase')) $('#setCloudBase').value = p.base;
          if ($('#setCloudModel')) $('#setCloudModel').value = p.model;
          TM.saveSettings({ cloudPreset: key, cloudBase: p.base, cloudModel: p.model });
        } else {
          TM.saveSettings({ cloudPreset: key });
        }
        updateKeyHint();
        refreshStatus();
      });
    }

    $('#btnTestOllama').addEventListener('click', async () => {
      const res = $('#resOllama');
      res.textContent = 'Checking…';
      try {
        const models = await TM.ai.ollamaTags($('#setOllamaUrl').value || 'http://localhost:11434', 4000);
        if (!models.length) {
          res.textContent = 'Connected, but no models installed. Run: ollama pull qwen2.5:3b';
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
      // Save whatever is in the fields first, so a typed key is not lost on blur.
      const current = {
        cloudBase: ($('#setCloudBase') ? $('#setCloudBase').value : '').trim(),
        cloudKey: ($('#setCloudKey') ? $('#setCloudKey').value : '').trim(),
        cloudModel: ($('#setCloudModel') ? $('#setCloudModel').value : '').trim()
      };
      TM.saveSettings(current);
      try {
        const info = await TM.ai.testCloud(current);
        const where = info.via === 'server' ? 'built-in server' : (info.model || 'cloud key');
        if (info.switchedFrom) {
          if ($('#setCloudModel')) $('#setCloudModel').value = info.model;
          res.textContent = 'Connected — "' + info.switchedFrom + '" is not available on this key; using "' + info.model + '" instead.';
          toast('Cloud AI ready (' + info.model + ')', 'good');
        } else {
          res.textContent = 'Connected — ' + where + (info.via === 'key' && info.models && info.models.length ? ' · key accepted' : '');
          toast('Cloud AI ready', 'good');
        }
        refreshStatus();
      } catch (e) {
        res.textContent = e.message;
        toast('Cloud AI not ready', 'bad');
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
            type: (it.type === 'weekly-scheme' || TYPES.some(t => t.id === it.type)) ? it.type : 'plan',
            title: it.title || 'Untitled',
            meta: it.meta || '',
            ges: it.ges || null,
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
      if (!confirm('Delete all saved work in this browser? Your AI settings stay.')) return;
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
    if (st.cloud.ok) {
      parts.push('Cloud AI ready' + (st.cloud.via === 'server' ? ' (built-in server)' : '') + (st.cloud.model ? ' · ' + st.cloud.model : ''));
    } else if (st.cloud.error) {
      parts.push('Cloud AI not set up');
    }
    if (st.ollama.ok) parts.push('Ollama ready' + (st.ollama.model ? ' · ' + st.ollama.model : ''));
    else if (st.ollama.error) parts.push('Ollama offline');

    $('#ollamaModels').innerHTML = st.ollama.models.map(m => '<option value="' + TM.esc(m) + '"></option>').join('');
    if (st.ollama.ok && st.ollama.model && TM.settings().ollamaModel !== st.ollama.model) {
      TM.saveSettings({ ollamaModel: st.ollama.model });
    }
    if (st.ollama.ok && st.ollama.model && document.activeElement !== $('#setOllamaModel')) {
      $('#setOllamaModel').value = st.ollama.model;
    }
    if (st.healed) {
      // "Cloud only" was saved with no cloud usable; we switched to Auto so Ollama can answer.
      $$('#modeRow input').forEach(r => { r.checked = r.value === st.mode; });
      if (set) set.title = 'Cloud was not set up, so the AI source was switched to Auto (Ollama answers).';
    }

    if (st.cloud.ok || st.ollama.ok) {
      chip.classList.add('ok');
      label.textContent = st.cloud.ok ? ('Cloud AI · ' + (st.cloud.model || 'ready')) : ('Ollama · ' + (st.ollama.model || 'ready'));
    } else {
      chip.classList.add('bad');
      label.textContent = 'Set up AI in Settings';
    }
    chip.title = parts.join(' · ') || 'AI connection status';

    if (set) {
      set.className = 'chip ' + ((st.cloud.ok || st.ollama.ok) ? 'ok' : 'bad');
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

  function saveItemToLibrary(item, silent) {
    if (!item || !String(item.content || '').trim()) {
      if (!silent) toast('Nothing to save yet', 'bad');
      return false;
    }
    if (state.library.some(x => x.content === item.content)) {
      if (!silent) toast('Already saved', 'good');
      return true;
    }
    state.library.unshift({
      id: TM.uid(),
      type: item.type || 'plan',
      title: item.title || 'Untitled',
      meta: item.meta || '',
      ges: item.ges || null,
      content: item.content,
      ts: Date.now()
    });
    const ok = TM.store.set('library', state.library);
    if (!ok) {
      if (!silent) toast('Could not save — storage is full', 'bad');
      return false;
    }
    renderLibrary();
    updateLibCount();
    if (!silent) toast('Saved to library', 'good');
    return true;
  }

  TM.planPhaseScaffold = planPhaseScaffold;
  TM.planContentStandard = planContentStandard;
  TM.gesMetaFromForm = gesMetaFromForm;
  TM.host = {
    systemPrompt: SYSTEM,
    cleanOutput,
    toast,
    saveToLibrary: saveItemToLibrary
  };

  /* ------------------------------------------------------------------ */
  init();
})();
