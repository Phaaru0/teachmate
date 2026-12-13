/* TeachMate — Weekly Pack (All-Subjects Learning Scheme + Batch Lesson Plans) */
(function () {
  'use strict';

  const TM = window.TM;
  const $ = (sel, root) => (root || document).querySelector(sel);

  const CORE_MATCH = [
    'English Language', 'Mathematics', 'Science', 'Integrated Science',
    'Our World Our People', 'Social Studies', 'Computing',
    'Religious and Moral Education'
  ];

  const DAYS_BY_COUNT = {
    '5': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    '4': ['Monday', 'Tuesday', 'Thursday', 'Friday'],
    '3': ['Monday', 'Wednesday', 'Friday'],
    '2': ['Tuesday', 'Thursday'],
    '1': ['Wednesday']
  };

  function defaultLessonsForSubject(name) {
    const s = String(name || '').toLowerCase();
    if (/\b(english|math|mathematics|literacy|numeracy)\b/.test(s)) return 5;
    if (/\b(science|integrated science)\b/.test(s)) return 4;
    if (/\b(our world|owop|social studies|ghanaian language)\b/.test(s)) return 3;
    if (/\b(computing|religious|rme|history|creative arts|career|french|physical|pe)\b/.test(s)) return 2;
    return 3;
  }

  const state = {
    inited: false,
    busy: false,
    ctrl: null,
    schemeMd: '',
    schemeMeta: '',
    parsed: { meta: {}, subjects: [] },
    plans: {},
    checkedPlanSubjects: {},
    activePreview: '',
    editingScheme: false
  };

  function getSaved() {
    return TM.store.get('weeklyPack', {});
  }

  function saveState() {
    const f = readSetup();
    TM.store.set('weeklyPack', {
      form: f,
      schemeMd: state.schemeMd,
      schemeMeta: state.schemeMeta,
      plans: state.plans,
      checkedPlanSubjects: state.checkedPlanSubjects,
      activePreview: state.activePreview
    });
  }

  function toast(msg, kind) {
    if (TM.host && TM.host.toast) TM.host.toast(msg, kind);
  }

  function cleanOutput(text) {
    if (TM.host && TM.host.cleanOutput) return TM.host.cleanOutput(text);
    return String(text || '').trim();
  }

  function num(v, d) {
    const n = Number(v);
    return isFinite(n) && n > 0 ? n : d;
  }

  function isMultiStrandSubject(name) {
    return /\b(english|ghanaian\s+language|french|literacy)\b/i.test(String(name || ''));
  }

  /* ------------------------------------------------------------------ */
  /* Setup, subjects & official curriculum strands                       */
  /* ------------------------------------------------------------------ */
  function allSubjectsList(customList) {
    const country = $('#wkCountry') ? $('#wkCountry').value : '';
    const level = $('#wkLevel') ? $('#wkLevel').value : '';
    const official = (TM.subjectsFor && country && level) ? TM.subjectsFor(country, level) : [];
    const saved = getSaved().form || {};
    const custom = Array.isArray(customList) ? customList : (saved.customSubjects || []);
    const merged = (official || []).slice();
    custom.forEach(c => {
      const clean = String(c || '').trim();
      if (clean && merged.indexOf(clean) === -1) merged.push(clean);
    });
    return merged;
  }

  function getAvailableSubjects() {
    const checked = Array.from($('#wkSubjects').querySelectorAll('input[type="checkbox"]:checked')).map(i => i.value);
    if (checked.length) return checked;
    return allSubjectsList();
  }

  function getStrandsForSubj(subj) {
    const country = $('#wkCountry') ? $('#wkCountry').value : '';
    const level = $('#wkLevel') ? $('#wkLevel').value : '';
    return (TM.strandsFor && country && level && subj) ? (TM.strandsFor(country, level, subj) || []) : [];
  }

  function getSubsForStrand(subj, strandName) {
    const country = $('#wkCountry') ? $('#wkCountry').value : '';
    const level = $('#wkLevel') ? $('#wkLevel').value : '';
    if (TM.subsFor && country && level && subj && strandName) {
      const subs = TM.subsFor(country, level, subj, strandName);
      if (subs && subs.length) return subs;
    }
    const strands = getStrandsForSubj(subj);
    const hit = strands.find(s => s.name === strandName);
    return (hit && hit.subs) ? hit.subs : [];
  }

  function getIndicatorsForStrand(subj, strandName, subStrandName) {
    const country = $('#wkCountry') ? $('#wkCountry').value : '';
    const level = $('#wkLevel') ? $('#wkLevel').value : '';
    if (!TM.indicatorsFor || !country || !level || !subj) return [];
    return TM.indicatorsFor(country, level, subj, strandName || '', subStrandName || '') || [];
  }

  function readStrandRules() {
    const container = $('#wkIndRows');
    if (!container) return [];
    const rows = Array.from(container.querySelectorAll('.wk-ind-row'));
    return rows.map(row => {
      const subjSel = row.querySelector('.wk-ind-subj');
      const strandSel = row.querySelector('.wk-ind-strand');
      const subSel = row.querySelector('.wk-ind-sub');
      const indSel = row.querySelector('.wk-ind-code');
      const subj = subjSel ? subjSel.value : '';
      const strand = strandSel ? strandSel.value : '';
      const subStrand = subSel ? subSel.value : '';
      const indicator = indSel ? indSel.value : '';
      const indicatorText = (indSel && indSel.options[indSel.selectedIndex]) ? indSel.options[indSel.selectedIndex].text : '';
      return { subject: subj, strand, subStrand, indicator, indicatorText };
    }).filter(r => r.subject);
  }

  function renderIndRows(rulesList) {
    const container = $('#wkIndRows');
    if (!container) return;
    const subjects = getAvailableSubjects();
    const rules = Array.isArray(rulesList) ? rulesList : ((getSaved().form || {}).strandRules || []);

    if (!rules.length) {
      container.innerHTML = '<div class="tiny muted" style="padding:6px 0">No custom strand rules added. Click "+ Add Strand / Indicator Rule" below to specify official strands and indicators for your subjects.</div>';
      return;
    }

    container.innerHTML = rules.map((r, idx) => {
      const subj = (subjects.indexOf(r.subject) !== -1 ? r.subject : '') || subjects[0] || '';
      const strands = getStrandsForSubj(subj);
      const strandNames = strands.map(s => s.name);
      const strandName = (strandNames.indexOf(r.strand) !== -1 ? r.strand : '') || (strands[0] && strands[0].name) || '';

      const subStrands = getSubsForStrand(subj, strandName);
      const subStrandName = (subStrands.indexOf(r.subStrand) !== -1 ? r.subStrand : '') || subStrands[0] || '';

      const indicators = getIndicatorsForStrand(subj, strandName, subStrandName);
      const indCodes = indicators.map(i => i.code);
      const indCode = (indCodes.indexOf(r.indicator) !== -1 ? r.indicator : '') || (indicators[0] && indicators[0].code) || '';

      const subjOpts = subjects.map(s => '<option value="' + TM.esc(s) + '"' + (s === subj ? ' selected' : '') + '>' + TM.esc(s) + '</option>').join('');
      const strandOpts = strands.map(st => '<option value="' + TM.esc(st.name) + '"' + (st.name === strandName ? ' selected' : '') + '>' + TM.esc(st.name) + '</option>').join('');
      const subOpts = subStrands.map(sub => '<option value="' + TM.esc(sub) + '"' + (sub === subStrandName ? ' selected' : '') + '>' + TM.esc(sub) + '</option>').join('');
      const indOpts = indicators.map(ind => {
        const fullLabel = ind.code + ' — ' + (ind.text || ind.label || '');
        const shortLabel = fullLabel.length > 75 ? (fullLabel.slice(0, 72) + '…') : fullLabel;
        return '<option value="' + TM.esc(ind.code) + '"' + (ind.code === indCode ? ' selected' : '') + '>' + TM.esc(shortLabel) + '</option>';
      }).join('');

      return '<div class="wk-ind-row" data-ind-idx="' + idx + '">' +
        '<select class="wk-ind-subj" data-ind-fld="subject" aria-label="Subject">' + subjOpts + '</select>' +
        '<select class="wk-ind-strand" data-ind-fld="strand" aria-label="Strand">' + (strandOpts || '<option value="">No strands</option>') + '</select>' +
        '<select class="wk-ind-sub" data-ind-fld="subStrand" aria-label="Sub-strand">' + (subOpts || '<option value="">No sub-strands</option>') + '</select>' +
        '<div class="row" style="gap:6px">' +
          '<select class="wk-ind-code" data-ind-fld="indicator" style="flex:1;min-width:0" aria-label="Indicator">' + (indOpts || '<option value="">No indicators</option>') + '</select>' +
          '<button type="button" class="btn sm danger wk-ind-del" title="Remove rule">✕</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function addNewStrandRule() {
    const subjects = getAvailableSubjects();
    const subj = subjects[0] || '';
    const strands = getStrandsForSubj(subj);
    const strandName = strands[0] ? strands[0].name : '';
    const subs = getSubsForStrand(subj, strandName);
    const subStrand = subs[0] || '';
    const inds = getIndicatorsForStrand(subj, strandName, subStrand);
    const indicator = inds[0] ? inds[0].code : '';
    const indicatorText = inds[0] ? (inds[0].code + ' — ' + (inds[0].text || inds[0].label || '')) : '';

    const newRule = { subject: subj, strand: strandName, subStrand: subStrand, indicator, indicatorText };
    const currentRules = readStrandRules();
    const updated = currentRules.concat([newRule]);
    renderIndRows(updated);
    saveState();
  }

  function syncLevels(preferred) {
    const country = $('#wkCountry').value;
    const levels = TM.levelsFor(country);
    const el = $('#wkLevel');
    el.innerHTML = '<option value="">Select class…</option>' +
      levels.map(l => '<option value="' + TM.esc(l) + '">' + TM.esc(l) + '</option>').join('');
    if (preferred && levels.indexOf(preferred) !== -1) el.value = preferred;
    else if (levels.length) el.value = levels[0];
  }

  function readLessonsMap() {
    const map = {};
    Array.from($('#wkSubjects').querySelectorAll('select[data-wk-lessons]')).forEach(sel => {
      map[sel.dataset.wkLessons] = Math.min(5, Math.max(1, num(sel.value, 3)));
    });
    return map;
  }

  function renderSubjectsGrid(checkedList, customList, lessonsMap) {
    const list = allSubjectsList(customList);
    const prevChecked = Array.isArray(checkedList)
      ? checkedList
      : Array.from($('#wkSubjects').querySelectorAll('input[type="checkbox"]:checked')).map(i => i.value);
    const useDefault = !Array.isArray(checkedList) && prevChecked.length === 0;
    const savedLessons = (getSaved().form || {}).subjectLessons || {};
    const domLessons = readLessonsMap();
    const mergedLessons = Object.assign({}, savedLessons, domLessons, lessonsMap || {});

    $('#wkSubjects').innerHTML = list.map(subj => {
      const on = useDefault ? true : prevChecked.indexOf(subj) !== -1;
      const count = Math.min(5, Math.max(1, num(mergedLessons[subj], defaultLessonsForSubject(subj))));
      const opts = [5, 4, 3, 2, 1].map(n =>
        '<option value="' + n + '"' + (n === count ? ' selected' : '') + '>' + n + (n === 1 ? ' lesson' : ' lessons') + '</option>'
      ).join('');
      return '<div class="wk-subj-chip">' +
        '<label class="wk-subj-check">' +
          '<input type="checkbox" value="' + TM.esc(subj) + '"' + (on ? ' checked' : '') + '>' +
          '<span class="wk-subj-name">' + TM.esc(subj) + '</span>' +
        '</label>' +
        '<select class="wk-subj-lessons" data-wk-lessons="' + TM.esc(subj) + '" aria-label="Lessons per week for ' + TM.esc(subj) + '">' + opts + '</select>' +
      '</div>';
    }).join('');
  }

  function readSetup() {
    const checked = Array.from($('#wkSubjects').querySelectorAll('input[type="checkbox"]:checked')).map(i => i.value);
    const subjectLessons = readLessonsMap();
    const official = TM.subjectsFor($('#wkCountry').value, $('#wkLevel').value) || [];
    const allInputs = Array.from($('#wkSubjects').querySelectorAll('input[type="checkbox"]')).map(i => i.value);
    const customSubjects = allInputs.filter(s => official.indexOf(s) === -1);
    const subjectItems = checked.map(name => ({
      name,
      lessons: Math.min(5, Math.max(1, num(subjectLessons[name], defaultLessonsForSubject(name))))
    }));
    return {
      country: $('#wkCountry').value,
      level: $('#wkLevel').value,
      term: $('#wkTerm').value,
      week: num($('#wkWeek').value, 1),
      weekEnding: $('#wkEnding').value.trim(),
      duration: num($('#wkDuration').value, 60),
      classSize: num($('#wkClassSize').value, 40),
      teacher: $('#wkTeacher').value.trim(),
      language: $('#wkLanguage').value,
      subjects: checked,
      subjectLessons,
      subjectItems,
      customSubjects,
      notes: $('#wkNotes').value.trim(),
      strandRules: readStrandRules()
    };
  }

  function initSetup() {
    const saved = getSaved();
    const f = saved.form || {};
    const s = TM.settings();
    const draft = TM.store.get('draft', {});

    $('#wkCountry').innerHTML = (window.CURRICULA || []).map(c =>
      '<option value="' + TM.esc(c.name) + '">' + TM.esc(c.name) + '</option>'
    ).join('');
    $('#wkCountry').value = f.country || draft.country || s.country || (window.CURRICULA[0] && window.CURRICULA[0].name) || '';

    syncLevels(f.level || draft.level || '');

    $('#wkLanguage').innerHTML = (window.LANGUAGES || ['English']).map(l =>
      '<option value="' + TM.esc(l) + '">' + TM.esc(l) + '</option>'
    ).join('');
    $('#wkLanguage').value = f.language || draft.language || s.language || 'English';

    $('#wkTerm').value = f.term || draft.term || 'Term 1';
    $('#wkWeek').value = f.week || draft.week || 1;
    $('#wkEnding').value = f.weekEnding || draft.weekEnding || '';
    $('#wkDuration').value = f.duration || 60;
    $('#wkClassSize').value = f.classSize || draft.classSize || 40;
    $('#wkTeacher').value = f.teacher || draft.teacher || '';
    $('#wkNotes').value = f.notes || '';

    renderSubjectsGrid(f.subjects, f.customSubjects, f.subjectLessons);
    renderIndRows(f.strandRules);

    if (saved.schemeMd) {
      state.schemeMd = saved.schemeMd;
      state.schemeMeta = saved.schemeMeta || '';
      state.plans = saved.plans || {};
      state.checkedPlanSubjects = saved.checkedPlanSubjects || {};
      state.activePreview = saved.activePreview || '';
      paintScheme(false);
    }

    wire();
  }

  /* ------------------------------------------------------------------ */
  /* Prompt builders                                                     */
  /* ------------------------------------------------------------------ */
  function curriculumHintForSubject(country, level, subject) {
    const strands = TM.strandsFor ? TM.strandsFor(country, level, subject) : [];
    if (!strands.length) return '';
    const lines = [];
    const multi = isMultiStrandSubject(subject);
    if (multi) {
      lines.push('  Available curriculum strands & sample indicators for ' + subject + ' (' + level + '):');
      strands.forEach(st => {
        const inds = TM.indicatorsFor ? TM.indicatorsFor(country, level, subject, st.name, '') : [];
        const sample = inds.slice(0, 2).map(r => r.label).join(' | ');
        lines.push('  - Strand "' + st.name + '" (Sub-strands: ' + st.subs.slice(0, 5).join(', ') + ')' + (sample ? ' — e.g. ' + sample : ''));
      });
    } else {
      const sampleStrands = strands.map(st => st.name + ' [' + st.subs.slice(0, 4).join(', ') + ']').join('; ');
      const inds = TM.indicatorsFor ? TM.indicatorsFor(country, level, subject, '', '') : [];
      const sampleInd = inds.slice(0, 3).map(r => r.label).join(' | ');
      lines.push('  Curriculum strands: ' + sampleStrands);
      if (sampleInd) lines.push('  Sample ' + level + ' indicators: ' + sampleInd);
    }
    return lines.join('\n');
  }

  function daysForCount(n) {
    const key = String(Math.min(5, Math.max(1, num(n, 5))));
    return DAYS_BY_COUNT[key] || DAYS_BY_COUNT['5'];
  }

  function buildSchemeMessages(f) {
    const y = new Date().getFullYear();
    const acadYear = y + '/' + (y + 1) + ' Academic Year';
    const items = (f.subjectItems && f.subjectItems.length)
      ? f.subjectItems
      : (f.subjects || []).map(name => ({
          name,
          lessons: Math.min(5, Math.max(1, num(f.subjectLessons && f.subjectLessons[name], defaultLessonsForSubject(name))))
        }));

    const scheduleLines = items.map(it => {
      const days = daysForCount(it.lessons);
      return '- ' + it.name + ': ' + it.lessons + (it.lessons === 1 ? ' lesson' : ' lessons') +
        ' (' + days.join(', ') + ')' +
        (isMultiStrandSubject(it.name) ? ' [Multi-strand daily rotation]' : '');
    }).join('\n');

    const rules = Array.isArray(f.strandRules) ? f.strandRules.filter(r => r && r.subject) : [];
    const rulesBySubject = {};
    rules.forEach(r => {
      if (!rulesBySubject[r.subject]) rulesBySubject[r.subject] = [];
      rulesBySubject[r.subject].push(r);
    });

    let rulesText = '';
    if (rules.length) {
      rulesText = rules.map(r => {
        let line = '- Subject: ' + r.subject;
        if (r.strand) line += ' | Strand: "' + r.strand + '"';
        if (r.subStrand) line += ' | Sub-strand: "' + r.subStrand + '"';
        if (r.indicator) {
          line += ' | Mandated Indicator: ' + r.indicator;
          if (r.indicatorText) line += ' (' + r.indicatorText + ')';
        }
        return line;
      }).join('\n');
    }

    const hints = items.map(it => {
      const customRules = rulesBySubject[it.name];
      if (customRules && customRules.length) {
        const rLines = customRules.map(cr =>
          '  * TEACHER MANDATED TOPIC: Strand="' + cr.strand + '", Sub-strand="' + cr.subStrand + '", Indicator=' + (cr.indicatorText || cr.indicator || 'official indicators from this sub-strand')
        ).join('\n');
        return '- ' + it.name + ' (' + it.lessons + ' lessons)\n' + rLines +
          '\n  [MANDATORY OVERRIDE: For ' + it.name + ', you MUST use the exact Strand, Sub-strand, and Indicator specified above. Do NOT use any other curriculum topic!]';
      }
      return '- ' + it.name + ' (' + it.lessons + ' lessons)\n' + curriculumHintForSubject(f.country, f.level, it.name);
    }).join('\n');

    const userPrompt = [
      'CONTEXT',
      'Country / curriculum: ' + f.country,
      'Class / level: ' + f.level,
      'Term: ' + f.term,
      'Week: ' + f.week,
      'Week Ending: ' + (f.weekEnding || '-'),
      'Teacher: ' + (f.teacher || '-'),
      'Lesson duration: ' + f.duration + ' minutes',
      'Language of instruction: ' + f.language,
      '',
      'SELECTED SUBJECTS & EXACT LESSONS PER SUBJECT THIS WEEK (' + items.length + ' subjects):',
      scheduleLines,
      rulesText ? ('TEACHER SELECTED OFFICIAL CURRICULUM STRANDS & INDICATORS (MANDATORY TOPIC OVERRIDE):\n' + rulesText) : '',
      f.notes ? ('Teacher weekly general topics / notes: ' + f.notes) : '',
      '',
      'CURRICULUM REFERENCE FOR SELECTED SUBJECTS:',
      hints,
      '',
      'TASK:',
      'Create ONE cohesive WEEKLY LEARNING SCHEME for Week ' + f.week + ' covering EVERY selected subject above (' + items.map(it => it.name).join(', ') + ').',
      '',
      'CRITICAL RULES:',
      '1. Cover ALL ' + items.length + ' selected subjects. Never omit or combine subjects.',
      '2. MANDATORY STRAND & INDICATOR OVERRIDE: If the teacher has selected specific strands, sub-strands, or indicators above for ANY subject, you MUST lock that subject to those exact strands, sub-strands, and indicators! For example, if Mathematics has Strand="Number", Sub-strand="Fractions", Indicator="B6.1.3.1.2", the Mathematics scheme entry MUST use Strand: Number, Sub Strand: Fractions, and Indicator: B6.1.3.1.2 (or the chosen fractions indicator), with daily lesson foci advancing that specific topic across all scheduled days. DO NOT substitute with counting, whole numbers, or any other topic!',
      '3. Respect EACH subject\'s EXACT lesson count and days listed above! For example, if English Language has 5 lessons, output 5 daily bullets; if Science has 4 lessons, output 4 bullets; if RME has 2 lessons, output 2 bullets; if French has 1 lesson, output 1 bullet.',
      '4. For language subjects with multiple daily strands (especially English Language, Ghanaian Language, and French):',
      '   - Use Mode: Daily strands',
      '   - Assign a DIFFERENT curriculum Strand, Sub Strand, Content Standard, Indicator, and Focus for EACH of that subject\'s scheduled lessons (for 5 lessons: Monday = Oral Language, Tuesday = Reading, Wednesday = Grammar Usage / Writing Conventions, Thursday = Writing, Friday = Extensive Reading / Literature; for fewer lessons, pick distinct core strands across that subject\'s scheduled days). If teacher rules are given for this subject, incorporate them into the scheduled days.',
      '5. For all other subjects (e.g. Mathematics, Science, Computing, OWOP, RME, History, Creative Arts, Career Technology, Social Studies, PE):',
      '   - Use Mode: Weekly topic',
      '   - Choose the mandated Strand, Sub Strand, Content Standard, and Indicator for the week (guided strictly by the teacher\'s selections), then list a progressive lesson focus for EACH of that subject\'s scheduled N lessons.',
      '6. Never invent circular or policy numbers. Output valid Markdown matching the EXACT template below with NO extra commentary or code fences:',
      '',
      '# Weekly Learning Scheme — Week ' + f.week,
      'Academic Year: ' + acadYear,
      'Term: ' + f.term,
      'Week: ' + f.week,
      'Week Ending: ' + (f.weekEnding || '-'),
      'Class: ' + f.level,
      'Teacher: ' + (f.teacher || '-'),
      '',
      'For a DAILY-STRANDS subject (English Language, Ghanaian Language, French):',
      '## SUBJECT: <Subject Name>',
      'Mode: Daily strands',
      'Lessons: <N lessons for this subject>',
      '- **<Day 1>** | Strand: <Strand for Day 1> | Sub Strand: <Sub-strand> | Content Standard: <Code & statement> | Indicator: <Code & wording> | Focus: <Specific lesson focus> | Resources: <Low-cost resources> | References: <Curriculum ref>',
      '(repeat for all N scheduled days of this subject)',
      '',
      'For a WEEKLY-TOPIC subject (Mathematics, Science, RME, Computing, etc.):',
      '## SUBJECT: <Subject Name>',
      'Mode: Weekly topic',
      'Lessons: <N lessons for this subject>',
      'Strand: <Strand>',
      'Sub Strand: <Sub-strand>',
      'Content Standard: <Code & content standard>',
      'Indicator: <Code & indicator>',
      'Resources: <Low-cost resources for the week>',
      'References: <Curriculum reference>',
      '- **<Day 1> (Lesson 1 of N):** <Specific progressive lesson focus>',
      '(repeat for all N scheduled days of this subject)'
    ].filter(Boolean).join('\n');

    return [
      { role: 'system', content: (TM.host && TM.host.systemPrompt) || 'You are TeachMate, an experienced curriculum specialist in Africa. Output only the requested structured Markdown.' },
      { role: 'user', content: userPrompt }
    ];
  }

  function buildPlanFromSchemeMessages(schemeMeta, subjItem, f) {
    const y = new Date().getFullYear();
    const acadYear = schemeMeta.academicyear || (y + '/' + (y + 1) + ' Academic Year');
    const termVal = schemeMeta.term || f.term || 'Term 1';
    const weekVal = schemeMeta.week || f.week || 1;
    const weekEndVal = schemeMeta.weekending || f.weekEnding || '-';
    const teacherVal = schemeMeta.teacher || f.teacher || '-';
    const classVal = schemeMeta.class || f.level || '';
    const minutes = num(f.duration, 60);
    const classSizeVal = num(f.classSize, 40);
    const p1 = Math.max(5, Math.round(minutes * 0.15 / 5) * 5);
    const p3 = Math.max(5, Math.round(minutes * 0.15 / 5) * 5);
    const p2 = Math.max(10, minutes - p1 - p3);

    const subjCount = Math.min(5, Math.max(1, num(
      subjItem.lessons || (f.subjectLessons && f.subjectLessons[subjItem.subject]),
      defaultLessonsForSubject(subjItem.subject)
    )));
    const fallbackDays = daysForCount(subjCount);
    const daysList = subjItem.days && subjItem.days.length
      ? subjItem.days
      : fallbackDays.map((d, i) => ({
          day: d,
          strand: subjItem.strand,
          subStrand: subjItem.subStrand,
          contentStandard: subjItem.contentStandard,
          indicator: subjItem.indicator,
          focus: 'Lesson ' + (i + 1) + ' of ' + fallbackDays.length,
          resources: subjItem.resources,
          references: subjItem.references
        }));

    const isDailyMulti = subjItem.mode === 'daily' || isMultiStrandSubject(subjItem.subject);

    const dayBlocks = daysList.map((dObj, i) => {
      const cleanDay = String(dObj.day || fallbackDays[i] || ('Day ' + (i + 1))).replace(/\s*\(.*?\)\s*/g, '').trim();
      const lessonNum = (i + 1) + ' of ' + daysList.length;
      const includeHeaderMeta = i === 0 || isDailyMulti;
      return [
        '## HEADER',
        ...(i === 0 ? [
          'Academic Year: ' + acadYear,
          'Term: ' + termVal,
          'Week: ' + weekVal,
          'Week Ending: ' + weekEndVal
        ] : []),
        'Day: ' + cleanDay,
        ...(i === 0 ? [
          'Teacher: ' + teacherVal,
          'Subject: ' + subjItem.subject,
          'Class: ' + classVal,
          'Class Size: ' + classSizeVal,
          'Duration: ' + minutes + ' minutes'
        ] : []),
        ...(includeHeaderMeta ? [
          'Strand: ' + (dObj.strand || subjItem.strand || ''),
          'Sub Strand: ' + (dObj.subStrand || subjItem.subStrand || '')
        ] : []),
        'Lesson: ' + lessonNum,
        ...(includeHeaderMeta ? [
          'Content Standard: ' + (dObj.contentStandard || subjItem.contentStandard || ''),
          'Indicator: ' + (dObj.indicator || subjItem.indicator || '')
        ] : []),
        'Performance Indicator: Learners can … (observable outcome for: ' + (dObj.focus || cleanDay) + ')',
        'Core Competencies: (list 2–4 specific NaCCA core competencies)',
        'References: ' + (dObj.references || subjItem.references || f.country + ' ' + subjItem.subject + ' Curriculum'),
        'Keywords: (3–5 comma-separated lesson keywords)',
        '',
        '## PHASE 1: STARTER (' + p1 + ' minutes)',
        '### Learners Activities',
        '(Brief warm-up or recap activity linked to today\'s focus: ' + (dObj.focus || cleanDay) + ')',
        '### Resources',
        '(Leave blank or list specific starter materials if needed.)',
        '',
        '## PHASE 2: NEW LEARNING (' + p2 + ' minutes)',
        '### Learners Activities',
        '(Step-by-step teacher modeling, worked examples, guided practice, and pair/group or worksheet tasks covering "' + (dObj.focus || cleanDay) + '", ending with:)',
        '',
        '**Assessment:**',
        '1. ...',
        '2. ...',
        '3. ...',
        '### Resources',
        dObj.resources || subjItem.resources || '(List concrete low-cost teaching and learning materials.)',
        '',
        '## PHASE 3: REFLECTION (' + p3 + ' minutes)',
        '### Learners Activities',
        '**Conclusion:** (How learners share what they learned and teacher recaps key takeaways.)',
        '',
        '**Evaluation:** (Brief notes on what the teacher observes/checks during guided practice and completed work.)',
        '### Resources',
        '(Leave blank or list reflection materials if needed.)'
      ].join('\n');
    }).join('\n\n');

    const prompt = [
      'CONTEXT',
      'Country / curriculum: ' + f.country,
      'Class / level: ' + classVal,
      'Subject: ' + subjItem.subject,
      'Language of instruction: ' + f.language,
      'Week: ' + weekVal + ' · ' + termVal,
      '',
      'WEEKLY LEARNING SCHEME ENTRY FOR ' + subjItem.subject.toUpperCase(),
      daysList.map((d, i) => '- ' + d.day + ' (' + (i + 1) + '/' + daysList.length + '): Strand=' + (d.strand || subjItem.strand) + ' | Sub Strand=' + (d.subStrand || subjItem.subStrand) + ' | Indicator=' + (d.indicator || subjItem.indicator) + ' | Focus=' + (d.focus || '')).join('\n'),
      '',
      'TASK',
      'Write a complete ' + daysList.length + '-lesson FULL WEEK GES / NaCCA WEEKLY LESSON NOTES / LESSON PLAN for ' + subjItem.subject + ' strictly following the Weekly Learning Scheme above.',
      'Rules:',
      '- Output ALL ' + daysList.length + ' lessons completely from start to finish. Do NOT skip days or abbreviate.',
      isDailyMulti ? '- Keep each day\'s distinct Strand, Sub Strand, Content Standard, and Indicator exactly as given in the Weekly Learning Scheme.' : '- Keep each lesson aligned to its daily focus from the Weekly Learning Scheme.',
      '- Output ONLY the exact Markdown sections below (no # title, no prose before or after, and do NOT use Markdown pipe tables):',
      '',
      dayBlocks
    ].join('\n');

    return [
      { role: 'system', content: (TM.host && TM.host.systemPrompt) || 'You are TeachMate, an experienced curriculum specialist in Africa. Output only the requested structured Markdown.' },
      { role: 'user', content: prompt }
    ];
  }

  /* ------------------------------------------------------------------ */
  /* Scheme generation & editing                                         */
  /* ------------------------------------------------------------------ */
  async function generateScheme() {
    if (state.busy) return;
    const f = readSetup();
    if (!f.level) { toast('Choose a class / level.', 'bad'); $('#wkLevel').focus(); return; }
    if (!f.subjects.length) { toast('Select at least one subject.', 'bad'); return; }

    state.busy = true;
    state.ctrl = new AbortController();
    state.schemeMd = '';
    state.schemeMeta = [f.level, f.term, 'Week ' + f.week, f.subjects.length + ' subjects'].filter(Boolean).join(' · ');
    state.plans = {};
    state.activePreview = '';
    state.editingScheme = false;

    $('#wkSchemePanel').hidden = false;
    $('#wkPlansPanel').hidden = true;
    $('#wkPreviewPanel').hidden = true;
    $('#wkSchemeEditWrap').hidden = true;
    $('#wkSchemeTitle').textContent = 'Weekly Learning Scheme — Week ' + f.week + ' (' + f.level + ')';
    $('#wkSchemeMeta').textContent = state.schemeMeta;
    $('#wkSchemeDoc').innerHTML = '<p class="muted">Designing Weekly Learning Scheme for ' + f.subjects.length + ' subjects…</p>';
    $('#wkSchemeDoc').classList.add('loading');
    $('#wkGenSchemeBtn').disabled = true;
    $('#wkStopSchemeBtn').hidden = false;
    $('#wkSchemePanel').scrollIntoView({ behavior: 'smooth', block: 'start' });

    let lastPaint = 0;
    try {
      for await (const chunk of TM.ai.stream(buildSchemeMessages(f), { temperature: 0.3, signal: state.ctrl.signal })) {
        state.schemeMd += chunk;
        const now = Date.now();
        if (now - lastPaint > 160) {
          lastPaint = now;
          $('#wkSchemeDoc').innerHTML = TM.renderDoc('weekly-scheme', state.schemeMd);
        }
      }
      state.schemeMd = cleanOutput(state.schemeMd);
      if (!state.schemeMd.trim()) throw new Error('The AI returned nothing. Try again.');
      paintScheme(true);
      toast('Weekly Learning Scheme ready — now generate lesson plans below', 'good');
    } catch (err) {
      const aborted = err && (err.name === 'AbortError' || /abort/i.test(err.message || ''));
      if (aborted && state.schemeMd.trim()) {
        state.schemeMd = cleanOutput(state.schemeMd);
        paintScheme(true);
        toast('Stopped — partial scheme kept', 'good');
      } else {
        $('#wkSchemeDoc').innerHTML = '<div class="error-box"><b>Could not generate weekly scheme</b>' +
          TM.esc(aborted ? 'Stopped.' : (err.message || 'Something went wrong.')) + '</div>';
      }
    } finally {
      state.busy = false;
      state.ctrl = null;
      $('#wkSchemeDoc').classList.remove('loading');
      $('#wkGenSchemeBtn').disabled = false;
      $('#wkStopSchemeBtn').hidden = true;
    }
  }

  function paintScheme(scrollToPlans) {
    if (!state.schemeMd.trim()) return;
    $('#wkSchemePanel').hidden = false;
    $('#wkSchemeDoc').innerHTML = TM.renderDoc('weekly-scheme', state.schemeMd);
    state.parsed = TM.parseWeeklyScheme(state.schemeMd);

    state.parsed.subjects.forEach(s => {
      if (state.checkedPlanSubjects[s.subject] === undefined) {
        state.checkedPlanSubjects[s.subject] = true;
      }
    });

    renderPlansList();
    saveState();
    if (scrollToPlans && state.parsed.subjects.length) {
      $('#wkPlansPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Lesson plan batch & per-subject generation                          */
  /* ------------------------------------------------------------------ */
  function renderPlansList() {
    const subjects = state.parsed.subjects || [];
    $('#wkPlansPanel').hidden = !subjects.length;
    if (!subjects.length) return;

    let doneCount = 0;
    $('#wkPlanList').innerHTML = subjects.map(s => {
      const p = state.plans[s.subject] || { status: 'ready', markdown: '' };
      if (p.status === 'done' && p.markdown) doneCount++;
      const checked = state.checkedPlanSubjects[s.subject] !== false;
      const lessonCount = s.days.length || num(s.lessons, defaultLessonsForSubject(s.subject));
      const lessonLabel = lessonCount + (lessonCount === 1 ? ' lesson' : ' lessons');
      const summary = s.mode === 'daily'
        ? lessonLabel + ' · Daily strands: ' + Array.from(new Set(s.days.map(d => d.strand).filter(Boolean))).join(', ')
        : (lessonLabel + ' · ' + ([s.strand, s.subStrand, s.indicator].filter(Boolean).join(' · ') || 'Weekly topic'));
      const pillClass = p.status === 'done' ? 'done' : p.status === 'busy' ? 'busy' : p.status === 'err' ? 'err' : '';
      const pillLabel = p.status === 'done' ? 'Ready' : p.status === 'busy' ? 'Generating…' : p.status === 'err' ? 'Failed' : 'Pending';

      return '<div class="wk-plan-row' + (state.activePreview === s.subject ? ' active' : '') + '" data-subj="' + TM.esc(s.subject) + '">' +
        '<label class="wk-plan-info">' +
          '<input type="checkbox" data-wk-chk="' + TM.esc(s.subject) + '"' + (checked ? ' checked' : '') + (state.busy ? ' disabled' : '') + '>' +
          '<div>' +
            '<b>' + TM.esc(s.subject) + '</b>' +
            '<small>' + TM.esc(p.status === 'err' && p.error ? (summary + ' · ' + p.error) : summary) + '</small>' +
          '</div>' +
        '</label>' +
        '<div class="wk-plan-actions">' +
          '<span class="wk-pill ' + pillClass + '">' + pillLabel + '</span>' +
          '<button type="button" class="btn sm" data-wk-gen="' + TM.esc(s.subject) + '"' + (state.busy ? ' disabled' : '') + '>' +
            (p.status === 'done' ? 'Regenerate' : p.status === 'err' ? 'Retry' : 'Generate') +
          '</button>' +
          (p.status === 'done' && p.markdown
            ? '<button type="button" class="btn sm" data-wk-prev="' + TM.esc(s.subject) + '">Preview</button>' +
              '<button type="button" class="btn sm" data-wk-pdf="' + TM.esc(s.subject) + '">PDF</button>' +
              '<button type="button" class="btn sm" data-wk-word="' + TM.esc(s.subject) + '">Word</button>'
            : '') +
        '</div>' +
      '</div>';
    }).join('');

    $('#wkAllPdfBtn').hidden = doneCount === 0;
    $('#wkAllWordBtn').hidden = doneCount === 0;
    $('#wkSaveAllBtn').hidden = doneCount === 0;

    if (state.activePreview && state.plans[state.activePreview] && state.plans[state.activePreview].markdown) {
      showPlanPreview(state.activePreview);
    }
  }

  function showPlanPreview(subject) {
    const p = state.plans[subject];
    if (!p || !p.markdown) return;
    state.activePreview = subject;
    const f = readSetup();
    $('#wkPreviewPanel').hidden = false;
    $('#wkPreviewTitle').textContent = 'Lesson Plan — ' + subject + ' (Week ' + (state.parsed.meta.week || f.week) + ')';
    $('#wkPreviewMeta').textContent = [state.parsed.meta.class || f.level, state.parsed.meta.term || f.term].filter(Boolean).join(' · ');
    $('#wkPreviewDoc').innerHTML = TM.renderDoc('plan', p.markdown);
    renderPlansListHighlight();
  }

  function renderPlansListHighlight() {
    Array.from($('#wkPlanList').querySelectorAll('.wk-plan-row')).forEach(row => {
      row.classList.toggle('active', row.dataset.subj === state.activePreview);
    });
  }

  function abortableWait(ms, signal) {
    return new Promise(resolve => {
      const t = setTimeout(resolve, ms);
      if (signal) signal.addEventListener('abort', () => { clearTimeout(t); resolve(); }, { once: true });
    });
  }

  async function generateSubjects(subjectNames) {
    if (state.busy || !subjectNames.length) return;
    const f = readSetup();
    const map = {};
    (state.parsed.subjects || []).forEach(s => { map[s.subject] = s; });
    const queue = subjectNames.map(name => map[name]).filter(Boolean);
    if (!queue.length) return;

    state.busy = true;
    state.ctrl = new AbortController();
    $('#wkGenAllBtn').disabled = true;
    $('#wkGenSchemeBtn').disabled = true;
    $('#wkStopAllBtn').hidden = false;
    $('#wkProgress').hidden = false;
    $('#wkPreviewPanel').hidden = false;
    $('#wkPreviewPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    let completed = 0;
    for (let idx = 0; idx < queue.length; idx++) {
      if (state.ctrl.signal.aborted) break;
      if (idx > 0) await abortableWait(1200, state.ctrl.signal);
      if (state.ctrl.signal.aborted) break;
      const item = queue[idx];
      const subj = item.subject;
      state.activePreview = subj;
      state.plans[subj] = { status: 'busy', markdown: '' };
      $('#wkProgress').textContent = 'Generating ' + (idx + 1) + ' of ' + queue.length + ': ' + subj + '…';
      $('#wkPreviewTitle').textContent = 'Lesson Plan — ' + subj + ' (Week ' + (state.parsed.meta.week || f.week) + ')';
      $('#wkPreviewMeta').textContent = [state.parsed.meta.class || f.level, state.parsed.meta.term || f.term].filter(Boolean).join(' · ');
      $('#wkPreviewDoc').innerHTML = '<p class="muted">Writing ' + TM.esc(subj) + ' lesson plan from scheme…</p>';
      $('#wkPreviewDoc').classList.add('loading');
      renderPlansList();

      let buf = '';
      let lastPaint = 0;
      try {
        const messages = buildPlanFromSchemeMessages(state.parsed.meta || {}, item, f);
        for await (const chunk of TM.ai.stream(messages, { temperature: 0.3, signal: state.ctrl.signal })) {
          buf += chunk;
          const now = Date.now();
          if (now - lastPaint > 160) {
            lastPaint = now;
            $('#wkPreviewDoc').innerHTML = TM.renderDoc('plan', buf);
          }
        }
        buf = cleanOutput(buf);
        if (!buf.trim()) throw new Error('Empty AI response');
        state.plans[subj] = { status: 'done', markdown: buf, ts: Date.now() };
        $('#wkPreviewDoc').innerHTML = TM.renderDoc('plan', buf);
        completed++;
      } catch (err) {
        const aborted = err && (err.name === 'AbortError' || /abort/i.test(err.message || ''));
        if (aborted && buf.trim()) {
          state.plans[subj] = { status: 'done', markdown: cleanOutput(buf), ts: Date.now() };
          $('#wkPreviewDoc').innerHTML = TM.renderDoc('plan', state.plans[subj].markdown);
          completed++;
          break;
        }
        state.plans[subj] = { status: 'err', markdown: '', error: err.message || 'Failed' };
        if (aborted) break;
      } finally {
        $('#wkPreviewDoc').classList.remove('loading');
        saveState();
      }
    }

    state.busy = false;
    state.ctrl = null;
    $('#wkGenAllBtn').disabled = false;
    $('#wkGenSchemeBtn').disabled = false;
    $('#wkStopAllBtn').hidden = true;
    $('#wkProgress').textContent = completed
      ? ('Completed ' + completed + ' of ' + queue.length + ' subject lesson plan(s). Download individually or combined below.')
      : 'Stopped.';
    renderPlansList();
    if (completed) toast('Generated ' + completed + ' subject lesson plan(s)', 'good');
  }

  function completedItems() {
    return (state.parsed.subjects || [])
      .map(s => ({ subject: s.subject, markdown: (state.plans[s.subject] && state.plans[s.subject].status === 'done') ? state.plans[s.subject].markdown : '' }))
      .filter(it => it.markdown);
  }

  function stopBusy() {
    if (state.ctrl) state.ctrl.abort();
  }

  /* ------------------------------------------------------------------ */
  /* Wire DOM events                                                     */
  /* ------------------------------------------------------------------ */
  function wire() {
    $('#wkCountry').addEventListener('change', () => {
      syncLevels();
      renderSubjectsGrid();
      renderIndRows(readStrandRules());
      saveState();
    });
    $('#wkLevel').addEventListener('change', () => {
      renderSubjectsGrid();
      renderIndRows(readStrandRules());
      saveState();
    });
    $('#wkSubjects').addEventListener('change', () => {
      renderIndRows(readStrandRules());
    });
    $('#wkForm').addEventListener('change', e => {
      if (e.target.dataset.wk || e.target.closest('#wkSubjects')) saveState();
    });
    $('#wkForm').addEventListener('input', e => {
      if (e.target.dataset.wk) saveState();
    });

    $('#wkSubjAll').addEventListener('click', () => {
      Array.from($('#wkSubjects').querySelectorAll('input[type="checkbox"]')).forEach(i => { i.checked = true; });
      saveState();
    });
    $('#wkSubjClear').addEventListener('click', () => {
      Array.from($('#wkSubjects').querySelectorAll('input[type="checkbox"]')).forEach(i => { i.checked = false; });
      saveState();
    });
    $('#wkSubjCore').addEventListener('click', () => {
      Array.from($('#wkSubjects').querySelectorAll('input[type="checkbox"]')).forEach(i => {
        i.checked = CORE_MATCH.some(c => c.toLowerCase() === i.value.toLowerCase());
      });
      saveState();
    });
    $('#wkAddSubjBtn').addEventListener('click', () => {
      const inp = $('#wkCustomSubj');
      const val = inp.value.trim();
      if (!val) return;
      const f = readSetup();
      const custom = (f.customSubjects || []).concat([val]);
      const checked = (f.subjects || []).concat([val]);
      inp.value = '';
      renderSubjectsGrid(checked, custom);
      saveState();
    });

    $('#wkForm').addEventListener('submit', e => {
      e.preventDefault();
      generateScheme();
    });
    $('#wkStopSchemeBtn').addEventListener('click', stopBusy);
    $('#wkStopAllBtn').addEventListener('click', stopBusy);

    $('#wkSchemeSave').addEventListener('click', () => {
      if (!TM.host || !state.schemeMd.trim()) return;
      TM.host.saveToLibrary({
        type: 'weekly-scheme',
        title: $('#wkSchemeTitle').textContent,
        meta: state.schemeMeta,
        content: state.schemeMd
      });
    });
    $('#wkSchemeCopy').addEventListener('click', async () => {
      const ok = await TM.copyText(state.schemeMd);
      toast(ok ? 'Copied scheme' : 'Copy failed', ok ? 'good' : 'bad');
    });
    $('#wkSchemePdf').addEventListener('click', () => {
      TM.downloadPdf(TM.slug($('#wkSchemeTitle').textContent) + '.pdf', $('#wkSchemeTitle').textContent, state.schemeMd, 'weekly-scheme');
    });
    $('#wkSchemeWord').addEventListener('click', () => {
      TM.downloadWord(TM.slug($('#wkSchemeTitle').textContent) + '.doc', $('#wkSchemeTitle').textContent, state.schemeMd, 'weekly-scheme');
    });
    $('#wkSchemeMd').addEventListener('click', () => {
      TM.download(TM.slug($('#wkSchemeTitle').textContent) + '.md', state.schemeMd);
    });
    $('#wkSchemePrint').addEventListener('click', () => {
      TM.printDoc($('#wkSchemeTitle').textContent, state.schemeMd, 'weekly-scheme');
    });

    $('#wkSchemeEditBtn').addEventListener('click', () => {
      state.editingScheme = !state.editingScheme;
      $('#wkSchemeEditWrap').hidden = !state.editingScheme;
      if (state.editingScheme) $('#wkSchemeEditor').value = state.schemeMd;
    });
    $('#wkSchemeCancel').addEventListener('click', () => {
      state.editingScheme = false;
      $('#wkSchemeEditWrap').hidden = true;
    });
    $('#wkSchemeApply').addEventListener('click', () => {
      state.schemeMd = $('#wkSchemeEditor').value.trim();
      state.editingScheme = false;
      $('#wkSchemeEditWrap').hidden = true;
      paintScheme(false);
      toast('Scheme updated', 'good');
    });

    $('#wkGenAllBtn').addEventListener('click', () => {
      const selected = (state.parsed.subjects || [])
        .map(s => s.subject)
        .filter(name => state.checkedPlanSubjects[name] !== false);
      if (!selected.length) return toast('Select at least one subject to generate', 'bad');
      generateSubjects(selected);
    });

    $('#wkAllPdfBtn').addEventListener('click', () => {
      const items = completedItems();
      const f = readSetup();
      const title = 'All Subjects Lesson Plans — Week ' + (state.parsed.meta.week || f.week) + ' (' + (state.parsed.meta.class || f.level) + ')';
      TM.downloadMultiPdf(TM.slug(title) + '.pdf', title, items);
    });
    $('#wkAllWordBtn').addEventListener('click', () => {
      const items = completedItems();
      const f = readSetup();
      const title = 'All Subjects Lesson Plans — Week ' + (state.parsed.meta.week || f.week) + ' (' + (state.parsed.meta.class || f.level) + ')';
      TM.downloadMultiWord(TM.slug(title) + '.doc', title, items);
    });
    $('#wkSaveAllBtn').addEventListener('click', () => {
      if (!TM.host) return;
      const items = completedItems();
      if (!items.length) return;
      const f = readSetup();
      const wk = state.parsed.meta.week || f.week;
      const cls = state.parsed.meta.class || f.level;
      const term = state.parsed.meta.term || f.term;
      let count = 0;
      if (state.schemeMd.trim()) {
        if (TM.host.saveToLibrary({ type: 'weekly-scheme', title: $('#wkSchemeTitle').textContent, meta: state.schemeMeta, content: state.schemeMd }, true)) count++;
      }
      items.forEach(it => {
        if (TM.host.saveToLibrary({
          type: 'plan',
          title: 'Lesson Plan — ' + it.subject + ' · Week ' + wk,
          meta: [cls, term, f.country].filter(Boolean).join(' · '),
          content: it.markdown
        }, true)) count++;
      });
      toast('Saved ' + count + ' document(s) to Library', 'good');
    });

    $('#wkPlanList').addEventListener('change', e => {
      const chk = e.target.closest('input[data-wk-chk]');
      if (!chk) return;
      state.checkedPlanSubjects[chk.dataset.wkChk] = chk.checked;
      saveState();
    });

    $('#wkPlanList').addEventListener('click', e => {
      const genBtn = e.target.closest('[data-wk-gen]');
      if (genBtn) { generateSubjects([genBtn.dataset.wkGen]); return; }
      const prevBtn = e.target.closest('[data-wk-prev]');
      if (prevBtn) {
        showPlanPreview(prevBtn.dataset.wkPrev);
        $('#wkPreviewPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const pdfBtn = e.target.closest('[data-wk-pdf]');
      if (pdfBtn) {
        const subj = pdfBtn.dataset.wkPdf;
        const p = state.plans[subj];
        if (!p || !p.markdown) return;
        const f = readSetup();
        const title = 'Lesson Plan — ' + subj + ' · Week ' + (state.parsed.meta.week || f.week);
        TM.downloadPdf(TM.slug(title) + '.pdf', title, p.markdown, 'plan');
        return;
      }
      const wordBtn = e.target.closest('[data-wk-word]');
      if (wordBtn) {
        const subj = wordBtn.dataset.wkWord;
        const p = state.plans[subj];
        if (!p || !p.markdown) return;
        const f = readSetup();
        const title = 'Lesson Plan — ' + subj + ' · Week ' + (state.parsed.meta.week || f.week);
        TM.downloadWord(TM.slug(title) + '.doc', title, p.markdown, 'plan');
      }
    });

    $('#wkPrevSave').addEventListener('click', () => {
      if (!TM.host || !state.activePreview) return;
      const p = state.plans[state.activePreview];
      if (!p || !p.markdown) return;
      TM.host.saveToLibrary({
        type: 'plan',
        title: $('#wkPreviewTitle').textContent,
        meta: $('#wkPreviewMeta').textContent,
        content: p.markdown
      });
    });
    $('#wkPrevCopy').addEventListener('click', async () => {
      const p = state.plans[state.activePreview];
      if (!p || !p.markdown) return;
      const ok = await TM.copyText(p.markdown);
      toast(ok ? 'Copied to clipboard' : 'Copy failed', ok ? 'good' : 'bad');
    });
    $('#wkPrevPdf').addEventListener('click', () => {
      const p = state.plans[state.activePreview];
      if (!p || !p.markdown) return;
      const title = $('#wkPreviewTitle').textContent;
      TM.downloadPdf(TM.slug(title) + '.pdf', title, p.markdown, 'plan');
    });
    $('#wkPrevWord').addEventListener('click', () => {
      const p = state.plans[state.activePreview];
      if (!p || !p.markdown) return;
      const title = $('#wkPreviewTitle').textContent;
      TM.downloadWord(TM.slug(title) + '.doc', title, p.markdown, 'plan');
    });
    $('#wkPrevPrint').addEventListener('click', () => {
      const p = state.plans[state.activePreview];
      if (!p || !p.markdown) return;
      TM.printDoc($('#wkPreviewTitle').textContent, p.markdown, 'plan');
    });

    $('#wkAddIndRowBtn').addEventListener('click', addNewStrandRule);
    const bottomBtn = $('#wkAddIndRowBtnBottom');
    if (bottomBtn) bottomBtn.addEventListener('click', addNewStrandRule);

    $('#wkIndRows').addEventListener('click', e => {
      const del = e.target.closest('.wk-ind-del');
      if (!del) return;
      const row = del.closest('.wk-ind-row');
      if (!row) return;
      const idx = Number(row.dataset.indIdx);
      const rules = readStrandRules();
      rules.splice(idx, 1);
      renderIndRows(rules);
      saveState();
    });

    $('#wkIndRows').addEventListener('change', e => {
      const row = e.target.closest('.wk-ind-row');
      if (!row) return;
      const idx = Number(row.dataset.indIdx);
      const rules = readStrandRules();
      if (!rules[idx]) return;

      if (e.target.classList.contains('wk-ind-subj')) {
        const newSubj = e.target.value;
        const strands = getStrandsForSubj(newSubj);
        const strandName = strands[0] ? strands[0].name : '';
        const subs = getSubsForStrand(newSubj, strandName);
        const subStrand = subs[0] || '';
        const inds = getIndicatorsForStrand(newSubj, strandName, subStrand);
        const indCode = inds[0] ? inds[0].code : '';
        const indText = inds[0] ? (inds[0].code + ' — ' + (inds[0].text || inds[0].label || '')) : '';
        rules[idx] = { subject: newSubj, strand: strandName, subStrand: subStrand, indicator: indCode, indicatorText: indText };
        renderIndRows(rules);
      } else if (e.target.classList.contains('wk-ind-strand')) {
        const subj = rules[idx].subject;
        const newStrand = e.target.value;
        const subs = getSubsForStrand(subj, newStrand);
        const subStrand = subs[0] || '';
        const inds = getIndicatorsForStrand(subj, newStrand, subStrand);
        const indCode = inds[0] ? inds[0].code : '';
        const indText = inds[0] ? (inds[0].code + ' — ' + (inds[0].text || inds[0].label || '')) : '';
        rules[idx].strand = newStrand;
        rules[idx].subStrand = subStrand;
        rules[idx].indicator = indCode;
        rules[idx].indicatorText = indText;
        renderIndRows(rules);
      } else if (e.target.classList.contains('wk-ind-sub')) {
        const subj = rules[idx].subject;
        const strand = rules[idx].strand;
        const newSub = e.target.value;
        const inds = getIndicatorsForStrand(subj, strand, newSub);
        const indCode = inds[0] ? inds[0].code : '';
        const indText = inds[0] ? (inds[0].code + ' — ' + (inds[0].text || inds[0].label || '')) : '';
        rules[idx].subStrand = newSub;
        rules[idx].indicator = indCode;
        rules[idx].indicatorText = indText;
        renderIndRows(rules);
      } else if (e.target.classList.contains('wk-ind-code')) {
        rules[idx].indicator = e.target.value;
        rules[idx].indicatorText = e.target.options[e.target.selectedIndex] ? e.target.options[e.target.selectedIndex].text : '';
      }
      saveState();
    });
  }

  TM.weekly = {
    onOpen() {
      if (!state.inited) {
        state.inited = true;
        initSetup();
      }
    }
  };
})();
