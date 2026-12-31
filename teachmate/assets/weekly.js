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

  /* Weekdays a teacher can pin an indicator to in the Strand / Indicator
     Selector. An empty day means the general "whole week / any day" rule. */
  const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  function normalizeDay(value) {
    const s = String(value == null ? '' : value).trim().toLowerCase();
    for (let i = 0; i < WEEKDAYS.length; i++) {
      if (s === WEEKDAYS[i].toLowerCase() || s.indexOf(WEEKDAYS[i].toLowerCase()) !== -1) return WEEKDAYS[i];
    }
    return '';
  }

  function weekdayIndex(value) {
    const d = normalizeDay(value);
    return d ? WEEKDAYS.indexOf(d) : 99;
  }

  function uniqueStrings(list) {
    const out = [];
    (list || []).forEach(v => {
      const s = String(v == null ? '' : v).trim();
      if (s && out.indexOf(s) === -1) out.push(s);
    });
    return out;
  }

  function indicatorCodeFrom(value) {
    const m = String(value == null ? '' : value).match(/\b([A-Za-z]\d+(?:\.\d+){2,})\b/);
    return m ? m[1].toUpperCase() : '';
  }

  function indicatorEntryFor(country, subject, indicator) {
    if (!TM.indicatorByCode || !indicator) return null;
    const code = indicatorCodeFrom(indicator);
    if (!code) return null;
    return TM.indicatorByCode(country, subject, code);
  }

  function contentStandardForIndicator(country, subject, indicator) {
    const cs = contentStandardFor(country, subject, indicator);
    if (cs) return cs;
    const entry = indicatorEntryFor(country, subject, indicator);
    return entry && entry.contentStandard ? entry.contentStandard : null;
  }

  function ruleIndicatorLabel(rule, country, subject) {
    const subj = subject || (rule && rule.subject) || '';
    const code = indicatorCodeFrom(rule && rule.indicator) || String((rule && rule.indicator) || '').trim();
    const entry = indicatorEntryFor(country, subj, code);
    if (entry && entry.text) return entry.code + ' — ' + entry.text;
    let t = String((rule && rule.indicatorText) || '').trim();
    if (!code) return t;
    if (!t) return code;
    if (t.indexOf(code) === 0) return t;
    return code + ' — ' + t;
  }

  function ruleContentStandardText(rule, country) {
    return contentStandardText(contentStandardForIndicator(country, rule.subject, rule.indicator));
  }

  function rulePromptLine(r, country) {
    const day = normalizeDay(r.day);
    let line = '- Subject: ' + r.subject;
    line += ' | Day: ' + (day ? day + ' ONLY' : 'Whole week / any lesson');
    if (r.strand) line += ' | Strand: "' + r.strand + '"';
    if (r.subStrand) line += ' | Sub-strand: "' + r.subStrand + '"';
    if (r.indicator) {
      line += ' | Mandated Indicator: ' + r.indicator;
      const label = ruleIndicatorLabel(r, country, r.subject);
      if (label) line += ' (' + label + ')';
      const cs = contentStandardForIndicator(country, r.subject, r.indicator);
      if (cs) line += ' | Content Standard: ' + contentStandardText(cs);
    }
    return line;
  }

  function dayRulesForSubject(rules, subjectName) {
    const target = String(subjectName || '').trim().toLowerCase();
    return (Array.isArray(rules) ? rules : []).filter(r =>
      r && r.subject && normalizeDay(r.day) && String(r.subject).trim().toLowerCase() === target
    );
  }

  /* Scheduled days for a subject: the default day map for the chosen number
     of lessons, expanded/replaced so every day pinned by a teacher rule is
     included (Monday-Friday order). */
  function scheduledDaysForSubject(subjectName, lessons, rules) {
    const pinned = uniqueStrings(dayRulesForSubject(rules, subjectName).map(r => normalizeDay(r.day)))
      .sort((a, b) => WEEKDAYS.indexOf(a) - WEEKDAYS.indexOf(b));
    const count = Math.max(1, Math.min(5, Math.max(num(lessons, 1), pinned.length)));
    if (!pinned.length) return daysForCount(count);
    const days = pinned.slice();
    daysForCount(count).forEach(d => {
      if (days.length < count && days.indexOf(d) === -1) days.push(d);
    });
    WEEKDAYS.forEach(d => {
      if (days.length < count && days.indexOf(d) === -1) days.push(d);
    });
    return WEEKDAYS.filter(d => days.indexOf(d) !== -1).slice(0, count);
  }

  function selectedSubjectNames(f) {
    if (!f) return [];
    if (Array.isArray(f.subjectItems) && f.subjectItems.length) {
      return f.subjectItems.map(it => (it && it.name) || '').filter(Boolean);
    }
    return (Array.isArray(f.subjects) ? f.subjects : []).slice();
  }

  function ruleDocOpts(f) {
    return {
      dayRules: (f && f.strandRules) || [],
      country: (f && f.country) || '',
      allowedSubjects: selectedSubjectNames(f)
    };
  }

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
    /* Only the subjects the teacher ticked. Never fall back to every subject
       of the class, otherwise rule rows and prompts pick up unchecked ones. */
    return Array.from($('#wkSubjects').querySelectorAll('input[type="checkbox"]:checked')).map(i => i.value);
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

  function contentStandardFor(country, subject, indicator) {
    return (TM.contentStandardFor && indicator) ? TM.contentStandardFor(country, subject, indicator) : null;
  }

  function contentStandardText(cs) {
    return cs ? (cs.code + ' — ' + cs.text) : '';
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
      const daySel = row.querySelector('.wk-ind-day');
      const subj = subjSel ? subjSel.value : '';
      const strand = strandSel ? strandSel.value : '';
      const subStrand = subSel ? subSel.value : '';
      const indicator = indSel ? indSel.value : '';
      const indOpt = (indSel && indSel.options[indSel.selectedIndex]) ? indSel.options[indSel.selectedIndex] : null;
      const indicatorText = indOpt ? (indOpt.getAttribute('data-full-label') || indOpt.text || '') : '';
      const day = daySel ? normalizeDay(daySel.value) : '';
      return { subject: subj, day, strand, subStrand, indicator, indicatorText };
    }).filter(r => r.subject);
  }

  function renderIndRows(rulesList) {
    const container = $('#wkIndRows');
    if (!container) return;
    const subjects = getAvailableSubjects();
    const rules = Array.isArray(rulesList) ? rulesList : ((getSaved().form || {}).strandRules || []);

    if (!rules.length) {
      container.innerHTML = '<div class="tiny muted" style="padding:6px 0">No custom strand rules added. Click "+ Add Strand / Indicator Rule" below to specify official strands and indicators for your subjects. Choose a Day to pin an indicator to that exact lesson day, or leave it on "Whole week" for a general rule.</div>';
      return;
    }

    container.innerHTML = rules.map((r, idx) => {
      /* Keep a rule on its own subject even while that subject is unchecked.
         Re-pointing it to another subject silently changed what the teacher
         had chosen. The scheme prompt ignores rules for unchecked subjects. */
      const ruleSubj = String(r.subject || '').trim();
      const subj = ruleSubj || subjects[0] || '';
      const subjList = (subj && subjects.indexOf(subj) === -1) ? [subj].concat(subjects) : subjects;
      const strands = getStrandsForSubj(subj);
      const strandNames = strands.map(s => s.name);
      const strandName = (strandNames.indexOf(r.strand) !== -1 ? r.strand : '') || (strands[0] && strands[0].name) || '';

      const subStrands = getSubsForStrand(subj, strandName);
      const subStrandName = (subStrands.indexOf(r.subStrand) !== -1 ? r.subStrand : '') || subStrands[0] || '';

      const indicators = getIndicatorsForStrand(subj, strandName, subStrandName);
      const indCodes = indicators.map(i => i.code);
      const indCode = (indCodes.indexOf(r.indicator) !== -1 ? r.indicator : '') || (indicators[0] && indicators[0].code) || '';
      const indEntry = indicators.find(i => i.code === indCode) || null;
      const cs = (indEntry && indEntry.contentStandard) || contentStandardFor($('#wkCountry') ? $('#wkCountry').value : '', subj, indCode);

      const subjOpts = subjList.map(s => '<option value="' + TM.esc(s) + '"' + (s === subj ? ' selected' : '') + '>' + TM.esc(s) + (subjects.indexOf(s) === -1 ? ' (not selected)' : '') + '</option>').join('');
      const strandOpts = strands.map(st => '<option value="' + TM.esc(st.name) + '"' + (st.name === strandName ? ' selected' : '') + '>' + TM.esc(st.name) + '</option>').join('');
      const subOpts = subStrands.map(sub => '<option value="' + TM.esc(sub) + '"' + (sub === subStrandName ? ' selected' : '') + '>' + TM.esc(sub) + '</option>').join('');
      const indOpts = indicators.map(ind => {
        const fullLabel = ind.code + ' — ' + (ind.text || ind.label || '');
        const shortLabel = fullLabel.length > 75 ? (fullLabel.slice(0, 72) + '…') : fullLabel;
        return '<option value="' + TM.esc(ind.code) + '" data-full-label="' + TM.esc(fullLabel) + '" title="' + TM.esc(fullLabel) + '"' + (ind.code === indCode ? ' selected' : '') + '>' + TM.esc(shortLabel) + '</option>';
      }).join('');

      const day = normalizeDay(r.day);
      const dayOpts = '<option value="">Whole week (any day)</option>' +
        WEEKDAYS.map(d => '<option value="' + d + '"' + (d === day ? ' selected' : '') + '>' + d + '</option>').join('');

      return '<div class="wk-ind-row" data-ind-idx="' + idx + '">' +
        '<select class="wk-ind-subj" data-ind-fld="subject" aria-label="Subject" title="Subject">' + subjOpts + '</select>' +
        '<select class="wk-ind-strand" data-ind-fld="strand" aria-label="Strand" title="Strand">' + (strandOpts || '<option value="">No strands</option>') + '</select>' +
        '<select class="wk-ind-sub" data-ind-fld="subStrand" aria-label="Sub-strand" title="Sub-strand">' + (subOpts || '<option value="">No sub-strands</option>') + '</select>' +
        '<select class="wk-ind-code" data-ind-fld="indicator" aria-label="Indicator" title="Indicator">' + (indOpts || '<option value="">No indicators</option>') + '</select>' +
        '<select class="wk-ind-day' + (day ? ' has-day' : '') + '" data-ind-fld="day" aria-label="Day this indicator is taught" title="Day this indicator is taught">' + dayOpts + '</select>' +
        '<button type="button" class="btn sm danger wk-ind-del" title="Remove rule">✕</button>' +
        '<div class="tiny muted wk-ind-cs"' + (cs ? '' : ' hidden') + '>' + (cs ? 'Content Standard: ' + TM.esc(contentStandardText(cs)) : '') + '</div>' +
      '</div>';
    }).join('');
  }

  function addNewStrandRule() {
    const subjects = getAvailableSubjects();
    const subj = subjects[0] || '';
    if (!subj) { toast('Tick at least one subject first, then add its strand / indicator rule.', 'bad'); return; }
    const strands = getStrandsForSubj(subj);
    const strandName = strands[0] ? strands[0].name : '';
    const subs = getSubsForStrand(subj, strandName);
    const subStrand = subs[0] || '';
    const inds = getIndicatorsForStrand(subj, strandName, subStrand);
    const indicator = inds[0] ? inds[0].code : '';
    const indicatorText = inds[0] ? (inds[0].code + ' — ' + (inds[0].text || inds[0].label || '')) : '';

    const newRule = { subject: subj, day: '', strand: strandName, subStrand: subStrand, indicator, indicatorText };
    const currentRules = readStrandRules();
    const updated = currentRules.concat([newRule]);
    renderIndRows(updated);
    saveState();
    refreshSchemeFromRules();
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
    const savedLessons = (getSaved().form || {}).subjectLessons || {};
    const domLessons = readLessonsMap();
    const mergedLessons = Object.assign({}, savedLessons, domLessons, lessonsMap || {});

    $('#wkSubjects').innerHTML = list.map(subj => {
      /* Nothing is ticked by default: only the subjects the teacher ticks are
         generated. (Auto-ticking every subject made it look as if ticking one
         subject should be enough, while the other subjects stayed selected.) */
      const on = prevChecked.indexOf(subj) !== -1;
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

    // Always read the current subject checkboxes from the DOM so the user
    // gets a fresh selection every time the Weekly Pack tab is opened,
    // rather than having the previous session's subjects restored.
    renderSubjectsGrid(undefined, f.customSubjects, f.subjectLessons);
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
    const sampleLabel = r => r.label + (r.contentStandard ? ' [Content Standard ' + r.contentStandard.code + ': ' + r.contentStandard.text + ']' : '');
    if (multi) {
      lines.push('  Available curriculum strands & sample indicators for ' + subject + ' (' + level + '):');
      strands.forEach(st => {
        const inds = TM.indicatorsFor ? TM.indicatorsFor(country, level, subject, st.name, '') : [];
        const sample = inds.slice(0, 2).map(sampleLabel).join(' | ');
        lines.push('  - Strand "' + st.name + '" (Sub-strands: ' + st.subs.slice(0, 5).join(', ') + ')' + (sample ? ' — e.g. ' + sample : ''));
      });
    } else {
      const sampleStrands = strands.map(st => st.name + ' [' + st.subs.slice(0, 4).join(', ') + ']').join('; ');
      const inds = TM.indicatorsFor ? TM.indicatorsFor(country, level, subject, '', '') : [];
      const sampleInd = inds.slice(0, 3).map(sampleLabel).join(' | ');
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
    const baseItems = (f.subjectItems && f.subjectItems.length)
      ? f.subjectItems
      : (f.subjects || []).map(name => ({
          name,
          lessons: Math.min(5, Math.max(1, num(f.subjectLessons && f.subjectLessons[name], defaultLessonsForSubject(name))))
        }));
    /* Only strand / indicator rules belonging to subjects selected for this
       week may steer the scheme. Leftover rules for subjects that are not
       selected must never be sent to the AI (it used to write sections for
       every subject that still had a rule, even when those subjects were
       unchecked). */
    const selectedLookup = {};
    baseItems.forEach(it => { selectedLookup[String(it.name || '').trim().toLowerCase()] = true; });
    const rules = (Array.isArray(f.strandRules) ? f.strandRules : []).filter(r =>
      r && r.subject && selectedLookup[String(r.subject).trim().toLowerCase()]
    );
    const rulesBySubject = {};
    rules.forEach(r => {
      const key = String(r.subject).trim().toLowerCase();
      if (!rulesBySubject[key]) rulesBySubject[key] = [];
      rulesBySubject[key].push(r);
    });
    const rulesFor = (name) => rulesBySubject[String(name || '').trim().toLowerCase()] || [];

    const items = baseItems.map(it => {
      const days = scheduledDaysForSubject(it.name, it.lessons, rules);
      return Object.assign({}, it, { lessons: days.length, days: days });
    });

    const scheduleLines = items.map(it => {
      const days = it.days || daysForCount(it.lessons);
      const pinned = dayRulesForSubject(rules, it.name).length > 0;
      return '- ' + it.name + ': ' + it.lessons + (it.lessons === 1 ? ' lesson' : ' lessons') +
        ' (' + days.join(', ') + ')' +
        (pinned ? ' [Includes teacher day-specific indicator rules]' : '') +
        (isMultiStrandSubject(it.name) ? ' [Multi-strand daily rotation]' : '');
    }).join('\n');

    let rulesText = '';
    if (rules.length) {
      rulesText = rules.map(r => rulePromptLine(r, f.country)).join('\n');
      const dayRules = rules.filter(r => normalizeDay(r.day));
      if (dayRules.length) {
        rulesText += '\n\nDAY-BY-DAY INDICATOR ASSIGNMENTS (teach each indicator on the exact day named; never move it to another day):\n' +
          dayRules.map(r => {
            const cs = contentStandardForIndicator(f.country, r.subject, r.indicator);
            return '- ' + r.subject + ' — ' + normalizeDay(r.day) + ': ' +
              (ruleIndicatorLabel(r, f.country, r.subject) || r.indicator || '') +
              ' | Strand: "' + (r.strand || '') + '" | Sub Strand: "' + (r.subStrand || '') + '"' +
              (cs ? ' | Content Standard: ' + contentStandardText(cs) : '');
          }).join('\n');
      }
    }

    const hints = items.map(it => {
      const customRules = rulesFor(it.name);
      if (customRules && customRules.length) {
        const rLines = customRules.map(cr => {
          const cs = contentStandardForIndicator(f.country, cr.subject || it.name, cr.indicator);
          const day = normalizeDay(cr.day);
          return '  * TEACHER MANDATED TOPIC' + (day ? ' — ON ' + day.toUpperCase() + ' ONLY' : ' — WHOLE WEEK / GENERAL') +
            ': Strand="' + cr.strand + '", Sub-strand="' + cr.subStrand + '", Indicator=' + (ruleIndicatorLabel(cr, f.country, cr.subject || it.name) || cr.indicator || 'official indicators from this sub-strand') +
            (cs ? ', Content Standard="' + contentStandardText(cs) + '"' : '') +
            (day ? ', Day="' + day + '"' : '');
        }).join('\n');
        const hasDay = customRules.some(r => normalizeDay(r.day));
        return '- ' + it.name + ' (' + it.lessons + ' lessons: ' + (it.days || []).join(', ') + ')\n' + rLines +
          '\n  [MANDATORY OVERRIDE: For ' + it.name + ', you MUST use the exact Strand, Sub-strand, Indicator' + (hasDay ? ' and Day' : '') + ' specified above. ' +
          (hasDay ? 'Any rule marked "ON <DAY> ONLY" must be taught on that exact day — never move it to another day; if several rules share a day, include all their indicators on that day separated by "; ". ' : '') +
          'Do NOT use any other curriculum topic!]';
      }
      return '- ' + it.name + ' (' + it.lessons + ' lessons: ' + (it.days || []).join(', ') + ')\n' + curriculumHintForSubject(f.country, f.level, it.name);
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
      '1. Cover ALL ' + items.length + ' selected subjects. Never omit or combine subjects. Write each subject block only about that subject: never carry over a topic, strand, indicator or example from the subject written before it.',
      '2. MANDATORY STRAND & INDICATOR OVERRIDE: If the teacher has selected specific strands, sub-strands, indicators or days above for ANY subject, you MUST lock that subject to those exact choices! A "Whole week / any lesson" rule covers the subject\'s lessons for the week. A day-specific rule ("Day: Tuesday ONLY") MUST be taught on that exact day only: that day\'s bullet must carry the exact Strand, Sub Strand, Content Standard and Indicator, and the indicator must never be moved to a different day. If several rules share the same day, that day must include all of their indicators (separated by "; "). Days with no day-specific rule continue the general whole-week rule if one exists, or use another suitable indicator from the curriculum for that subject; never copy an indicator that is pinned to a different day onto an unpinned day. Every bullet must carry its own scheduled day label — never repeat the same day label twice in one subject (for example, a Tuesday + Thursday subject must have one Tuesday bullet and one Thursday bullet even if a rule is pinned to Thursday). DO NOT substitute with counting, whole numbers, or any other topic!',
      '3. Respect EACH subject\'s EXACT lesson count and days listed above! For example, if English Language has 5 lessons, output 5 daily bullets; if Science has 4 lessons, output 4 bullets; if RME has 2 lessons, output 2 bullets; if French has 1 lesson, output 1 bullet.',
      '4. For language subjects with multiple daily strands (especially English Language, Ghanaian Language, and French):',
      '   - Use Mode: Daily strands',
      '   - Assign a DIFFERENT curriculum Strand, Sub Strand, Content Standard, Indicator, and Focus for EACH of that subject\'s scheduled lessons (for 5 lessons: Monday = Oral Language, Tuesday = Reading, Wednesday = Grammar Usage / Writing Conventions, Thursday = Writing, Friday = Extensive Reading / Literature; for fewer lessons, pick distinct core strands across that subject\'s scheduled days). If teacher rules are given for this subject, incorporate them into the scheduled days.',
      '5. For all other subjects (e.g. Mathematics, Science, Computing, OWOP, RME, History, Creative Arts, Career Technology, Social Studies, PE):',
      '   - Use Mode: Weekly topic',
      '   - Choose the mandated Strand, Sub Strand, Content Standard, and Indicator for the week (guided strictly by the teacher\'s selections), then list a progressive lesson focus for EACH of that subject\'s scheduled N lessons.',
      '   - If the teacher gave day-specific indicator rules for this subject, write each pinned day as a pipe-format bullet with the exact pinned Strand, Sub Strand, Content Standard and Indicator(s) for that day (use the format shown below), and keep the other days as normal focus bullets.',
      '   - Content Standard: use the indicator code without its last segment, followed by the official content standard statement (e.g. indicator "B6.1.2.6.2 Solve simple addition and subtraction problems involving integers" → Content Standard "B6.1.2.6 Demonstrate an understanding of integers"). When a Content Standard is supplied next to a mandated indicator above (or in the curriculum reference), copy it exactly. Never invent codes or statements.',
      '   - Every day must stay on that subject\'s own curriculum topic and examples. Never copy a lesson focus or example from another subject (for example, a Science topic about metals, plants or the human body must never appear in a Mathematics lesson).',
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
      '(repeat for all N scheduled days of this subject)',
      'For a day with a teacher day-specific indicator rule (on a weekly-topic or daily-strands subject), write that day as:',
      '- **<Day> (Lesson k of N)** | Strand: <Exact Strand> | Sub Strand: <Exact Sub-strand> | Content Standard: <Exact Code & statement> | Indicator: <Exact indicator(s) for that day, separated by "; "> | Focus: <Specific lesson focus> | Resources: <Low-cost resources> | References: <Curriculum reference>',
      'Use the exact scheduled days listed for each subject above. Never rename a day or move a pinned indicator to another day.',
      '',
      'FINAL CHECK BEFORE YOU FINISH: For EACH selected subject (including every middle subject), count its scheduled days listed at the top and write ONE bullet per day — a subject with 5 lessons needs 5 separate bullets and a subject with 2 lessons needs 2 separate bullets. Never shorten a middle subject to a single bullet, never write "and the remaining days", and never skip or merge a day. The last subject and the first subject must have the same complete day-by-day detail.'
    ].filter(Boolean).join('\n');

    return [
      { role: 'system', content: (TM.host && TM.host.systemPrompt) || 'You are TeachMate, an experienced curriculum specialist in Africa. Output only the requested structured Markdown.' },
      { role: 'user', content: userPrompt }
    ];
  }

  /* ------------------------------------------------------------------ */
  /* Scheme completeness check + per-subject repair                      */
  /* ------------------------------------------------------------------ */
  function subjectKeyOf(name) {
    if (TM.subjectKey) return TM.subjectKey(name);
    return String(name == null ? '' : name).toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  function sameSubjectName(a, b) {
    const ka = subjectKeyOf(a);
    const kb = subjectKeyOf(b);
    return !!ka && ka === kb;
  }

  /* What the scheme should contain: each selected subject, its lesson count
     and the exact scheduled days (including days pinned by teacher rules). */
  function plannedSchemeSubjects(f) {
    const baseItems = (f.subjectItems && f.subjectItems.length)
      ? f.subjectItems
      : (f.subjects || []).map(name => ({
          name,
          lessons: Math.min(5, Math.max(1, num(f.subjectLessons && f.subjectLessons[name], defaultLessonsForSubject(name))))
        }));
    const rules = (Array.isArray(f.strandRules) ? f.strandRules : []).filter(r =>
      r && r.subject && baseItems.some(it => sameSubjectName(it.name, r.subject))
    );
    return baseItems.map(it => {
      const days = scheduledDaysForSubject(it.name, it.lessons, rules);
      return { name: it.name, lessons: days.length, days: days };
    });
  }

  function splitSchemeSections(md) {
    const lines = String(md == null ? '' : md).replace(/\r\n?/g, '\n').split('\n');
    const preamble = [];
    const sections = [];
    let cur = null;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const m = line.match(/^##\s*(?:SUBJECT\s*:\s*)?(.+?)\s*$/i);
      if (m && !/^header\b/i.test(m[1]) && !/^phase\s+\d/i.test(m[1])) {
        cur = { name: m[1].replace(/\*\*/g, '').trim(), heading: line, lines: [line] };
        sections.push(cur);
        continue;
      }
      if (cur) cur.lines.push(line);
      else preamble.push(line);
    }
    sections.forEach(s => { s.raw = s.lines.join('\n').replace(/\s+$/, ''); });
    return { preamble, sections };
  }

  function joinSchemeSections(parts) {
    const pre = parts.preamble.join('\n').replace(/\s+$/, '');
    const blocks = (parts.sections || [])
      .map(s => String(s.raw != null ? s.raw : s.lines.join('\n')).replace(/\s+$/, ''))
      .filter(Boolean);
    return ((pre ? pre + '\n\n' : '') + blocks.join('\n\n')).replace(/\s+$/, '') + '\n';
  }

  function schemeSubjectState(md, item) {
    const parts = splitSchemeSections(md);
    const hits = parts.sections.filter(s => sameSubjectName(s.name, item.name));
    if (!hits.length) {
      return { parts, section: null, days: [], missingDays: item.days.slice(), complete: false };
    }
    let have = [];
    try {
      const parsed = TM.parseWeeklyScheme(hits[0].raw, null);
      const subj = parsed.subjects && parsed.subjects[0];
      have = (subj && subj.days ? subj.days : []).map(d => normalizeDay(d.day)).filter(Boolean);
    } catch (e) {}
    const haveUnique = uniqueStrings(have);
    const missing = item.days.filter(d => haveUnique.indexOf(d) === -1);
    return { parts, section: hits[0], days: haveUnique, missingDays: missing, complete: missing.length === 0 };
  }

  function extractRepairedSubjectSection(text, item) {
    const clean = String(text || '').trim();
    if (!clean) return '';
    const parts = splitSchemeSections(clean);
    let hit = parts.sections.find(s => sameSubjectName(s.name, item.name));
    if (!hit && parts.sections.length === 1) hit = parts.sections[0];
    if (!hit) {
      /* Model may have omitted the "## SUBJECT:" heading and returned only body lines. */
      if (/(^|\n)\s*[-*]\s+/.test(clean) && /(?:^|\n)\s*(?:Mode|Strand|Lessons)\s*:/i.test(clean)) {
        const body = clean.replace(/^\s*#+\s*[^\n]*\n?/, '').trim();
        if (/(^|\n)\s*[-*]\s+/.test(body)) return '## SUBJECT: ' + item.name + '\n' + body;
      }
      return '';
    }
    const lines = hit.raw.split('\n');
    lines[0] = '## SUBJECT: ' + item.name;
    return lines.join('\n').trim();
  }

  function mergeSubjectSection(md, item, newSection) {
    const parts = splitSchemeSections(md);
    const idx = parts.sections.findIndex(s => sameSubjectName(s.name, item.name));
    if (idx >= 0) parts.sections[idx].raw = newSection;
    else parts.sections.push({ raw: newSection, name: item.name });
    return joinSchemeSections(parts);
  }

  /* Compact one-subject prompt used only when the first scheme left a subject
     without some of its scheduled days. Small offline models handle one
     subject much more reliably than ten subjects in one response. */
  function buildSubjectRepairMessages(f, item, attempt, missingDays) {
    const rules = (Array.isArray(f.strandRules) ? f.strandRules : []).filter(r =>
      r && r.subject && sameSubjectName(r.subject, item.name)
    );
    const hasPinnedDay = rules.some(r => normalizeDay(r.day));
    const daily = isMultiStrandSubject(item.name) || hasPinnedDay;
    const daysText = item.days.map((d, i) => d + ' (Lesson ' + (i + 1) + ' of ' + item.lessons + ')').join(', ');

    const lines = [
      'You are writing ONE subject section of a Ghana GES / NaCCA Weekly Learning Scheme.',
      '',
      'CONTEXT',
      'Country / curriculum: ' + f.country,
      'Class / level: ' + f.level,
      'Term: ' + f.term + ' | Week: ' + f.week + ' | Week Ending: ' + (f.weekEnding || '-'),
      'Teacher: ' + (f.teacher || '-') + ' | Lesson duration: ' + f.duration + ' minutes',
      'Subject: ' + item.name,
      'Lessons this week: ' + item.lessons,
      'Scheduled days (one bullet for EACH day, in this exact order): ' + item.days.join(', '),
      ''
    ];

    if (rules.length) {
      lines.push('TEACHER MANDATED STRAND / SUB-STRAND / CONTENT STANDARD / INDICATOR RULES (copy these exactly):');
      rules.forEach(r => lines.push(rulePromptLine(r, f.country)));
      const pinned = rules.filter(r => normalizeDay(r.day));
      if (pinned.length) {
        lines.push('DAY-BY-DAY PINNED INDICATORS:');
        pinned.forEach(r => {
          const cs = contentStandardForIndicator(f.country, r.subject, r.indicator);
          lines.push('- ' + normalizeDay(r.day) + ': Strand="' + (r.strand || '') + '" | Sub Strand="' + (r.subStrand || '') +
            '" | Indicator=' + (ruleIndicatorLabel(r, f.country, r.subject) || r.indicator || '') +
            (cs ? ' | Content Standard=' + contentStandardText(cs) : ''));
        });
      }
      lines.push('');
    }

    lines.push('CURRICULUM REFERENCE FOR THIS SUBJECT:');
    lines.push(curriculumHintForSubject(f.country, f.level, item.name));
    lines.push('');
    lines.push('TASK');
    lines.push('Write ONLY the section for ' + item.name + '. Do not write any other subject, title or commentary.');
    lines.push('Use only ' + item.name + ' topics, strands, indicators and examples from the curriculum hint above. Never borrow a focus, indicator or example from another subject.');
    lines.push('The section MUST contain exactly ' + item.lessons + ' day bullet' + (item.lessons === 1 ? '' : 's') + ' — one for each of: ' + daysText + '. Never skip, merge, abbreviate or summarise a day. Never repeat the same day label twice.');
    lines.push('');

    const pinnedDays = rules.filter(r => normalizeDay(r.day)).map(r => normalizeDay(r.day));
    const otherDayHint = pinnedDays.length ? '<different indicator from the curriculum for this day — NOT an indicator pinned to another day>' : '<code & wording>';

    if (daily) {
      lines.push('## SUBJECT: ' + item.name);
      lines.push('Mode: Daily strands');
      lines.push('Lessons: ' + item.lessons);
      item.days.forEach((day, i) => {
        const pinnedHere = rules.some(r => normalizeDay(r.day) === day);
        const csPart = pinnedHere ? '<exact Content Standard for ' + day + '>' : '<code & statement>';
        const indPart = pinnedHere ? '<exact indicator(s) for ' + day + ', joined by "; ">' : otherDayHint;
        lines.push('- **' + day + ' (Lesson ' + (i + 1) + ' of ' + item.lessons + ')** | Strand: <Strand for ' + day +
          '> | Sub Strand: <Sub-strand> | Content Standard: ' + csPart + ' | Indicator: ' + indPart +
          ' | Focus: <specific lesson focus> | Resources: <low-cost resources> | References: <curriculum ref>');
      });
    } else {
      lines.push('## SUBJECT: ' + item.name);
      lines.push('Mode: Weekly topic');
      lines.push('Lessons: ' + item.lessons);
      lines.push('Strand: <Strand>');
      lines.push('Sub Strand: <Sub-strand>');
      lines.push('Content Standard: <Code & statement>');
      lines.push('Indicator: <Code & wording>');
      lines.push('Resources: <Low-cost resources for the week>');
      lines.push('References: <Curriculum reference>');
      item.days.forEach((day, i) => {
        const pinnedHere = rules.some(r => normalizeDay(r.day) === day);
        if (pinnedHere) {
          lines.push('- **' + day + ' (Lesson ' + (i + 1) + ' of ' + item.lessons + ')** | Strand: <exact Strand for ' + day +
            '> | Sub Strand: <exact Sub Strand> | Content Standard: <exact Content Standard for ' + day +
            '> | Indicator: <exact indicator(s) for ' + day + ', joined by "; "> | Focus: <specific lesson focus> | Resources: <low-cost resources> | References: <curriculum ref>');
        } else {
          lines.push('- **' + day + ' (Lesson ' + (i + 1) + ' of ' + item.lessons + '):** <specific progressive lesson focus>');
        }
      });
    }

    lines.push('');
    lines.push('RULES: Copy any teacher-mandated Strand, Sub-strand, Content Standard and Indicator exactly. Replace every <bracketed hint> with real content. Output nothing before "## SUBJECT: ' + item.name + '" and nothing after the last day bullet.');
    if (pinnedDays.length) {
      lines.push('For any day that is NOT pinned above, do NOT reuse an indicator that is pinned to another day; choose a different suitable strand/indicator from this subject\'s curriculum for that day, while keeping the pinned day(s) (' + pinnedDays.join(', ') + ') exactly as mandated.');
    }
    lines.push('Every scheduled day must appear exactly once, labelled with its own day name: ' + item.days.join(', ') + '.');
    if (attempt > 0 && missingDays && missingDays.length) {
      lines.push('IMPORTANT: The previous attempt was missing these day(s): ' + missingDays.join(', ') + '. This time every scheduled day MUST have its own bullet in the exact order: ' + item.days.join(', ') + '.');
    }
    lines.push('FINAL CHECK: there must be exactly ' + item.lessons + ' bullets, one for each of these days: ' + item.days.join(', ') + '.');

    return [
      { role: 'system', content: (TM.host && TM.host.systemPrompt) || 'You are TeachMate, an experienced curriculum specialist in Africa. Output only the requested structured Markdown.' },
      { role: 'user', content: lines.join('\n') }
    ];
  }

  /* After the scheme is generated, verify every selected subject has all its
     scheduled days. Missing subjects/days are regenerated one subject at a
     time (with one retry) and merged back into the scheme markdown. */
  async function completeSchemeSubjects(f, signal) {
    const plan = plannedSchemeSubjects(f);
    const result = { repaired: 0, stillIncomplete: [], errors: [] };
    if (!plan.length) return result;
    const docEl = $('#wkSchemeDoc');

    for (let p = 0; p < plan.length; p++) {
      const item = plan[p];
      let st = schemeSubjectState(state.schemeMd, item);
      if (st.complete) continue;

      for (let attempt = 0; attempt < 2 && st.missingDays.length; attempt++) {
        if (signal && signal.aborted) {
          const err = new Error('Aborted');
          err.name = 'AbortError';
          throw err;
        }
        if (docEl) {
          const note = '<p class="muted">Completing ' + TM.esc(item.name) + ' — writing ' + item.lessons + ' lesson day' +
            (item.lessons === 1 ? '' : 's') + ' (' + (attempt + 1) + ' of 2)…</p>';
          docEl.innerHTML = note + (state.schemeMd.trim() ? TM.renderDoc('weekly-scheme', state.schemeMd, ruleDocOpts(f)) : '');
        }
        let buf = '';
        try {
          const msgs = buildSubjectRepairMessages(f, item, attempt, st.missingDays);
          for await (const chunk of TM.ai.stream(msgs, { temperature: 0.25, signal: signal })) {
            buf += chunk;
          }
        } catch (e) {
          if (e && (e.name === 'AbortError' || /abort/i.test(e.message || ''))) throw e;
          result.errors.push(item.name + ': ' + (e.message || e));
          break;
        }
        const candidate = extractRepairedSubjectSection(cleanOutput(buf), item);
        if (!candidate) continue;
        const testMd = mergeSubjectSection(state.schemeMd, item, candidate);
        const testState = schemeSubjectState(testMd, item);
        if (testState.days.length > st.days.length || (testState.complete && !st.complete)) {
          state.schemeMd = testMd;
          st = testState;
          if (st.complete) { result.repaired++; break; }
        }
      }
      if (!st.complete) result.stillIncomplete.push(item.name);
    }
    return result;
  }

  /* Apply the teacher's day-pinned rules to the scheme's day list so the
     lesson-plan prompt gets the exact indicator(s), strand and content
     standard for each pinned day even if the scheme output drifted. */
  function enrichDaysWithDayRules(daysList, subjectName, f) {
    const rules = dayRulesForSubject(f && f.strandRules, subjectName);
    if (!rules.length) return (daysList || []).map(d => Object.assign({}, d));
    const out = (daysList || []).map(d => Object.assign({}, d));
    const byDay = {};
    rules.forEach(r => {
      const day = normalizeDay(r.day);
      if (!byDay[day]) byDay[day] = [];
      byDay[day].push(r);
    });
    Object.keys(byDay).forEach(day => {
      const rs = byDay[day];
      const items = uniqueStrings(rs.map(r => ruleIndicatorLabel(r, f.country, subjectName))).join('; ');
      const strands = uniqueStrings(rs.map(r => r.strand)).join(' / ');
      const subs = uniqueStrings(rs.map(r => r.subStrand)).join(' / ');
      const css = uniqueStrings(rs.map(r => ruleContentStandardText(r, f.country))).join('; ');
      let hit = out.find(d => normalizeDay(d.day) === day);
      if (!hit) {
        hit = { day: day, strand: '', subStrand: '', contentStandard: '', indicator: '', focus: '', resources: '', references: '' };
        out.push(hit);
      }
      if (strands) hit.strand = strands;
      if (subs) hit.subStrand = subs;
      if (items) hit.indicator = items;
      if (css) hit.contentStandard = css;
      hit.dayPinned = true;
    });
    out.sort((a, b) => weekdayIndex(a.day) - weekdayIndex(b.day));
    return out;
  }

  function planTimes(f) {
    const minutes = num(f.duration, 60);
    const p1 = Math.max(5, Math.round(minutes * 0.15 / 5) * 5);
    const p3 = Math.max(5, Math.round(minutes * 0.15 / 5) * 5);
    const p2 = Math.max(10, minutes - p1 - p3);
    return { minutes: minutes, classSizeVal: num(f.classSize, 40), p1: p1, p2: p2, p3: p3 };
  }

  /* The days this subject must have lesson plans for. The scheme's own days
     are kept exactly (a teacher may pin different days); only missing
     scheduled days are added so an incomplete scheme still gets a full week. */
  function configuredLessonsForSubject(f, name) {
    if (Array.isArray(f.subjectItems)) {
      const hit = f.subjectItems.find(it => it && sameSubjectName(it.name, name));
      if (hit && num(hit.lessons, 0) > 0) return num(hit.lessons, 0);
    }
    if (f.subjectLessons) {
      const k = Object.keys(f.subjectLessons).find(key => sameSubjectName(key, name));
      if (k && num(f.subjectLessons[k], 0) > 0) return num(f.subjectLessons[k], 0);
    }
    return 0;
  }

  function planDaysForSubject(subjItem, f) {
    const configured = configuredLessonsForSubject(f, subjItem.subject);
    const fromScheme = num(subjItem.lessons, 0);
    const subjCount = Math.min(5, Math.max(1, configured || fromScheme || defaultLessonsForSubject(subjItem.subject)));
    const givenDays = Array.isArray(subjItem.days) ? subjItem.days : [];
    const givenByDay = {};
    givenDays.forEach(d => {
      const day = normalizeDay(d && d.day);
      if (day && !givenByDay[day]) givenByDay[day] = d;
    });
    const givenWeekdays = WEEKDAYS.filter(d => !!givenByDay[d]);
    const pinned = uniqueStrings(dayRulesForSubject(f.strandRules, subjItem.subject).map(r => normalizeDay(r.day)));
    const count = Math.min(5, Math.max(subjCount, pinned.length, givenWeekdays.length));
    let days = givenWeekdays.slice();
    pinned.forEach(d => { if (days.indexOf(d) === -1) days.push(d); });
    const fallbackOrder = scheduledDaysForSubject(subjItem.subject, count, f.strandRules || []);
    fallbackOrder.forEach(d => {
      if (days.length < count && days.indexOf(d) === -1) days.push(d);
    });
    WEEKDAYS.forEach(d => {
      if (days.length < count && days.indexOf(d) === -1) days.push(d);
    });
    days = WEEKDAYS.filter(d => days.indexOf(d) !== -1).slice(0, count);

    const baseDays = days.map((d, i) => {
      const have = givenByDay[d];
      if (have) return Object.assign({}, have, { day: have.day || d });
      return {
        day: d,
        strand: subjItem.strand,
        subStrand: subjItem.subStrand,
        contentStandard: subjItem.contentStandard,
        indicator: subjItem.indicator,
        focus: 'Lesson ' + (i + 1) + ' of ' + days.length + (subjItem.strand ? ' — ' + subjItem.strand : ''),
        resources: subjItem.resources,
        references: subjItem.references
      };
    });
    return enrichDaysWithDayRules(baseDays, subjItem.subject, f);
  }

  function cleanPlanDay(dObj, i) {
    const norm = normalizeDay(dObj && dObj.day);
    if (norm) return norm;
    return String((dObj && dObj.day) || ('Day ' + (i + 1))).replace(/\s*\(.*?\)\s*/g, '').trim();
  }

  /* One day's header values, used both in prompts and when rebuilding a
     single-day block after a repair. Each entry is [label, value, fromForm]. */
  function planDayHeaderPairs(schemeMeta, subjItem, f, dObj, i, totalDays) {
    const y = new Date().getFullYear();
    const acadYear = schemeMeta.academicyear || (y + '/' + (y + 1) + ' Academic Year');
    const termVal = schemeMeta.term || f.term || 'Term 1';
    const weekVal = schemeMeta.week || f.week || 1;
    const weekEndVal = schemeMeta.weekending || f.weekEnding || '-';
    const teacherVal = schemeMeta.teacher || f.teacher || '-';
    const classVal = schemeMeta.class || f.level || '';
    const times = planTimes(f);
    const cleanDay = cleanPlanDay(dObj, i);
    const focus = dObj.focus || cleanDay;
    const indicatorVal = dObj.indicator || subjItem.indicator || '';
    const csFallback = dObj.contentStandard || subjItem.contentStandard || '';
    const csVal = TM.planContentStandard ? TM.planContentStandard(indicatorVal, csFallback, f.country, subjItem.subject) : csFallback;
    return [
      ['Academic Year', acadYear, true],
      ['Term', termVal, true],
      ['Week', weekVal, true],
      ['Week Ending', weekEndVal, true],
      ['Day', cleanDay, true],
      ['Teacher', teacherVal, true],
      ['Subject', subjItem.subject, true],
      ['Class', classVal, true],
      ['Class Size', times.classSizeVal, true],
      ['Duration', times.minutes + ' minutes', true],
      ['Strand', dObj.strand || subjItem.strand || '', true],
      ['Sub Strand', dObj.subStrand || subjItem.subStrand || '', true],
      ['Lesson', (i + 1) + ' of ' + totalDays, true],
      ['Content Standard', csVal, true],
      ['Indicator', indicatorVal, true],
      ['Performance Indicator', 'Learners can … (one clear, observable sentence for: ' + focus + ')', false],
      ['Core Competencies', '(2–4 specific NaCCA core competencies, e.g. Critical Thinking and Problem Solving, Communication and Collaboration, Personal Development and Leadership)', false],
      ['References', dObj.references || subjItem.references || (f.country + ' ' + subjItem.subject + ' Curriculum'), true],
      ['Keywords', '(3–5 comma-separated lesson keywords)', false]
    ];
  }

  function planFallbackPhases(p1, p2, p3, focus, resources) {
    const scope = focus ? ' for "' + focus + '"' : '';
    return [
      '## PHASE 1: STARTER (' + p1 + ' minutes)',
      '### Learners Activities',
      '[Short warm-up or recap of the previous lesson' + scope + '. Write what the teacher asks and what learners do, with 1–2 oral questions and expected answers.]',
      '### Resources',
      '[Board and simple aids used in the starter.]',
      '',
      '## PHASE 2: NEW LEARNING (' + p2 + ' minutes)',
      '### Learners Activities',
      '**Teacher explains and shows:** [1–2 easy worked examples' + scope + ', step by step, with the answers.]',
      '**Learners practise together:** [One similar task for pairs or groups, and the simple materials they use.]',
      '**Learners practise alone:** [3–4 short exercises or questions for learners to solve in their books.]',
      '**Assessment:** [2–3 short questions' + scope + '.]',
      '### Resources',
      resources || '[Low-cost materials for this phase, e.g. whiteboard/chalkboard, markers/chalk, counters or worksheets.]',
      '',
      '## PHASE 3: REFLECTION (' + p3 + ' minutes)',
      '### Learners Activities',
      '**Conclusion:** [Learners share one thing they learned or a problem they solved; the teacher sums up the key point in 1–2 sentences.]',
      '',
      '**Evaluation:** [What the teacher checks to see who understood the lesson and who still needs help.]',
      '### Resources',
      '[Board and any materials used in the reflection.]'
    ];
  }

  function planDayBlock(schemeMeta, subjItem, f, dObj, i, daysList, fullHeader) {
    const times = planTimes(f);
    const cleanDay = cleanPlanDay(dObj, i);
    const focus = dObj.focus || cleanDay;
    const pairs = planDayHeaderPairs(schemeMeta, subjItem, f, dObj, i, daysList.length);
    const firstDayOnly = ['Academic Year', 'Term', 'Week', 'Week Ending', 'Teacher', 'Subject', 'Class', 'Class Size', 'Duration'];
    const headerLines = pairs
      .filter(pair => fullHeader || i === 0 || firstDayOnly.indexOf(pair[0]) === -1)
      .map(pair => pair[0] + ': ' + pair[1]);
    const phaseLines = TM.planPhaseScaffold
      ? TM.planPhaseScaffold(times.p1, times.p2, times.p3, focus)
      : planFallbackPhases(times.p1, times.p2, times.p3, focus, dObj.resources || subjItem.resources || '');
    return ['## HEADER', ...headerLines, '', ...phaseLines].join('\n');
  }

  function buildPlanFromSchemeMessages(schemeMeta, subjItem, f) {
    const daysList = planDaysForSubject(subjItem, f);
    const isDailyMulti = subjItem.mode === 'daily' || isMultiStrandSubject(subjItem.subject);
    const hasPinnedDay = dayRulesForSubject(f.strandRules, subjItem.subject).length > 0;

    const dayBlocks = daysList.map((dObj, i) => planDayBlock(schemeMeta, subjItem, f, dObj, i, daysList)).join('\n\n');
    const classVal = schemeMeta.class || f.level || '';
    const termVal = schemeMeta.term || f.term || 'Term 1';
    const weekVal = schemeMeta.week || f.week || 1;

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
      'It is shown as the official bordered template: a cover block ("Lesson Plan" + term/academic year + Teacher/Subject/Class), then one sheet per day with the header grid (Week Ending, DAY, Subject, Duration, Strand, Class, Class Size, Sub Strand, Content Standard, Indicator, Lesson, Performance Indicator, Core Competencies, References, Keywords) and a three-row table: Phase / Duration | Learners Activities | Resources.',
      'Rules:',
      '- Output ALL ' + daysList.length + ' lessons completely from start to finish. Do NOT skip days or abbreviate.',
      (isDailyMulti || hasPinnedDay) ? '- Keep each day\'s distinct Strand, Sub Strand, Content Standard, and Indicator exactly as given in the Weekly Learning Scheme. Never move a day-pinned indicator to a different day; if a day lists several indicators, teach all of them on that day.' : '- Keep each lesson aligned to its daily focus from the Weekly Learning Scheme.',
      '- Every day must have its own specific worked examples, activities and assessment items — never repeat the same content on different days.',
      '- Teach only the subject and topic shown for each day in the Weekly Learning Scheme entry. Never borrow another subject\'s topic or examples.',
      '- Keep each lesson clear and simple for the class: short sentences, easy examples, and only the key ideas for that day. Keep Phase 2 short and step by step: teacher explains and shows 1–2 easy examples, learners practise together, learners practise alone, then 2–3 short assessment questions. Do not write long or complicated explanations.',
      '- Replace every [bracketed hint] with real content for this lesson. Never copy template hints, and never output square brackets, hints or placeholders.',
      '- Copy the given header values exactly where they appear (term, week, week ending, teacher, subject, class, class size, duration, strand, sub strand, content standard, indicator, references).',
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
  /* Lesson plan completeness check + single-day repair                  */
  /* ------------------------------------------------------------------ */
  function splitPlanBlocks(md) {
    const lines = String(md == null ? '' : md).replace(/\r\n?/g, '\n').split('\n');
    const pre = [];
    const blocks = [];
    let cur = null;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^##\s*HEADER\b/i.test(line)) {
        cur = { lines: [line] };
        blocks.push(cur);
      } else if (cur) {
        cur.lines.push(line);
      } else {
        pre.push(line);
      }
    }
    blocks.forEach(b => { b.raw = b.lines.join('\n').replace(/\s+$/, ''); });
    return { pre: pre.join('\n').replace(/\s+$/, ''), blocks: blocks };
  }

  function parsePlanBlock(raw) {
    if (!TM.parseGesPlanList && !TM.normalizeGesPlanList) return null;
    let plans = [];
    try {
      /* Strict structural parse: do NOT route a header-only or half-written
         block through plainToGesPlan, which would fill in default activities
         and make an unfinished sheet look complete. */
      plans = TM.parseGesPlanList ? TM.parseGesPlanList(raw) : TM.normalizeGesPlanList(raw, {});
    } catch (e) { return null; }
    if (!plans || !plans.length) return null;
    const p = plans[0];
    const day = normalizeDay(p && p.hdr && p.hdr.day);
    const phases = (p && Array.isArray(p.phases)) ? p.phases : [];
    const hasActivities = phases.length > 0 && phases.every(ph => {
      const txt = (ph.activities || []).join(' ').replace(/[\s*#_>`\-]+/g, ' ').trim();
      return txt.length > 0;
    });
    const hasDayLine = !!(p && p.hdr && String(p.hdr.day || '').trim());
    const valid = plans.length === 1 && !!day && hasDayLine && phases.length === 3 && hasActivities;
    return { plans: plans, plan: p, day: day, valid: valid };
  }

  function analyzePlanDocument(md, expectedDays) {
    const expected = (expectedDays || []).map(normalizeDay).filter(Boolean);
    const parts = splitPlanBlocks(md);
    const byDay = {};
    let badBlocks = 0;
    parts.blocks.forEach(b => {
      const info = parsePlanBlock(b.raw);
      if (!info || !info.valid || expected.indexOf(info.day) === -1) { badBlocks++; return; }
      if (byDay[info.day]) { badBlocks++; return; }
      byDay[info.day] = b;
    });
    const missing = expected.filter(d => !byDay[d]);
    return {
      pre: parts.blocks.length ? parts.pre : '',
      blocks: parts.blocks,
      byDay: byDay,
      badBlocks: badBlocks,
      missing: missing,
      complete: missing.length === 0 && badBlocks === 0
    };
  }

  function rebuildPlanDocument(pre, byDay, expectedDays) {
    const expected = (expectedDays || []).map(normalizeDay);
    const chunks = [];
    expected.forEach(d => {
      if (d && byDay[d] && byDay[d].raw) chunks.push(String(byDay[d].raw).trim());
    });
    const head = String(pre || '').trim();
    return (head ? head + '\n\n' : '') + chunks.join('\n\n') + '\n';
  }

  function planToCanonicalBlock(plan, headerPairs) {
    const out = ['## HEADER'];
    const piPair = (headerPairs || []).find(p => /^performance indicator$/i.test(p[0]));
    const focusMatch = piPair ? String(piPair[1] || '').match(/for:\s*(.+?)\)\s*$/) : null;
    const focus = focusMatch ? focusMatch[1].trim() : '';
    (headerPairs || []).forEach(pair => {
      const label = pair[0];
      const expected = pair[1];
      const fromForm = pair[2];
      const key = label.toLowerCase().replace(/[^a-z0-9]/g, '');
      const v = plan && plan.hdr ? String(plan.hdr[key] || '').trim() : '';
      const bad = !v || /^[\(\[].*[\)\]]$/.test(v) ||
        /one clear, observable|specific NaCCA|bracketed hint|exact official content standard/i.test(v);
      let useVal = v;
      if (fromForm) {
        useVal = expected;
      } else if (bad) {
        if (key === 'performanceindicator') {
          useVal = focus ? ('Learners can explain and practise ' + focus + '.') : 'Learners can solve simple tasks on the lesson focus.';
        } else if (key === 'corecompetencies') {
          useVal = 'Critical Thinking and Problem Solving, Communication and Collaboration';
        } else if (key === 'keywords') {
          const words = focus.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(w => w.length > 3 && ['with', 'from', 'that', 'this', 'their', 'about', 'into', 'using'].indexOf(w) === -1);
          useVal = (words.slice(0, 4).join(', ') || 'practice, lesson, assessment');
        } else {
          useVal = expected;
        }
      }
      out.push(label + ': ' + useVal);
    });
    const phases = (plan && plan.phases ? plan.phases : []).slice(0, 3);
    phases.forEach(ph => {
      let title = String(ph.title || '').trim() || 'PHASE';
      if (ph.duration && title.indexOf('(') === -1) title += ' (' + ph.duration + ')';
      const acts = (ph.activities || []).join('\n').trim();
      const res = (ph.resources || []).join('\n').trim() || 'Whiteboard/chalkboard, markers/chalk';
      out.push('', '## ' + title, '### Learners Activities', acts, '### Resources', res);
    });
    return out.join('\n').trim();
  }

  function extractRepairedPlanBlock(text, targetDay, headerPairs) {
    const clean = String(text || '').trim();
    if (!clean) return '';
    const parts = splitPlanBlocks(clean);
    for (let i = 0; i < parts.blocks.length; i++) {
      const raw = parts.blocks[i].raw;
      const info = parsePlanBlock(raw);
      if (info && info.valid && info.day === targetDay) {
        /* Lock the header grid to the teacher's chosen values and fill any
           placeholder the model left, while keeping the model's activities. */
        const block = planToCanonicalBlock(info.plan, headerPairs);
        const check = parsePlanBlock(block);
        return (check && check.valid && check.day === targetDay) ? block : raw;
      }
    }
    /* Model may forget the ## HEADER line but still write the three phases
       as Markdown headings. Accept that only when there is no ## HEADER block
       at all (a block with the wrong day or wrong phase count is retried),
       and rebuild the header with the exact values for this day. */
    if (!parts.blocks.length && TM.parseGesPlanList) {
      let plans = [];
      try { plans = TM.parseGesPlanList(clean); } catch (e) {}
      const p = (plans || []).find(pl => {
        const phs = (pl && pl.phases) || [];
        return phs.length === 3 && phs.every(ph => (ph.activities || []).join(' ').replace(/[\s*#_>`\-]+/g, ' ').trim().length > 0);
      });
      if (p) {
        const block = planToCanonicalBlock({ hdr: p.hdr || {}, phases: p.phases }, headerPairs);
        const info = parsePlanBlock(block);
        if (info && info.valid && info.day === targetDay) return block;
      }
    }
    return '';
  }

  function buildSingleDayPlanMessages(schemeMeta, subjItem, f, dObj, idx, daysList) {
    const cleanDay = cleanPlanDay(dObj, idx);
    const focus = dObj.focus || cleanDay;
    const classVal = schemeMeta.class || f.level || '';
    const block = planDayBlock(schemeMeta, subjItem, f, dObj, idx, daysList, true);
    const prompt = [
      'CONTEXT',
      'Country / curriculum: ' + f.country,
      'Class / level: ' + classVal,
      'Subject: ' + subjItem.subject,
      'Language of instruction: ' + f.language,
      'Week: ' + (schemeMeta.week || f.week || 1) + ' | Term: ' + (schemeMeta.term || f.term || 'Term 1'),
      '',
      'LESSON TO WRITE',
      'Day: ' + cleanDay + ' (Lesson ' + (idx + 1) + ' of ' + daysList.length + ')',
      'Focus: ' + focus,
      'Strand: ' + (dObj.strand || subjItem.strand || ''),
      'Sub Strand: ' + (dObj.subStrand || subjItem.subStrand || ''),
      'Indicator: ' + (dObj.indicator || subjItem.indicator || ''),
      '',
      'TASK',
      'Write ONE complete GES / NaCCA Weekly Lesson Notes / Lesson Plan sheet for ' + subjItem.subject + ' — ' + cleanDay + '.',
      'Rules:',
      '- Output ONLY this one sheet below: start with ## HEADER and include all three phases. Do not write any other day, title or commentary.',
      '- Replace every [bracketed hint] with real, specific content for this lesson. Never copy template hints, and never output square brackets or placeholders.',
      '- Copy the header values exactly as shown.',
      '- Teach only the focus and subject above. Keep it clear and simple for the class: short sentences, easy examples.',
      '- Keep Phase 2 short and step by step: teacher explains and shows 1–2 easy examples, learners practise together, learners practise alone, then 2–3 short assessment questions. Do not write long or complicated explanations.',
      '',
      block
    ].join('\n');
    return [
      { role: 'system', content: (TM.host && TM.host.systemPrompt) || 'You are TeachMate, an experienced curriculum specialist in Africa. Output only the requested structured Markdown.' },
      { role: 'user', content: prompt }
    ];
  }

  /* After a subject's lesson plan is generated, check that every scheduled
     day has its own complete sheet. Missing or malformed days (some models
     write only Monday, or add a stray "Reflection" sheet) are rewritten one
     day at a time and merged back in weekday order. */
  async function completePlanDays(subj, item, f, schemeMeta, md, meta, signal) {
    const daysList = planDaysForSubject(item, f);
    const expected = daysList.map(d => normalizeDay(d.day)).filter(Boolean);
    const result = { markdown: md, repaired: 0, missing: [] };
    if (!expected.length) return result;

    const before = analyzePlanDocument(md, expected);
    if (before.complete) return result;

    const byDay = {};
    Object.keys(before.byDay).forEach(k => { byDay[k] = before.byDay[k]; });
    const docEl = $('#wkPreviewDoc');
    let repaired = 0;

    for (let idx = 0; idx < daysList.length; idx++) {
      const dObj = daysList[idx];
      const day = normalizeDay(dObj.day);
      if (!day || byDay[day]) continue;

      for (let attempt = 0; attempt < 2 && !byDay[day]; attempt++) {
        if (signal && signal.aborted) {
          const err = new Error('Aborted');
          err.name = 'AbortError';
          throw err;
        }
        if (docEl) {
          const partial = rebuildPlanDocument('', byDay, expected);
          const note = '<p class="muted">Completing ' + TM.esc(subj) + ' — writing ' + TM.esc(day) + ' lesson (' + (attempt + 1) + ' of 2)…</p>';
          docEl.innerHTML = note + (partial.trim() ? TM.renderDoc('plan', partial, meta) : '');
        }
        let buf = '';
        try {
          const msgs = buildSingleDayPlanMessages(schemeMeta, item, f, dObj, idx, daysList);
          for await (const chunk of TM.ai.stream(msgs, { temperature: 0.3, signal: signal })) {
            buf += chunk;
          }
        } catch (e) {
          if (e && (e.name === 'AbortError' || /abort/i.test(e.message || ''))) throw e;
          continue;
        }
        const headerPairs = planDayHeaderPairs(schemeMeta, item, f, dObj, idx, daysList.length);
        const blockRaw = extractRepairedPlanBlock(cleanOutput(buf), day, headerPairs);
        if (!blockRaw) continue;
        const info = parsePlanBlock(blockRaw);
        if (info && info.valid && info.day === day) {
          byDay[day] = { raw: blockRaw };
          repaired++;
        }
      }
    }

    const rebuilt = rebuildPlanDocument(before.pre, byDay, expected);
    const after = analyzePlanDocument(rebuilt, expected);
    if (docEl && after.complete) docEl.innerHTML = TM.renderDoc('plan', rebuilt, meta);
    result.markdown = rebuilt;
    result.repaired = repaired;
    result.missing = after.missing;
    return result;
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
          $('#wkSchemeDoc').innerHTML = TM.renderDoc('weekly-scheme', state.schemeMd, ruleDocOpts(f));
        }
      }
      state.schemeMd = cleanOutput(state.schemeMd);
      if (!state.schemeMd.trim()) throw new Error('The AI returned nothing. Try again.');
      /* Keep only the selected subjects even if the model wrote extra ones
         (small offline models sometimes list every subject / class). */
      if (TM.filterWeeklySchemeMarkdown) {
        state.schemeMd = TM.filterWeeklySchemeMarkdown(state.schemeMd, f.subjects);
      }
      /* Small offline models sometimes write the first few subjects fully and
         abbreviate the middle subjects to one day. Check every selected subject
         has all its scheduled days and complete any that are missing. */
      const check = await completeSchemeSubjects(f, state.ctrl && state.ctrl.signal);
      paintScheme(true);
      if (check.stillIncomplete.length) {
        toast('Scheme ready, but these subjects are still missing some days: ' + check.stillIncomplete.join(', ') + '. Try Generate again or edit the scheme.', 'bad');
      } else if (check.repaired) {
        toast('Weekly Learning Scheme ready — completed ' + check.repaired + ' subject' + (check.repaired === 1 ? '' : 's') + ' with all days', 'good');
      } else {
        toast('Weekly Learning Scheme ready — now generate lesson plans below', 'good');
      }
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
      /* paintScheme() ran while the scheme was still marked busy, so its plan
         row buttons were rendered disabled. Re-render now that we are idle so
         the teacher can actually generate plans from the new scheme. */
      if ((state.parsed.subjects || []).length) renderPlansList();
    }
  }

  function paintScheme(scrollToPlans) {
    if (!state.schemeMd.trim()) return;
    const f = readSetup();
    const opts = ruleDocOpts(f);
    $('#wkSchemePanel').hidden = false;
    $('#wkSchemeDoc').innerHTML = TM.renderDoc('weekly-scheme', state.schemeMd, opts);
    state.parsed = TM.parseWeeklyScheme(state.schemeMd, opts);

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

  /* Changing a day / indicator rule immediately updates an existing scheme
     preview and its plan list without regenerating the scheme. */
  function refreshSchemeFromRules() {
    if (!state.schemeMd.trim() || state.busy) return;
    paintScheme(false);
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
      const summaryBase = s.mode === 'daily'
        ? lessonLabel + ' · Daily strands: ' + Array.from(new Set(s.days.map(d => d.strand).filter(Boolean))).join(', ')
        : (lessonLabel + ' · ' + ([s.strand, s.subStrand, s.indicator].filter(Boolean).join(' · ') || 'Weekly topic'));
      const summary = summaryBase + (p.missingDays && p.missingDays.length ? ' · Missing: ' + p.missingDays.join(', ') : '');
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

  /* Form + scheme values handed to the GES renderer so weekly plans keep the
     official Lesson Plan / Weekly Lesson Notes layout even if an offline
     model writes loose Markdown instead of the exact ## HEADER / ## PHASE
     sections. */
  function planDocMeta(subjectName, f) {
    const meta = (state.parsed && state.parsed.meta) || {};
    const subjItem = ((state.parsed && state.parsed.subjects) || []).find(function (s) { return s.subject === subjectName; }) || {};
    const onlyDay = (subjItem.days && subjItem.days.length === 1) ? subjItem.days[0] : null;
    const indicator = (onlyDay && onlyDay.indicator) || subjItem.indicator || '';
    const known = indicator ? contentStandardForIndicator(f.country, subjectName, indicator) : null;
    return {
      academicYear: meta.academicyear || '',
      term: meta.term || f.term || '',
      week: meta.week || f.week || '',
      weekEnding: meta.weekending || f.weekEnding || '',
      teacher: meta.teacher || f.teacher || '',
      subject: subjectName || '',
      level: meta.class || f.level || '',
      classSize: meta.classsize || f.classSize || '',
      minutes: num(f.duration, 60),
      strand: (onlyDay && onlyDay.strand) || subjItem.strand || '',
      substrand: (onlyDay && onlyDay.subStrand) || subjItem.subStrand || '',
      indicator: indicator,
      contentStandard: known ? known.code + ' — ' + known.text : ((onlyDay && onlyDay.contentStandard) || '')
    };
  }

  function showPlanPreview(subject) {
    const p = state.plans[subject];
    if (!p || !p.markdown) return;
    state.activePreview = subject;
    const f = readSetup();
    $('#wkPreviewPanel').hidden = false;
    $('#wkPreviewTitle').textContent = 'Lesson Plan — ' + subject + ' (Week ' + (state.parsed.meta.week || f.week) + ')';
    $('#wkPreviewMeta').textContent = [state.parsed.meta.class || f.level, state.parsed.meta.term || f.term].filter(Boolean).join(' · ');
    $('#wkPreviewDoc').innerHTML = TM.renderDoc('plan', p.markdown, planDocMeta(subject, f));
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
    if (state.schemeMd.trim()) {
      state.parsed = TM.parseWeeklyScheme(state.schemeMd, ruleDocOpts(f));
    }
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
    const unfinished = [];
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
      const pmeta = planDocMeta(subj, f);
      try {
        const messages = buildPlanFromSchemeMessages(state.parsed.meta || {}, item, f);
        for await (const chunk of TM.ai.stream(messages, { temperature: 0.3, signal: state.ctrl.signal })) {
          buf += chunk;
          const now = Date.now();
          if (now - lastPaint > 160) {
            lastPaint = now;
            $('#wkPreviewDoc').innerHTML = TM.renderDoc('plan', buf, pmeta);
          }
        }
        buf = cleanOutput(buf);
        if (!buf.trim()) throw new Error('Empty AI response');
        const planCheck = await completePlanDays(subj, item, f, state.parsed.meta || {}, buf, pmeta, state.ctrl.signal);
        buf = planCheck.markdown;
        if (planCheck.missing && planCheck.missing.length) unfinished.push(subj + ': ' + planCheck.missing.join(', '));
        state.plans[subj] = { status: 'done', markdown: buf, ts: Date.now(), missingDays: planCheck.missing || [] };
        $('#wkPreviewDoc').innerHTML = TM.renderDoc('plan', buf, pmeta);
        completed++;
      } catch (err) {
        const aborted = err && (err.name === 'AbortError' || /abort/i.test(err.message || ''));
        if (aborted && buf.trim()) {
          state.plans[subj] = { status: 'done', markdown: cleanOutput(buf), ts: Date.now() };
          $('#wkPreviewDoc').innerHTML = TM.renderDoc('plan', state.plans[subj].markdown, pmeta);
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
      ? ('Completed ' + completed + ' of ' + queue.length + ' subject lesson plan(s). Download individually or combined below.' +
         (unfinished.length ? ' Still missing days — ' + unfinished.join('; ') + '.' : ''))
      : 'Stopped.';
    renderPlansList();
    if (completed && unfinished.length) {
      toast('Lesson plans ready, but some days could not be written: ' + unfinished.join('; ') + '. Try Generate again.', 'bad');
    } else if (completed) {
      toast('Generated ' + completed + ' subject lesson plan(s), all days complete', 'good');
    }
  }

  function completedItems() {
    const f = readSetup();
    return (state.parsed.subjects || [])
      .map(s => ({
        subject: s.subject,
        meta: planDocMeta(s.subject, f),
        markdown: (state.plans[s.subject] && state.plans[s.subject].status === 'done') ? state.plans[s.subject].markdown : ''
      }))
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
        ges: ruleDocOpts(readSetup()),
        content: state.schemeMd
      });
    });
    $('#wkSchemeCopy').addEventListener('click', async () => {
      const ok = await TM.copyText(state.schemeMd);
      toast(ok ? 'Copied scheme' : 'Copy failed', ok ? 'good' : 'bad');
    });
    $('#wkSchemePdf').addEventListener('click', () => {
      const opts = ruleDocOpts(readSetup());
      TM.downloadPdf(TM.slug($('#wkSchemeTitle').textContent) + '.pdf', $('#wkSchemeTitle').textContent, state.schemeMd, 'weekly-scheme', opts);
    });
    $('#wkSchemeWord').addEventListener('click', () => {
      const opts = ruleDocOpts(readSetup());
      TM.downloadWord(TM.slug($('#wkSchemeTitle').textContent) + '.doc', $('#wkSchemeTitle').textContent, state.schemeMd, 'weekly-scheme', opts);
    });
    $('#wkSchemeMd').addEventListener('click', () => {
      TM.download(TM.slug($('#wkSchemeTitle').textContent) + '.md', state.schemeMd);
    });
    $('#wkSchemePrint').addEventListener('click', () => {
      const opts = ruleDocOpts(readSetup());
      TM.printDoc($('#wkSchemeTitle').textContent, state.schemeMd, 'weekly-scheme', opts);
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
        if (TM.host.saveToLibrary({ type: 'weekly-scheme', title: $('#wkSchemeTitle').textContent, meta: state.schemeMeta, ges: ruleDocOpts(f), content: state.schemeMd }, true)) count++;
      }
      items.forEach(it => {
        if (TM.host.saveToLibrary({
          type: 'plan',
          title: 'Lesson Plan — ' + it.subject + ' · Week ' + wk,
          meta: [cls, term, f.country].filter(Boolean).join(' · '),
          ges: it.meta || null,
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
        TM.downloadPdf(TM.slug(title) + '.pdf', title, p.markdown, 'plan', planDocMeta(subj, f));
        return;
      }
      const wordBtn = e.target.closest('[data-wk-word]');
      if (wordBtn) {
        const subj = wordBtn.dataset.wkWord;
        const p = state.plans[subj];
        if (!p || !p.markdown) return;
        const f = readSetup();
        const title = 'Lesson Plan — ' + subj + ' · Week ' + (state.parsed.meta.week || f.week);
        TM.downloadWord(TM.slug(title) + '.doc', title, p.markdown, 'plan', planDocMeta(subj, f));
      }
    });

    $('#wkPrevSave').addEventListener('click', () => {
      if (!TM.host || !state.activePreview) return;
      const p = state.plans[state.activePreview];
      if (!p || !p.markdown) return;
      const f = readSetup();
      TM.host.saveToLibrary({
        type: 'plan',
        title: $('#wkPreviewTitle').textContent,
        meta: $('#wkPreviewMeta').textContent,
        ges: planDocMeta(state.activePreview, f),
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
      const f = readSetup();
      TM.downloadPdf(TM.slug(title) + '.pdf', title, p.markdown, 'plan', planDocMeta(state.activePreview, f));
    });
    $('#wkPrevWord').addEventListener('click', () => {
      const p = state.plans[state.activePreview];
      if (!p || !p.markdown) return;
      const title = $('#wkPreviewTitle').textContent;
      const f = readSetup();
      TM.downloadWord(TM.slug(title) + '.doc', title, p.markdown, 'plan', planDocMeta(state.activePreview, f));
    });
    $('#wkPrevPrint').addEventListener('click', () => {
      const p = state.plans[state.activePreview];
      if (!p || !p.markdown) return;
      const f = readSetup();
      TM.printDoc($('#wkPreviewTitle').textContent, p.markdown, 'plan', planDocMeta(state.activePreview, f));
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
      refreshSchemeFromRules();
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
        rules[idx] = { subject: newSubj, day: normalizeDay(rules[idx].day), strand: strandName, subStrand: subStrand, indicator: indCode, indicatorText: indText };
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
        const opt = e.target.options[e.target.selectedIndex];
        rules[idx].indicator = e.target.value;
        rules[idx].indicatorText = opt ? (opt.getAttribute('data-full-label') || opt.text || '') : '';
        const cs = contentStandardForIndicator($('#wkCountry') ? $('#wkCountry').value : '', rules[idx].subject, rules[idx].indicator);
        const csEl = row.querySelector('.wk-ind-cs');
        if (csEl) {
          csEl.textContent = cs ? 'Content Standard: ' + contentStandardText(cs) : '';
          csEl.hidden = !cs;
        }
      } else if (e.target.classList.contains('wk-ind-day')) {
        rules[idx].day = normalizeDay(e.target.value);
        e.target.classList.toggle('has-day', !!rules[idx].day);
      }
      saveState();
      refreshSchemeFromRules();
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
