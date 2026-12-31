/* TeachMate — tiny offline Markdown renderer + print helper
   Handles headings, tables, lists, code, quotes, bold/italic/links.
   All text is escaped before rendering. */
(function () {
  'use strict';

  const TM = window.TM = window.TM || {};
  const esc = TM.esc;

  function inline(text) {
    let s = esc(text);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    s = s.replace(/(^|[\s(])_([^_\n]+)_/g, '$1<em>$2</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    return s;
  }

  const indentOf = line => (line.match(/^[ \t]*/) || [''])[0].replace(/\t/g, '  ').length;
  const isItem = line => /^[ \t]*([-*+]|\d+[.)])\s+/.test(line);

  function tableBlock(rows) {
    const split = row => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
    const head = split(rows[0]);
    const aligns = split(rows[1]).map(c => {
      if (/^:-+:$/.test(c)) return 'center';
      if (/^-+:$/.test(c)) return 'right';
      if (/^:-+/.test(c)) return 'left';
      return '';
    });
    const body = rows.slice(2).map(split);
    let html = '<div class="tbl"><table><thead><tr>';
    html += head.map((c, j) => '<th' + (aligns[j] ? ' style="text-align:' + aligns[j] + '"' : '') + '>' + inline(c) + '</th>').join('');
    html += '</tr></thead><tbody>';
    html += body.map(r => '<tr>' + head.map((_, j) =>
      '<td' + (aligns[j] ? ' style="text-align:' + aligns[j] + '"' : '') + '>' + inline(r[j] || '') + '</td>'
    ).join('') + '</tr>').join('');
    html += '</tbody></table></div>';
    return html;
  }

  function listBlock(lines, start) {
    const baseIndent = indentOf(lines[start]);
    const ordered = /^[ \t]*\d+[.)]\s+/.test(lines[start]);
    const items = [];
    let i = start;

    while (i < lines.length) {
      const line = lines[i];

      if (/^\s*$/.test(line)) {
        let j = i;
        while (j < lines.length && /^\s*$/.test(lines[j])) j++;
        if (j < lines.length && isItem(lines[j]) && indentOf(lines[j]) >= baseIndent) { i = j; continue; }
        break;
      }
      if (!isItem(line)) break;

      const ind = indentOf(line);
      if (ind < baseIndent) break;

      if (ind > baseIndent) {
        if (!items.length) break;
        const sub = listBlock(lines, i);
        items[items.length - 1].children.push(sub.html);
        i = sub.next;
        continue;
      }

      items.push({ text: line.replace(/^\s*([-*+]|\d+[.)])\s+/, '').trim(), children: [] });
      i++;

      while (i < lines.length && !/^\s*$/.test(lines[i]) && !isItem(lines[i]) && indentOf(lines[i]) > baseIndent) {
        items[items.length - 1].text += ' ' + lines[i].trim();
        i++;
      }
    }

    const tag = ordered ? 'ol' : 'ul';
    const html = '<' + tag + '>' + items.map(it =>
      '<li>' + inline(it.text) + (it.children.length ? it.children.join('') : '') + '</li>'
    ).join('') + '</' + tag + '>';

    return { html, next: i };
  }

  function render(src) {
    const lines = String(src == null ? '' : src).replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (/^\s*$/.test(line)) { i++; continue; }

      if (/^```/.test(line)) {
        const buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        out.push('<pre><code>' + esc(buf.join('\n')) + '</code></pre>');
        continue;
      }

      let m = line.match(/^(#{1,6})\s+(.*)$/);
      if (m) {
        const lvl = m[1].length;
        out.push('<h' + lvl + '>' + inline(m[2]) + '</h' + lvl + '>');
        i++;
        continue;
      }

      if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(line)) {
        out.push('<hr>');
        i++;
        continue;
      }

      if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?[\s:|-]*-[\s:|-]*\|?\s*$/.test(lines[i + 1])) {
        const rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
        if (rows.length >= 2) { out.push(tableBlock(rows)); continue; }
      }

      if (/^\s*>\s?/.test(line)) {
        const buf = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          buf.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        out.push('<blockquote>' + render(buf.join('\n')) + '</blockquote>');
        continue;
      }

      if (isItem(line)) {
        const res = listBlock(lines, i);
        out.push(res.html);
        i = res.next;
        continue;
      }

      const buf = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) &&
             !/^(#{1,6}\s|```|\s*\||\s*>|\s*([-*+]|\d+[.)])\s+)/.test(lines[i]) &&
             !/^\s*([-*_])\s*(\1\s*){2,}$/.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      if (buf.length) out.push('<p>' + inline(buf.join(' ')) + '</p>');
      else i++;
    }

    return out.join('\n');
  }

  function inlineHtml(text) {
    return inline(text);
  }

  function normKey(k) {
    return String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function formatTermBanner(term) {
    const t = String(term || '').trim();
    if (/2|second/i.test(t)) return '2 TERM';
    if (/3|third/i.test(t)) return '3 TERM';
    return '1 TERM';
  }

  function formatTermLong(term) {
    const t = String(term || '').trim();
    if (/2|second/i.test(t)) return 'Second Term';
    if (/3|third/i.test(t)) return 'Third Term';
    return 'First Term';
  }

  function formatWeekBanner(week) {
    const w = String(week || '').trim();
    if (!w) return 'WEEK 1';
    if (/^week\b/i.test(w)) return w.toUpperCase();
    return 'WEEK ' + w.toUpperCase();
  }

  function formatAcademicYear(value) {
    const s = String(value || '').trim();
    if (!s) {
      const y = new Date().getFullYear();
      return y + '/' + (y + 1) + ' Academic Year';
    }
    if (/academic\s*year/i.test(s)) return s;
    return s + ' Academic Year';
  }

  function parseGesPlanList(src) {
    const lines = String(src == null ? '' : src).replace(/\r\n?/g, '\n').split('\n');
    const plans = [];
    let cur = null;
    let section = '';
    let curPhase = null;
    let subPart = 'activities';

    const startPlan = () => {
      const p = { hdr: {}, phases: [] };
      plans.push(p);
      cur = p;
      section = 'header';
      curPhase = null;
      subPart = 'activities';
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const h2 = line.match(/^##\s+(.+?)\s*$/);
      if (h2) {
        const heading = h2[1].trim();
        if (/^header\b/i.test(heading)) {
          startPlan();
          continue;
        }
        const ph = heading.match(/^(PHASE\s*\d+\s*:?\s*[^(\n]*?)(?:\s*\(([^)]+)\))?\s*$/i);
        if (ph) {
          if (!cur) startPlan();
          section = 'phase';
          curPhase = {
            title: ph[1].trim().replace(/:\s*$/, '').toUpperCase(),
            duration: (ph[2] || '').trim(),
            activities: [],
            resources: []
          };
          cur.phases.push(curPhase);
          subPart = 'activities';
          continue;
        }
        section = 'other';
        curPhase = null;
        continue;
      }

      if (section === 'header' && cur) {
        const kv = line.match(/^\s*(?:[-*]\s*)?(?:\*\*)?([A-Za-z][A-Za-z0-9 /_-]{1,32})(?:\*\*)?\s*:\s*(?:\*\*)?(.*)$/);
        if (kv) {
          const k = normKey(kv[1]);
          let v = kv[2].replace(/^\*\*\s*|\s*\*\*$/g, '').trim();
          if (v === '-' || /^\[.*\]$/.test(v)) v = '';
          if (k) cur.hdr[k] = v;
        }
        continue;
      }

      if (section === 'phase' && curPhase) {
        if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(line) || /^#\s+/.test(line)) {
          continue;
        }
        const h3 = line.match(/^###\s+(.+?)\s*$/);
        if (h3) {
          subPart = /resource/i.test(h3[1]) ? 'resources' : 'activities';
          continue;
        }
        if (/^\s*(?:\*\*)?resources(?:\*\*)?\s*:\s*$/i.test(line)) {
          subPart = 'resources';
          continue;
        }
        if (/^\s*(?:\*\*)?learners?\s*activities(?:\*\*)?\s*:\s*$/i.test(line)) {
          subPart = 'activities';
          continue;
        }
        curPhase[subPart].push(line);
      }
    }

    const base = plans[0] && plans[0].hdr;
    if (base) {
      const shared = [
        'academicyear', 'term', 'week', 'weekending', 'teacher', 'subject',
        'class', 'classsize', 'duration', 'strand', 'substrand', 'contentstandard', 'indicator'
      ];
      for (let i = 1; i < plans.length; i++) {
        shared.forEach(k => {
          if (!plans[i].hdr[k] && base[k]) plans[i].hdr[k] = base[k];
        });
      }
    }

    return plans.filter(p => Object.keys(p.hdr).length || p.phases.length);
  }

  function cellField(label, value) {
    return '<b>' + esc(label) + ':</b>' + (value ? ' ' + esc(value) : '');
  }

  function renderSingleGesSheet(plan, includeBanner) {
    const hdr = plan.hdr;
    const phases = plan.phases;
    const termBanner = formatTermBanner(hdr.term);
    const weekBanner = formatWeekBanner(hdr.week);

    const bannerHead = includeBanner
      ? '<thead><tr><th colspan="3" class="ges-banner">' +
          '<div>' + esc(termBanner) + '</div>' +
          '<div>WEEKLY LESSON NOTES</div>' +
          '<div>' + esc(weekBanner) + '</div>' +
        '</th></tr></thead>'
      : '';

    const metaTop =
      '<table class="ges-tbl ges-meta">' +
        '<colgroup><col style="width:33%"><col style="width:22%"><col style="width:45%"></colgroup>' +
        bannerHead +
        '<tbody>' +
          '<tr>' +
            '<td>' + cellField('Week Ending', hdr.weekending) + '</td>' +
            '<td>' + cellField('DAY', hdr.day) + '</td>' +
            '<td>' + cellField('Subject', hdr.subject) + '</td>' +
          '</tr>' +
          '<tr>' +
            '<td>' + cellField('Duration', hdr.duration) + '</td>' +
            '<td colspan="2">' + cellField('Strand', hdr.strand) + '</td>' +
          '</tr>' +
        '</tbody>' +
      '</table>';

    const metaMid =
      '<table class="ges-tbl ges-meta ges-joined">' +
        '<colgroup><col style="width:33%"><col style="width:14%"><col style="width:53%"></colgroup>' +
        '<tbody>' +
          '<tr>' +
            '<td>' + cellField('Class', hdr.class) + '</td>' +
            '<td>' + cellField('Class Size', hdr.classsize) + '</td>' +
            '<td>' + cellField('Sub Strand', hdr.substrand) + '</td>' +
          '</tr>' +
        '</tbody>' +
      '</table>';

    const metaStd =
      '<table class="ges-tbl ges-meta ges-joined">' +
        '<colgroup><col style="width:33%"><col style="width:42%"><col style="width:25%"></colgroup>' +
        '<tbody>' +
          '<tr>' +
            '<td>' + cellField('Content Standard', hdr.contentstandard) + '</td>' +
            '<td>' + cellField('Indicator', hdr.indicator) + '</td>' +
            '<td>' + cellField('Lesson', hdr.lesson) + '</td>' +
          '</tr>' +
        '</tbody>' +
      '</table>';

    const metaComp =
      '<table class="ges-tbl ges-meta ges-joined">' +
        '<colgroup><col style="width:44%"><col style="width:56%"></colgroup>' +
        '<tbody>' +
          '<tr>' +
            '<td>' + cellField('Performance Indicator', hdr.performanceindicator) + '</td>' +
            '<td>' + cellField('Core Competencies', hdr.corecompetencies) + '</td>' +
          '</tr>' +
          '<tr>' +
            '<td>' + cellField('References', hdr.references) + '</td>' +
            '<td>' + cellField('Keywords', hdr.keywords) + '</td>' +
          '</tr>' +
        '</tbody>' +
      '</table>';

    const phaseRows = phases.map(p => {
      const actText = p.activities.join('\n').trim();
      const resText = p.resources.join('\n').trim();
      return '<tr>' +
        '<td class="ges-phase-col"><b>' + esc(p.title) + '</b>' +
          (p.duration ? '<div class="ges-dur">' + esc(p.duration) + '</div>' : '') +
        '</td>' +
        '<td class="ges-act-col">' + (actText ? render(actText) : '') + '</td>' +
        '<td class="ges-res-col">' + (resText ? render(resText) : '') + '</td>' +
      '</tr>';
    }).join('');

    const phaseTbl =
      '<table class="ges-tbl ges-phases ges-joined">' +
        '<colgroup><col style="width:19%"><col style="width:62%"><col style="width:19%"></colgroup>' +
        '<thead><tr>' +
          '<th>Phase / Duration</th>' +
          '<th>Learners Activities</th>' +
          '<th>Resources</th>' +
        '</tr></thead>' +
        '<tbody>' + (phaseRows || '<tr><td colspan="3" class="muted">Writing phases…</td></tr>') + '</tbody>' +
      '</table>';

    return '<div class="ges-sheet' + (includeBanner ? '' : ' ges-sheet-next') + '">' +
      metaTop + metaMid + metaStd + metaComp + phaseTbl +
    '</div>';
  }

  /* ---------- GES Lesson Plan format enforcement ---------------------- */
  /* Every lesson (Create -> Lesson Notes / Lesson Plan and Weekly Pack) is
     shown as the official GES "Lesson Plan / Weekly Lesson Notes" sheet:
     cover page, header grid and the Phase | Learners Activities | Resources
     table. If an AI model (especially a small offline one) does not follow
     the exact ## HEADER / ## PHASE headings, rebuild that structure from the
     teacher's form values and whatever content the model wrote. */

  const GES_LABELS = [
    ['academicyear', 'Academic Year'],
    ['term', 'Term'],
    ['week', 'Week'],
    ['weekending', 'Week Ending'],
    ['day', 'Day'],
    ['teacher', 'Teacher'],
    ['subject', 'Subject'],
    ['class', 'Class'],
    ['classsize', 'Class Size'],
    ['duration', 'Duration'],
    ['strand', 'Strand'],
    ['substrand', 'Sub Strand'],
    ['lesson', 'Lesson'],
    ['contentstandard', 'Content Standard'],
    ['indicator', 'Indicator'],
    ['performanceindicator', 'Performance Indicator'],
    ['corecompetencies', 'Core Competencies'],
    ['references', 'References'],
    ['keywords', 'Keywords']
  ];

  /* Header fields that come straight from the teacher's form. For a single
     lesson sheet these win over anything the model wrote. */
  const GES_FORM_KEYS = [
    'term', 'week', 'weekending', 'day', 'teacher', 'subject', 'class',
    'classsize', 'duration', 'strand', 'substrand', 'lesson',
    'contentstandard', 'indicator'
  ];

  const GES_PLACEHOLDER_RE = /exact official content standard|add the official content standard|one clear, observable|specific NaCCA core competencies|bracketed hint/i;

  const GES_DEFAULT_STARTER = 'Invite learners to recall the previous lesson and share one example they remember. Ask 1–2 quick questions to introduce the day\'s topic.';
  const GES_DEFAULT_REFLECTION = '**Conclusion:** Learners share one thing they learned or found challenging, and the teacher recaps the key points in 1–2 sentences.\n\n**Evaluation:** Observe learners during guided practice and in their completed work — participation, accuracy, and who still needs support.';
  const GES_DEFAULT_RESOURCES = 'Whiteboard/chalkboard, markers/chalk';

  function gesTimes(meta) {
    const m = meta || {};
    const periods = Math.max(1, Number(m.periods) || 1);
    const periodLen = Math.max(1, Number(m.periodLen) || 40);
    const total = Math.max(5, Math.round((Number(m.minutes) || periods * periodLen) / 5) * 5);
    const p1 = Math.max(5, Math.round(total * 0.15 / 5) * 5);
    const p3 = Math.max(5, Math.round(total * 0.15 / 5) * 5);
    const p2 = Math.max(10, total - p1 - p3);
    return { total: total, p1: p1, p2: p2, p3: p3 };
  }

  function gesMetaHeader(meta) {
    const m = meta || {};
    const times = gesTimes(m);
    const day = String(m.day || '').trim();
    return {
      academicyear: m.academicYear || '',
      term: m.term || '',
      week: m.week !== undefined && m.week !== null && String(m.week).trim() !== '' ? String(m.week).trim() : '',
      weekending: m.weekEnding || '',
      day: day && !/^entire week/i.test(day) ? day : '',
      teacher: m.teacher || '',
      subject: m.subject || '',
      class: m.level || '',
      classsize: m.classSize !== undefined && m.classSize !== null && String(m.classSize).trim() !== '' ? String(m.classSize).trim() : '',
      duration: m.duration || (times.total + ' minutes'),
      strand: m.strand || '',
      substrand: m.substrand || '',
      lesson: m.lessonNum || '',
      contentstandard: m.contentStandard || '',
      indicator: Array.isArray(m.indicator) ? m.indicator.join('; ') : (m.indicator || '')
    };
  }

  function gesKeyKnown(key) {
    for (let i = 0; i < GES_LABELS.length; i++) if (GES_LABELS[i][0] === key) return true;
    return false;
  }

  /* Pull "Key: value" header lines (or a two-column | Key | value | table)
     out of free-form model output. */
  function extractGesFields(src) {
    const out = {};
    String(src || '').replace(/\r\n?/g, '\n').split('\n').forEach(function (line) {
      const row = line.trim().match(/^\|(.+)\|$/);
      if (row) {
        const cells = row[1].split('|').map(function (c) { return c.replace(/\*\*/g, '').trim(); });
        if (cells.length === 2) {
          const k = normKey(cells[0]);
          if (gesKeyKnown(k) && cells[1] && !GES_PLACEHOLDER_RE.test(cells[1]) && !out[k]) out[k] = cells[1];
        }
        return;
      }
      const kv = line.match(/^\s*(?:[-*]\s*)?(?:\*\*)?([A-Za-z][A-Za-z0-9 /_-]{1,32}?)(?:\*\*)?\s*:\s*(?:\*\*)?(.*)$/);
      if (kv) {
        const k = normKey(kv[1]);
        const v = kv[2].replace(/^\*\*\s*|\s*\*\*$/g, '').trim();
        if (gesKeyKnown(k) && v && !/^\(.*\)$/.test(v) && !GES_PLACEHOLDER_RE.test(v) && !out[k]) out[k] = v;
      }
    });
    return out;
  }

  function classifyGesPhase(text) {
    const t = String(text || '').toLowerCase();
    if (/phase\s*1\b|\bstarter\b|\bintroduction\b|\bwarm[\s-]?up\b|\brecap\b|\bopening\b/.test(t)) return 0;
    if (/phase\s*3\b|\breflection\b|\bconclusion\b|\bplenary\b|\bwrap[\s-]?up\b|\bclosing\b|\bsummary\b|\bevaluation\b/.test(t)) return 2;
    if (/phase\s*2\b|\bnew learning\b|\blesson development\b|\bcore content\b|\bmain (?:lesson|activity|activities|teaching)\b|\bteaching and learning\b|\bpresentation\b|\bdevelopment\b|\blesson proper\b|\bassessment\b|\bclass activity\b|\bindependent practice\b|\bworksheet\b/.test(t)) return 1;
    return -1;
  }

  function isGesResourcesHeading(text) {
    return /^(?:teaching\s*(?:and|&)\s*learning\s*)?(?:resources?|materials?|aids|tlrs?)\b/i.test(String(text || '').trim());
  }

  function isGesActivitiesHeading(text) {
    return /^(?:(?:learners?|students?|pupils?|lesson)\s+)?(?:activities|activity|learning activities|lesson activities)\b/i.test(String(text || '').trim());
  }

  /* Rebuild a GES plan (## HEADER + ## PHASE 1/2/3) from free-form markdown. */
  function plainToGesPlan(src, meta) {
    const raw = String(src == null ? '' : src).replace(/\r\n?/g, '\n');
    if (!raw.trim()) return '';
    const fromSrc = extractGesFields(raw);
    const fromMeta = gesMetaHeader(meta);
    const hdr = {};
    GES_LABELS.forEach(function (pair) {
      const k = pair[0];
      hdr[k] = fromSrc[k] || '';
      if (fromMeta[k] && (GES_FORM_KEYS.indexOf(k) !== -1 || !hdr[k])) hdr[k] = fromMeta[k];
    });

    const phases = [
      { title: 'PHASE 1: STARTER', acts: [], res: [] },
      { title: 'PHASE 2: NEW LEARNING', acts: [], res: [] },
      { title: 'PHASE 3: REFLECTION', acts: [], res: [] }
    ];
    let cur = null;
    let part = 'acts';

    raw.split('\n').forEach(function (rawLine) {
      const line = rawLine.replace(/\s+$/, '');
      const trimmed = line.trim();
      if (!trimmed) {
        if (cur !== null) phases[cur][part].push('');
        return;
      }

      // Markdown heading, bold-only line, or ALL-CAPS line.
      const hm = trimmed.match(/^#{1,4}\s+(.+?)\s*$/)
        || trimmed.match(/^\*\*(.+?)\*\*\s*:?\s*$/)
        || trimmed.match(/^([A-Z][A-Z0-9 /&:(),-]{4,})$/);
      if (hm) {
        const htext = hm[1];
        const pidx = classifyGesPhase(htext);
        if (pidx !== -1) { cur = pidx; part = 'acts'; return; }
        if (cur !== null && isGesResourcesHeading(htext)) { part = 'res'; return; }
        if (cur !== null && isGesActivitiesHeading(htext)) { part = 'acts'; return; }
        if (cur === null && (/^#\s+/.test(trimmed) ||
          (/^##\s+/.test(trimmed) && /^(?:lesson\s+(?:plan|notes)|weekly\s+lesson(?:\s+notes)?|lesson\s+plan\s*[-–—].*)$/i.test(htext.replace(/\*\*/g, '').trim())))) return;
        if (cur === null) cur = 1;
        phases[cur][part].push('**' + htext.replace(/\*\*/g, '').trim() + '**');
        return;
      }

      // Plain phase heading without Markdown marks, e.g. "PHASE 1: STARTER (10 minutes)".
      if (trimmed.length < 80
        && /^(?:phase\s*\d+\b.*|(?:starter|introduction|warm[\s-]?up|new learning|lesson development|core content|reflection|conclusion|plenary|summary)\s*(?:\([^)]*\))?:?)$/i.test(trimmed)) {
        const pidx = classifyGesPhase(trimmed);
        if (pidx !== -1) { cur = pidx; part = 'acts'; return; }
      }

      // Header fields belong in the header grid, not in the activity column.
      const kv = trimmed.match(/^(?:[-*]\s*)?(?:\*\*)?([A-Za-z][A-Za-z0-9 /_-]{1,32}?)(?:\*\*)?\s*:\s*(.*)$/);
      if (kv) {
        const label = kv[1].replace(/\*\*/g, '').trim();
        if (gesKeyKnown(normKey(label))) return;
        if (cur !== null && isGesResourcesHeading(label)) {
          const v = kv[2].replace(/\*\*/g, '').trim();
          if (v) phases[cur].res.push(v);
          return;
        }
      }

      if (cur === null) cur = 1; // no phase heading written: keep content in New Learning
      phases[cur][part].push(line);
    });

    const times = gesTimes(meta);
    const durations = [times.p1, times.p2, times.p3];
    const defaults = [GES_DEFAULT_STARTER, '', GES_DEFAULT_REFLECTION];
    const out = ['## HEADER'];
    GES_LABELS.forEach(function (pair) {
      const v = String(hdr[pair[0]] || '').trim();
      if (v) out.push(pair[1] + ': ' + v);
    });
    phases.forEach(function (ph, i) {
      const acts = ph.acts.join('\n').replace(/\n{3,}/g, '\n\n').trim() || defaults[i] || '';
      const res = ph.res.join('\n').replace(/\n{3,}/g, '\n\n').trim() || GES_DEFAULT_RESOURCES;
      out.push('', '## ' + ph.title + ' (' + durations[i] + ' minutes)', '### Learners Activities', acts, '### Resources', res);
    });
    return out.join('\n');
  }

  /* Always return GES-shaped plans for a lesson document. */
  function normalizeGesPlanList(src, meta) {
    const text = String(src == null ? '' : src);
    let plans = parseGesPlanList(text);
    const structured = plans.some(function (p) { return p.phases.length > 0; });
    if (!structured) {
      const rebuilt = plainToGesPlan(text, meta);
      plans = rebuilt ? parseGesPlanList(rebuilt) : [];
    }
    const info = gesMetaHeader(meta);
    if (plans.length) {
      const single = plans.length === 1;
      plans.forEach(function (p, idx) {
        GES_LABELS.forEach(function (pair) {
          const k = pair[0];
          const cur = String(p.hdr[k] || '').trim();
          const placeholder = !cur || cur === '-' || cur === '—' || /^\(.*\)$/.test(cur) || GES_PLACEHOLDER_RE.test(cur);
          const override = single && idx === 0 && GES_FORM_KEYS.indexOf(k) !== -1;
          if (cur && !placeholder && !(info[k] && override)) return;
          if (info[k]) p.hdr[k] = info[k];
          else if (placeholder) p.hdr[k] = '';
        });
      });
    }
    return plans;
  }

  function renderGesPlan(src, meta) {
    const plans = normalizeGesPlanList(src, meta);
    if (!plans.length) return '';

    const hdr = plans[0].hdr;
    const year = formatAcademicYear(hdr.academicyear);
    const termLong = formatTermLong(hdr.term);

    const cover =
      '<div class="ges-cover">' +
        '<div class="ges-cover-title">Lesson Plan</div>' +
        '<div class="ges-cover-term">' + esc(termLong) + ', ' + esc(year) + '</div>' +
        '<div class="ges-cover-meta">' +
          '<div><span>Teacher</span><b>' + esc(hdr.teacher || '—') + '</b></div>' +
          '<div><span>Subject</span><b>' + esc(hdr.subject || '—') + '</b></div>' +
          '<div><span>Class</span><b>' + esc(hdr.class || '—') + '</b></div>' +
        '</div>' +
      '</div>';

    const sheets = plans.map((p, idx) => renderSingleGesSheet(p, idx === 0)).join('');
    return '<div class="ges-doc">' + cover + sheets + '</div>';
  }

  function isGesPlanMarkdown(type, src, meta) {
    if (type === 'plan') return true;
    if (type === 'notes' && meta) return true;
    return (/^##\s+HEADER\b/im.test(src || '') && /^##\s+PHASE\s+1\b/im.test(src || ''));
  }

  /* ------------------------------------------------------------------ */
  /* Weekly Learning Scheme (All Subjects)                              */
  /* ------------------------------------------------------------------ */
  const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  function weekdayName(value) {
    const m = String(value == null ? '' : value).match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i);
    if (!m) return '';
    return m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
  }

  function weekdayIndex(value) {
    const d = weekdayName(value);
    const i = WEEKDAY_NAMES.indexOf(d);
    return i === -1 ? 99 : i;
  }

  function indicatorCodeFrom(value) {
    const m = String(value == null ? '' : value).match(/\b([A-Za-z]\d+(?:\.\d+){2,})\b/);
    return m ? m[1].toUpperCase() : '';
  }

  function uniqueText(list) {
    const out = [];
    list.forEach(function (v) {
      const s = String(v == null ? '' : v).trim();
      if (s && out.indexOf(s) === -1) out.push(s);
    });
    return out;
  }

  function ruleIndicatorText(rule, country) {
    const code = indicatorCodeFrom(rule && rule.indicator) || String((rule && rule.indicator) || '').trim();
    const subject = rule && rule.subject ? rule.subject : '';
    const entry = (TM.indicatorByCode && code && country && subject) ? TM.indicatorByCode(country, subject, code) : null;
    if (entry && entry.text) return entry.code + ' — ' + entry.text;
    const t = String((rule && rule.indicatorText) || '').trim();
    if (t) {
      if (!code || t.indexOf(code) === 0) return t;
      return code + ' — ' + t;
    }
    return code;
  }

  function ruleContentStandardText(rule, country) {
    if (!rule || !rule.indicator) return '';
    const subject = rule.subject || '';
    let cs = (TM.contentStandardFor && country && subject) ? TM.contentStandardFor(country, subject, rule.indicator) : null;
    if (!cs) {
      const code = indicatorCodeFrom(rule.indicator);
      const entry = (TM.indicatorByCode && code && country && subject) ? TM.indicatorByCode(country, subject, code) : null;
      cs = entry && entry.contentStandard ? entry.contentStandard : null;
    }
    if (!cs) return '';
    return (cs.code ? cs.code + ' — ' : '') + (cs.text || '');
  }

  /* Teacher rules that name a Day ("Tuesday") override the generated scheme
     on that exact day: strand, sub-strand, content standard and indicator
     come from the rule, never from the model's guess. Several rules for the
     same subject/day are combined so a day can teach more than one indicator. */
  function applyDayRulesToParsed(parsed, opts) {
    if (!parsed || !Array.isArray(parsed.subjects)) return parsed;
    const rules = Array.isArray(opts) ? opts : ((opts && opts.dayRules) || []);
    const country = (opts && !Array.isArray(opts)) ? (opts.country || '') : '';
    if (!rules.length) return parsed;

    parsed.subjects.forEach(function (s) {
      const subjRules = rules.filter(function (r) {
        return r && r.subject && weekdayName(r.day) &&
          String(r.subject).trim().toLowerCase() === String(s.subject || '').trim().toLowerCase();
      });
      if (!subjRules.length) return;

      const byDay = {};
      subjRules.forEach(function (r) {
        const d = weekdayName(r.day);
        if (!byDay[d]) byDay[d] = [];
        byDay[d].push(r);
      });

      Object.keys(byDay).forEach(function (day) {
        const list = byDay[day];
        const indicators = uniqueText(list.map(function (r) { return ruleIndicatorText(r, country); })).join('; ');
        const standards = uniqueText(list.map(function (r) { return ruleContentStandardText(r, country); })).join('; ');
        const strands = uniqueText(list.map(function (r) { return r.strand; })).join(' / ');
        const subs = uniqueText(list.map(function (r) { return r.subStrand; })).join(' / ');
        if (!Array.isArray(s.days)) s.days = [];
        let entry = s.days.find(function (d) { return weekdayName(d.day) === day; });
        if (!entry) {
          entry = { day: day, strand: '', subStrand: '', contentStandard: '', indicator: '', focus: '', resources: '', references: '' };
          s.days.push(entry);
        }
        if (strands) entry.strand = strands;
        if (subs) entry.subStrand = subs;
        if (standards) entry.contentStandard = standards;
        if (indicators) entry.indicator = indicators;
        entry.dayPinned = true;
      });

      s.days.sort(function (a, b) { return weekdayIndex(a.day) - weekdayIndex(b.day); });
      s.days.forEach(function (d) {
        if (!d.strand && s.strand) d.strand = s.strand;
        if (!d.subStrand && s.subStrand) d.subStrand = s.subStrand;
        if (!d.contentStandard && s.contentStandard) d.contentStandard = s.contentStandard;
        if (!d.indicator && s.indicator) d.indicator = s.indicator;
        if (!d.resources && s.resources) d.resources = s.resources;
        if (!d.references && s.references) d.references = s.references;
      });

      if (s.days.length === 1) {
        const d = s.days[0];
        if (d.strand) s.strand = d.strand;
        if (d.subStrand) s.subStrand = d.subStrand;
        if (d.contentStandard) s.contentStandard = d.contentStandard;
        if (d.indicator) s.indicator = d.indicator;
      }
      if (s.days.some(function (d) { return d.dayPinned; })) s.mode = 'daily';
    });
    return parsed;
  }

  /* Compare subject names from an AI scheme with the subjects the teacher
     actually selected. Parenthetical suffixes such as "(RME)" and common
     abbreviations are tolerated; everything else must match by name. */
  function stripSubjectSuffix(name) {
    return String(name == null ? '' : name).replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').trim();
  }
  function subjectKey(name) {
    const key = stripSubjectSuffix(name)
      .replace(/&/g, ' and ')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '');
    const aliases = {
      rme: 'religiousandmoraleducation',
      owop: 'ourworldourpeople',
      pe: 'physicaleducation',
      maths: 'mathematics',
      math: 'mathematics'
    };
    return aliases[key] || key;
  }
  function subjectIsAllowed(name, allowedKeys) {
    if (!allowedKeys || !allowedKeys.length) return true;
    const key = subjectKey(name);
    return !!key && allowedKeys.indexOf(key) !== -1;
  }

  /* A model sometimes writes the same subject twice under different names
     (e.g. "Our World Our People" and "OWOP", whose keys are aliased above).
     Keep one block per subject key: prefer the block whose name exactly
     matches a selected subject, then the one with more day bullets, then the
     earliest one. Order of the kept blocks is preserved. */
  function normSubjectName(name) {
    return stripSubjectSuffix(name).replace(/&/g, ' and ').toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function betterSubjectBlock(a, b) {
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1;
    }
    return 0;
  }
  function dedupeSubjectBlocks(list, nameOf, daysOf, allowedNames) {
    if (!Array.isArray(list) || list.length < 2) return list;
    const allowedNorm = (Array.isArray(allowedNames) ? allowedNames : []).map(normSubjectName);
    const best = new Map();
    list.forEach((item, idx) => {
      const key = subjectKey(nameOf(item));
      if (!key) return;
      const exact = allowedNorm.indexOf(normSubjectName(nameOf(item))) !== -1 ? 1 : 0;
      const score = [exact, daysOf(item) || 0, -idx];
      const prev = best.get(key);
      if (!prev || betterSubjectBlock(score, prev.score) > 0) best.set(key, { score: score, idx: idx });
    });
    return list.filter((item, idx) => {
      const key = subjectKey(nameOf(item));
      if (!key) return true;
      const win = best.get(key);
      return !win || win.idx === idx;
    });
  }

  function parseWeeklyScheme(src, opts) {
    const lines = String(src == null ? '' : src).replace(/\r\n?/g, '\n').split('\n');
    const meta = {};
    const subjects = [];
    let cur = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const subHead = line.match(/^##\s*(?:SUBJECT\s*:\s*)?(.+?)\s*$/i);
      if (subHead && !/^header\b/i.test(subHead[1]) && !/^phase\s+\d/i.test(subHead[1])) {
        cur = {
          subject: subHead[1].replace(/\*\*/g, '').trim(),
          mode: 'weekly',
          lessons: '',
          strand: '',
          subStrand: '',
          contentStandard: '',
          indicator: '',
          resources: '',
          references: '',
          days: []
        };
        subjects.push(cur);
        continue;
      }

      if (!cur) {
        const kv = line.match(/^\s*(?:[-*]\s*)?(?:\*\*)?([A-Za-z][A-Za-z0-9 /_-]{1,32})(?:\*\*)?\s*:\s*(?:\*\*)?(.*)$/);
        if (kv) {
          const k = normKey(kv[1]);
          let v = kv[2].replace(/^\*\*\s*|\s*\*\*$/g, '').trim();
          if (v === '-' || /^\[.*\]$/.test(v)) v = '';
          if (k) meta[k] = v;
        }
        continue;
      }

      // Bullet day line (also accept numbered lists such as "1. **Monday:** ..."):
      // Case A: - **Monday** | Strand: ... | Sub Strand: ... | Content Standard: ... | Indicator: ... | Focus: ...
      // Case B: - **Monday (Lesson 1 of 5):** Focus...
      const bullet = line.match(/^\s*(?:[-*]|\d+[.)])\s+(.+)$/);
      if (bullet) {
        const body = bullet[1].trim();
        if (body.includes('|')) {
          const parts = body.split('|').map(p => p.trim());
          /* Some models write "- **Monday (Lesson 1 of 5):** Strand: Number | ..."
             instead of placing the pipe before Strand. Keep the day label clean
             (day + optional lesson number) and still read the Strand field. */
          let dayLabel = stripInlineMd(parts[0]).replace(/:\s*$/, '').trim();
          let inlineStrand = '';
          const inline = dayLabel.match(/^(.*?)\s*:\s*(Strand\s*:.*)$/i);
          if (inline) { dayLabel = inline[1].trim(); inlineStrand = inline[2].trim(); }
          const dayEntry = {
            day: dayLabel,
            strand: '',
            subStrand: '',
            contentStandard: '',
            indicator: '',
            focus: '',
            resources: '',
            references: ''
          };
          if (inlineStrand) {
            const sm = inlineStrand.match(/^([A-Za-z ]+?)\s*:\s*(.*)$/);
            if (sm && normKey(sm[1]) === 'strand') dayEntry.strand = stripInlineMd(sm[2]).trim();
          }
          for (let j = 1; j < parts.length; j++) {
            const m = parts[j].match(/^([A-Za-z ]+?)\s*:\s*(.*)$/);
            if (!m) continue;
            const k = normKey(m[1]);
            const v = stripInlineMd(m[2]).trim();
            if (k === 'strand') dayEntry.strand = v;
            else if (k === 'substrand') dayEntry.subStrand = v;
            else if (k === 'contentstandard') dayEntry.contentStandard = v;
            else if (k === 'indicator') dayEntry.indicator = v;
            else if (k === 'focus' || k === 'topic' || k === 'activity') dayEntry.focus = v;
            else if (k === 'resources' || k === 'tlr') dayEntry.resources = v;
            else if (k === 'references' || k === 'reference') dayEntry.references = v;
          }
          if (dayEntry.strand) cur.mode = 'daily';
          cur.days.push(dayEntry);
        } else {
          let simple = body.match(/^(?:\*\*)?([^:*]+?)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.+)$/);
          if (!simple) {
            // Some models forget the colon: "- **Monday (Lesson 1 of 5)** Focus..."
            const plainBody = stripInlineMd(body).trim();
            const dm = plainBody.match(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b\s*(?:[-–—:]\s*)?(.*)$/i);
            if (dm) simple = [body, dm[1], dm[2] || ''];
          }
          if (simple) {
            cur.days.push({
              day: stripInlineMd(simple[1]).trim(),
              strand: '',
              subStrand: '',
              contentStandard: '',
              indicator: '',
              focus: stripInlineMd(simple[2]).trim(),
              resources: '',
              references: ''
            });
          }
        }
        continue;
      }

      const kv = line.match(/^\s*(?:\*\*)?([A-Za-z][A-Za-z0-9 /_-]{1,32})(?:\*\*)?\s*:\s*(?:\*\*)?(.*)$/);
      if (kv) {
        const k = normKey(kv[1]);
        let v = stripInlineMd(kv[2].replace(/^\*\*\s*|\s*\*\*$/g, '').trim());
        if (v === '-' || /^\[.*\]$/.test(v)) v = '';
        if (k === 'mode') cur.mode = /daily/i.test(v) ? 'daily' : 'weekly';
        else if (k === 'lessons') cur.lessons = v;
        else if (k === 'strand') cur.strand = v;
        else if (k === 'substrand') cur.subStrand = v;
        else if (k === 'contentstandard') cur.contentStandard = v;
        else if (k === 'indicator') cur.indicator = v;
        else if (k === 'resources' || k === 'tlr') cur.resources = v;
        else if (k === 'references' || k === 'reference') cur.references = v;
      }
    }

    subjects.forEach(s => {
      if (s.days.some(d => d.strand && d.strand !== s.days[0].strand)) s.mode = 'daily';
      else if (s.days.some(d => d.strand)) s.mode = 'daily';
      s.days.forEach(d => {
        if (!d.strand && s.strand) d.strand = s.strand;
        if (!d.subStrand && s.subStrand) d.subStrand = s.subStrand;
        if (!d.contentStandard && s.contentStandard) d.contentStandard = s.contentStandard;
        if (!d.indicator && s.indicator) d.indicator = s.indicator;
        if (!d.resources && s.resources) d.resources = s.resources;
        if (!d.references && s.references) d.references = s.references;
      });
    });

    const parsed = { meta, subjects: subjects.filter(s => s.subject) };
    applyDayRulesToParsed(parsed, opts);
    /* When the caller knows which subjects the teacher selected, drop any
       extra subject sections the model invented (e.g. a small offline model
       writing subjects from every class). If nothing matches, keep the
       output so the teacher can still see/edit what the model returned. */
    if (opts && !Array.isArray(opts) && Array.isArray(opts.allowedSubjects) && opts.allowedSubjects.length) {
      const allowedKeys = opts.allowedSubjects.map(subjectKey).filter(Boolean);
      if (allowedKeys.length) {
        const kept = parsed.subjects.filter(s => subjectIsAllowed(s.subject, allowedKeys));
        if (kept.length) {
          parsed.subjects = dedupeSubjectBlocks(kept, s => s.subject, s => (s.days ? s.days.length : 0), opts.allowedSubjects);
        }
      }
    }
    return parsed;
  }

  /* Remove whole subject sections the model added for subjects the teacher did
     not select, so Copy / Markdown download / saved schemes contain only the
     selected subjects too. Preamble (title + meta lines) is kept as is. */
  function filterWeeklySchemeMarkdown(src, allowedSubjects) {
    const text = String(src == null ? '' : src);
    if (!Array.isArray(allowedSubjects) || !allowedSubjects.length) return text;
    const allowedKeys = allowedSubjects.map(subjectKey).filter(Boolean);
    if (!allowedKeys.length) return text;
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    const preamble = [];
    const blocks = [];
    let cur = null;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const m = line.match(/^##\s*(?:SUBJECT\s*:\s*)?(.+?)\s*$/i);
      if (m && !/^header\b/i.test(m[1]) && !/^phase\s+\d/i.test(m[1])) {
        cur = { name: m[1].replace(/\*\*/g, '').trim(), lines: [line] };
        blocks.push(cur);
        continue;
      }
      if (cur) cur.lines.push(line);
      else preamble.push(line);
    }
    if (!blocks.length) return text;
    const dayCountOf = b => b.lines.reduce((n, l) => n + (/^\s*(?:[-*]|\d+[.)])\s+/.test(l) ? 1 : 0), 0);
    const kept = dedupeSubjectBlocks(
      blocks.filter(b => subjectIsAllowed(b.name, allowedKeys)),
      b => b.name, dayCountOf, allowedSubjects
    );
    if (!kept.length || kept.length === blocks.length) return text;
    const out = preamble.slice();
    while (out.length && !String(out[out.length - 1]).trim()) out.pop();
    kept.forEach(b => {
      while (b.lines.length && !String(b.lines[b.lines.length - 1]).trim()) b.lines.pop();
      out.push('');
      out.push.apply(out, b.lines);
    });
    return out.join('\n') + '\n';
  }

  function isWeeklySchemeMarkdown(type, src) {
    return type === 'weekly-scheme' || (/^#\s*Weekly Learning Scheme/im.test(src || '') && /^##\s*SUBJECT\s*:/im.test(src || ''));
  }

  function renderWeeklyScheme(src, opts) {
    const { meta, subjects } = parseWeeklyScheme(src, opts);
    if (!subjects.length && !Object.keys(meta).length) return '';

    const year = meta.academicyear || (new Date().getFullYear() + '/' + (new Date().getFullYear() + 1) + ' Academic Year');
    const termLong = formatTermLong(meta.term);
    const weekBanner = formatWeekBanner(meta.week);

    const cover =
      '<div class="ges-cover">' +
        '<div class="ges-cover-term">' + esc(termLong) + ', ' + esc(year) + ' · ' + esc(weekBanner) + '</div>' +
        '<div class="ges-cover-meta">' +
          '<div><span>Class</span><b>' + esc(meta.class || '—') + '</b></div>' +
          '<div><span>Week Ending</span><b>' + esc(meta.weekending || '—') + '</b></div>' +
          '<div><span>Teacher</span><b>' + esc(meta.teacher || '—') + '</b></div>' +
        '</div>' +
      '</div>';

    const summaryRows = subjects.map(s => {
      const strands = s.mode === 'daily'
        ? Array.from(new Set(s.days.map(d => d.strand).filter(Boolean))).join(', ')
        : ([s.strand, s.subStrand].filter(Boolean).join(' — ') || '—');
      const stdInd = s.mode === 'daily'
        ? (s.days.map(d => d.indicator).filter(Boolean).slice(0, 2).join('; ') + (s.days.length > 2 ? '…' : ''))
        : ([s.contentStandard, s.indicator].filter(Boolean).join(' · ') || '—');
      return '<tr>' +
        '<td><b>' + esc(s.subject) + '</b><div class="tiny" style="color:#555">' +
          esc(s.mode === 'daily' ? 'Daily strands' : 'Weekly topic') +
          (s.lessons || s.days.length ? ' · ' + esc(s.lessons || s.days.length) + ' lessons' : '') +
        '</div></td>' +
        '<td>' + esc(strands) + '</td>' +
        '<td>' + esc(stdInd) + '</td>' +
        '<td>' + esc(s.resources || s.days.map(d => d.resources).filter(Boolean)[0] || '—') + '</td>' +
      '</tr>';
    }).join('');

    const overview =
      '<table class="ges-tbl">' +
        '<colgroup><col style="width:22%"><col style="width:28%"><col style="width:32%"><col style="width:18%"></colgroup>' +
        '<thead>' +
          '<tr><th colspan="4" class="ges-banner">WEEKLY LEARNING SCHEME — ALL SUBJECTS (' + esc(weekBanner) + ')</th></tr>' +
          '<tr><th>Subject</th><th>Strand / Sub-strand</th><th>Content Standard / Indicator</th><th>Resources</th></tr>' +
        '</thead>' +
        '<tbody>' + (summaryRows || '<tr><td colspan="4" class="muted">Writing weekly scheme…</td></tr>') + '</tbody>' +
      '</table>';

    const details = subjects.map(s => {
      if (s.mode === 'daily' && s.days.length) {
        const rows = s.days.map(d =>
          '<tr>' +
            '<td><b>' + esc(d.day) + '</b></td>' +
            '<td>' + esc(d.strand || '—') + '</td>' +
            '<td>' + esc(d.subStrand || '—') + '</td>' +
            '<td>' + esc([d.contentStandard, d.indicator].filter(Boolean).join(' · ') || '—') + '</td>' +
            '<td>' + esc(d.focus || '—') + '</td>' +
          '</tr>'
        ).join('');
        return '<div class="ges-sheet-next">' +
          '<table class="ges-tbl">' +
            '<colgroup><col style="width:13%"><col style="width:19%"><col style="width:20%"><col style="width:24%"><col style="width:24%"></colgroup>' +
            '<thead>' +
              '<tr><th colspan="5" class="ges-banner">' + esc(s.subject.toUpperCase()) + ' — DAILY STRANDS BREAKDOWN</th></tr>' +
              '<tr><th>Day</th><th>Strand</th><th>Sub-strand</th><th>Standard / Indicator</th><th>Lesson Focus</th></tr>' +
            '</thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table></div>';
      }

      const dayList = s.days.map(d =>
        '<tr><td><b>' + esc(d.day) + '</b></td><td>' + esc(d.focus || '—') + '</td></tr>'
      ).join('');
      return '<div class="ges-sheet-next">' +
        '<table class="ges-tbl">' +
          '<colgroup><col style="width:26%"><col style="width:74%"></colgroup>' +
          '<thead><tr><th colspan="2" class="ges-banner">' + esc(s.subject.toUpperCase()) + '</th></tr></thead>' +
          '<tbody>' +
            '<tr><td><b>Strand / Sub-strand</b></td><td>' + esc([s.strand, s.subStrand].filter(Boolean).join(' › ') || '—') + '</td></tr>' +
            '<tr><td><b>Content Standard</b></td><td>' + esc(s.contentStandard || '—') + '</td></tr>' +
            '<tr><td><b>Indicator</b></td><td>' + esc(s.indicator || '—') + '</td></tr>' +
            '<tr><td><b>Resources / Ref.</b></td><td>' + esc([s.resources, s.references].filter(Boolean).join(' · ') || '—') + '</td></tr>' +
            dayList +
          '</tbody>' +
        '</table></div>';
    }).join('');

    return '<div class="ges-doc wk-scheme-doc">' + cover + '<div class="ges-sheet">' + overview + details + '</div></div>';
  }

  function renderDoc(type, src, meta) {
    if (isWeeklySchemeMarkdown(type, src)) {
      const html = renderWeeklyScheme(src, meta);
      if (html) return html;
    }
    if (isGesPlanMarkdown(type, src, meta)) {
      const html = renderGesPlan(src, meta);
      if (html) return html;
    }
    return render(src);
  }

  const SHEET_PRINT_CSS = [
    '@page{margin:14mm}',
    'body{font-family:Georgia,"Times New Roman",serif;font-size:10.5pt;line-height:1.45;color:#111;margin:0;background:#fff}',
    'h1{font-size:18pt;margin:0 0 6pt;line-height:1.25}',
    'h2{font-size:13.5pt;margin:16pt 0 6pt;border-bottom:1px solid #ddd;padding-bottom:3pt;page-break-after:avoid}',
    'h3{font-size:11.5pt;margin:12pt 0 4pt;page-break-after:avoid}',
    'p{margin:0 0 6pt}',
    'ul,ol{margin:0 0 6pt 16pt;padding:0}',
    'li{margin:0 0 2pt}',
    'hr{border:0;border-top:1px solid #ccc;margin:12pt 0}',
    'table{border-collapse:collapse;width:100%;font-size:9.5pt;margin:8pt 0;font-family:Georgia,"Times New Roman",serif}',
    'th,td{border:1px solid #222;padding:4pt 6pt;vertical-align:top;text-align:left}',
    'th{background:#f5f5f5}',
    'tr{page-break-inside:avoid}',
    'code{background:#f4f4f4;padding:0 2pt;border-radius:2pt}',
    'blockquote{border-left:3pt solid #c9c4b8;margin:8pt 0;padding-left:8pt;color:#444}',
    '.tbl{overflow:visible}',
    '.ges-cover{text-align:center;margin:0 0 18pt}',
    '.ges-cover-title{font-size:24pt;font-weight:700;color:#111;line-height:1.15;margin:0 0 6pt}',
    '.ges-cover-term{font-size:13pt;color:#444;margin-bottom:12pt}',
    '.ges-cover-meta{display:inline-block;text-align:left;font-size:11.5pt}',
    '.ges-cover-meta div{margin:3pt 0}',
    '.ges-cover-meta span{display:inline-block;width:72pt;color:#555;text-align:right;margin-right:10pt}',
    '.ges-sheet{width:100%}',
    '.ges-sheet-next{margin-top:0;page-break-before:always}',
    '.ges-tbl{margin:0 !important;table-layout:fixed;width:100%;border-collapse:collapse;font-size:9.5pt}',
    '.ges-joined{border-top:0 !important}',
    '.ges-joined tr:first-child td,.ges-joined thead tr:first-child th{border-top:0}',
    '.ges-banner{text-align:center !important;background:#fff !important;font-weight:700;padding:6pt !important;line-height:1.35}',
    '.ges-dur{margin-top:2pt}',
    '.ges-act-col p:last-child,.ges-res-col p:last-child,.ges-act-col ul:last-child,.ges-act-col ol:last-child{margin-bottom:0}',
    '.ges-phases thead th{background:#fff !important;font-weight:700}'
  ].join('');

  function printDoc(title, markdown, type, meta) {
    const html = '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title) +
      '</title><style>' + SHEET_PRINT_CSS + '</style></head><body>' + renderDoc(type, markdown, meta) + '</body></html>';
    try {
      const frame = document.createElement('iframe');
      frame.setAttribute('aria-hidden', 'true');
      frame.style.position = 'fixed';
      frame.style.right = '0';
      frame.style.bottom = '0';
      frame.style.width = '0';
      frame.style.height = '0';
      frame.style.border = '0';
      frame.style.visibility = 'hidden';
      document.body.appendChild(frame);
      const doc = frame.contentDocument || frame.contentWindow.document;
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        try {
          frame.contentWindow.focus();
          frame.contentWindow.print();
        } catch (e) {
          window.print();
        }
        setTimeout(() => { try { frame.remove(); } catch (e) {} }, 60000);
      }, 250);
    } catch (e) {
      window.print();
    }
  }

  function downloadWord(filename, title, markdown, type, meta) {
    const html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + SHEET_PRINT_CSS + '</style></head>' +
      '<body>' + renderDoc(type, markdown, meta) + '</body></html>';
    TM.download(filename, '\ufeff' + html, 'application/msword;charset=utf-8');
  }

  /* ------------------------------------------------------------------ */
  /* PDF generator (jsPDF + autoTable)                                  */
  /* ------------------------------------------------------------------ */
  function stripInlineMd(text) {
    return String(text || '')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*\*([^*]+)\*\*\*/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1$2')
      .replace(/(^|[\s(])_([^_\n]+)_/g, '$1$2')
      .replace(/~~([^~]+)~~/g, '$1')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
  }

  function phaseMdToPlain(src) {
    const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i].trimEnd();
      if (/^#{1,6}\s+/.test(line)) line = line.replace(/^#{1,6}\s+/, '');
      else if (/^\s*[-*+]\s+/.test(line)) line = line.replace(/^\s*[-*+]\s+/, '• ');
      else if (/^\s*>\s?/.test(line)) line = line.replace(/^\s*>\s?/, '');
      out.push(stripInlineMd(line));
    }
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function splitBoldFieldLines(doc, label, value, maxW, fontSize) {
    const prefix = label + ':';
    const val = String(value || '').trim();
    if (!val) return [prefix];
    doc.setFont('times', 'bold');
    doc.setFontSize(fontSize);
    const prefixW = doc.getTextWidth(prefix + ' ');
    doc.setFont('times', 'normal');
    const remW = Math.max(24, maxW - prefixW);
    const firstChunk = doc.splitTextToSize(val, remW);
    const line1Rest = firstChunk[0] || '';
    const leftover = val.slice(line1Rest.length).trimStart();
    const lines = [prefix + (line1Rest ? ' ' + line1Rest : '')];
    if (leftover) {
      const restLines = doc.splitTextToSize(leftover, maxW);
      for (let i = 0; i < restLines.length; i++) lines.push(restLines[i]);
    }
    return lines;
  }

  function makeFieldCell(doc, label, value, cellW, fontSize) {
    const padX = 9;
    const lines = splitBoldFieldLines(doc, label, value, Math.max(24, cellW - padX), fontSize);
    return {
      content: lines.join('\n'),
      _boldPrefix: label + ':',
      _lines: lines
    };
  }

  function attachBoldPrefixHooks(fontSize) {
    return {
      willDrawCell: data => {
        if (data.cell.raw && data.cell.raw._boldPrefix) {
          data.cell.text = [];
        }
      },
      didDrawCell: data => {
        const raw = data.cell.raw;
        if (!raw || !raw._boldPrefix || !raw._lines) return;
        const doc = data.doc;
        const padL = data.cell.padding('left');
        const padT = data.cell.padding('top');
        const lineH = fontSize * 1.15;
        let y = data.cell.y + padT + fontSize * 0.85;
        const x = data.cell.x + padL;
        const prefix = raw._boldPrefix;
        const line0 = raw._lines[0] || prefix;
        const rest0 = line0.slice(prefix.length);

        doc.setFont('times', 'bold');
        doc.setFontSize(fontSize);
        doc.setTextColor(17, 17, 17);
        doc.text(prefix, x, y);
        const pw = doc.getTextWidth(prefix);
        if (rest0) {
          doc.setFont('times', 'normal');
          doc.text(rest0, x + pw, y);
        }
        doc.setFont('times', 'normal');
        for (let i = 1; i < raw._lines.length; i++) {
          y += lineH;
          doc.text(raw._lines[i], x, y);
        }
      }
    };
  }

  function renderGesPlanToPdf(doc, plans) {
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 36;
    const usableW = pageW - margin * 2;
    const fontSize = 9.2;
    const firstHdr = plans[0].hdr;
    const year = formatAcademicYear(firstHdr.academicyear);
    const termLong = formatTermLong(firstHdr.term);

    let y = 44;
    doc.setFont('times', 'bold');
    doc.setFontSize(24);
    doc.setTextColor(17, 17, 17);
    doc.text('Lesson Plan', pageW / 2, y, { align: 'center' });
    y += 18;
    doc.setFont('times', 'normal');
    doc.setFontSize(12);
    doc.setTextColor(85, 85, 85);
    doc.text(termLong + ', ' + year, pageW / 2, y, { align: 'center' });
    y += 22;

    const metaPairs = [
      ['Teacher', firstHdr.teacher || '—'],
      ['Subject', firstHdr.subject || '—'],
      ['Class', firstHdr.class || '—']
    ];
    const labelX = pageW / 2 - 14;
    const valX = pageW / 2 - 2;
    doc.setFontSize(11);
    metaPairs.forEach(pair => {
      doc.setFont('times', 'normal');
      doc.setTextColor(85, 85, 85);
      doc.text(pair[0], labelX, y, { align: 'right' });
      doc.setFont('times', 'bold');
      doc.setTextColor(17, 17, 17);
      doc.text(String(pair[1]), valX, y);
      y += 16;
    });
    y += 8;

    const baseOpts = {
      theme: 'grid',
      margin: { left: margin, right: margin, top: margin, bottom: margin },
      tableWidth: usableW,
      styles: {
        font: 'times',
        fontSize: fontSize,
        textColor: [17, 17, 17],
        fillColor: [255, 255, 255],
        lineColor: [34, 34, 34],
        lineWidth: 0.6,
        cellPadding: 4.5,
        valign: 'top',
        overflow: 'linebreak'
      }
    };
    const hooks = attachBoldPrefixHooks(fontSize);

    plans.forEach((plan, idx) => {
      const hdr = plan.hdr;
      if (idx > 0) {
        // Each day of the week's notes starts on its own page, like the printed GES sheet.
        doc.addPage();
        y = margin;
      }

      const w1 = [usableW * 0.33, usableW * 0.22, usableW * 0.45];
      const body1 = [];
      if (idx === 0) {
        body1.push([{
          content: formatTermBanner(hdr.term) + '\nWEEKLY LESSON NOTES\n' + formatWeekBanner(hdr.week),
          colSpan: 3,
          styles: { halign: 'center', fontStyle: 'bold', fontSize: 10, cellPadding: 5.5 }
        }]);
      }
      body1.push([
        makeFieldCell(doc, 'Week Ending', hdr.weekending, w1[0], fontSize),
        makeFieldCell(doc, 'DAY', hdr.day, w1[1], fontSize),
        makeFieldCell(doc, 'Subject', hdr.subject, w1[2], fontSize)
      ]);
      const strandCell = makeFieldCell(doc, 'Strand', hdr.strand, w1[1] + w1[2], fontSize);
      strandCell.colSpan = 2;
      body1.push([
        makeFieldCell(doc, 'Duration', hdr.duration, w1[0], fontSize),
        strandCell
      ]);

      doc.autoTable(Object.assign({}, baseOpts, hooks, {
        startY: y,
        body: body1,
        columnStyles: { 0: { cellWidth: w1[0] }, 1: { cellWidth: w1[1] }, 2: { cellWidth: w1[2] } }
      }));

      const w2 = [usableW * 0.33, usableW * 0.14, usableW * 0.53];
      doc.autoTable(Object.assign({}, baseOpts, hooks, {
        startY: doc.lastAutoTable.finalY,
        body: [[
          makeFieldCell(doc, 'Class', hdr.class, w2[0], fontSize),
          makeFieldCell(doc, 'Class Size', hdr.classsize, w2[1], fontSize),
          makeFieldCell(doc, 'Sub Strand', hdr.substrand, w2[2], fontSize)
        ]],
        columnStyles: { 0: { cellWidth: w2[0] }, 1: { cellWidth: w2[1] }, 2: { cellWidth: w2[2] } }
      }));

      const w3 = [usableW * 0.33, usableW * 0.42, usableW * 0.25];
      doc.autoTable(Object.assign({}, baseOpts, hooks, {
        startY: doc.lastAutoTable.finalY,
        body: [[
          makeFieldCell(doc, 'Content Standard', hdr.contentstandard, w3[0], fontSize),
          makeFieldCell(doc, 'Indicator', hdr.indicator, w3[1], fontSize),
          makeFieldCell(doc, 'Lesson', hdr.lesson, w3[2], fontSize)
        ]],
        columnStyles: { 0: { cellWidth: w3[0] }, 1: { cellWidth: w3[1] }, 2: { cellWidth: w3[2] } }
      }));

      const w4 = [usableW * 0.44, usableW * 0.56];
      doc.autoTable(Object.assign({}, baseOpts, hooks, {
        startY: doc.lastAutoTable.finalY,
        body: [
          [
            makeFieldCell(doc, 'Performance Indicator', hdr.performanceindicator, w4[0], fontSize),
            makeFieldCell(doc, 'Core Competencies', hdr.corecompetencies, w4[1], fontSize)
          ],
          [
            makeFieldCell(doc, 'References', hdr.references, w4[0], fontSize),
            makeFieldCell(doc, 'Keywords', hdr.keywords, w4[1], fontSize)
          ]
        ],
        columnStyles: { 0: { cellWidth: w4[0] }, 1: { cellWidth: w4[1] } }
      }));

      const w5 = [usableW * 0.19, usableW * 0.62, usableW * 0.19];
      const phaseBody = plan.phases.map(p => [
        {
          content: p.title + (p.duration ? '\n' + p.duration : ''),
          styles: { fontStyle: 'bold' }
        },
        phaseMdToPlain(p.activities.join('\n')),
        phaseMdToPlain(p.resources.join('\n'))
      ]);
      doc.autoTable(Object.assign({}, baseOpts, {
        startY: doc.lastAutoTable.finalY,
        showHead: 'everyPage',
        rowPageBreak: 'auto',
        head: [['Phase / Duration', 'Learners Activities', 'Resources']],
        headStyles: {
          fillColor: [255, 255, 255],
          textColor: [17, 17, 17],
          fontStyle: 'bold',
          lineColor: [34, 34, 34],
          lineWidth: 0.6
        },
        body: phaseBody.length ? phaseBody : [['', '', '']],
        columnStyles: { 0: { cellWidth: w5[0] }, 1: { cellWidth: w5[1] }, 2: { cellWidth: w5[2] } }
      }));
      y = doc.lastAutoTable.finalY;
    });
  }

  function renderMdToPdf(doc, markdown, title) {
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 42;
    const usableW = pageW - margin * 2;
    let y = margin;

    const ensureSpace = needed => {
      if (y + needed > pageH - margin) {
        doc.addPage();
        y = margin;
      }
    };

    const drawLines = (text, size, style, indent, gapAfter) => {
      doc.setFont('times', style || 'normal');
      doc.setFontSize(size);
      doc.setTextColor(17, 17, 17);
      const x = margin + (indent || 0);
      const lines = doc.splitTextToSize(text, usableW - (indent || 0));
      const lineH = size * 1.32;
      for (let i = 0; i < lines.length; i++) {
        ensureSpace(lineH);
        doc.text(lines[i], x, y);
        y += lineH;
      }
      y += gapAfter || 4;
    };

    const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n');
    let i = 0;
    let sawHeading = false;

    while (i < lines.length) {
      const line = lines[i];
      if (/^\s*$/.test(line)) { i++; continue; }

      const h = line.match(/^(#{1,4})\s+(.*)$/);
      if (h) {
        sawHeading = true;
        const lvl = h[1].length;
        const size = lvl === 1 ? 17 : lvl === 2 ? 13 : 11;
        y += lvl === 1 ? 2 : 6;
        drawLines(stripInlineMd(h[2]), size, 'bold', 0, lvl === 1 ? 8 : 4);
        if (lvl === 2) {
          doc.setDrawColor(200, 200, 200);
          doc.line(margin, y - 3, pageW - margin, y - 3);
          y += 3;
        }
        i++;
        continue;
      }

      if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(line)) {
        ensureSpace(12);
        doc.setDrawColor(180, 180, 180);
        doc.line(margin, y, pageW - margin, y);
        y += 10;
        i++;
        continue;
      }

      if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?[\s:|-]*-[\s:|-]*\|?\s*$/.test(lines[i + 1])) {
        const rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
        if (rows.length >= 2) {
          const split = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => stripInlineMd(c.trim()));
          const head = split(rows[0]);
          const body = rows.slice(2).map(split);
          doc.autoTable({
            startY: y,
            head: [head],
            body: body,
            theme: 'grid',
            margin: { left: margin, right: margin, top: margin, bottom: margin },
            styles: { font: 'times', fontSize: 9.5, textColor: [17, 17, 17], lineColor: [60, 60, 60], lineWidth: 0.5, cellPadding: 4 },
            headStyles: { fillColor: [242, 242, 242], textColor: [17, 17, 17], fontStyle: 'bold' }
          });
          y = doc.lastAutoTable.finalY + 8;
          continue;
        }
      }

      if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
        const clean = line.replace(/^\s*[-*+]\s+/, '• ').replace(/^\s*(\d+[.)])\s+/, '$1 ');
        drawLines(stripInlineMd(clean), 10.5, 'normal', 10, 3);
        i++;
        continue;
      }

      drawLines(stripInlineMd(line), 10.5, 'normal', 0, 5);
      i++;
    }

    if (!sawHeading && title) {
      doc.setFontSize(10);
    }
  }

  function renderWeeklySchemeToPdf(doc, scheme) {
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 36;
    const usableW = pageW - margin * 2;
    const meta = scheme.meta || {};
    const year = meta.academicyear || (new Date().getFullYear() + '/' + (new Date().getFullYear() + 1) + ' Academic Year');
    const termLong = formatTermLong(meta.term);
    const weekBanner = formatWeekBanner(meta.week);

    let y = 44;
    doc.setFont('times', 'normal');
    doc.setFontSize(12);
    doc.setTextColor(85, 85, 85);
    doc.text(termLong + ', ' + year + ' · ' + weekBanner, pageW / 2, y, { align: 'center' });
    y += 18;
    doc.setFont('times', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(17, 17, 17);
    doc.text([meta.class, meta.weekending ? 'Week Ending: ' + meta.weekending : '', meta.teacher ? 'Teacher: ' + meta.teacher : ''].filter(Boolean).join('   |   '), pageW / 2, y, { align: 'center' });
    y += 16;

    const baseOpts = {
      theme: 'grid',
      margin: { left: margin, right: margin, top: margin, bottom: margin },
      tableWidth: usableW,
      styles: {
        font: 'times',
        fontSize: 8.8,
        textColor: [17, 17, 17],
        fillColor: [255, 255, 255],
        lineColor: [34, 34, 34],
        lineWidth: 0.6,
        cellPadding: 4,
        valign: 'top',
        overflow: 'linebreak'
      },
      headStyles: {
        fillColor: [248, 248, 248],
        textColor: [17, 17, 17],
        fontStyle: 'bold',
        lineColor: [34, 34, 34],
        lineWidth: 0.6
      }
    };

    const sumBody = scheme.subjects.map(s => [
      s.subject,
      s.mode === 'daily'
        ? Array.from(new Set(s.days.map(d => d.strand).filter(Boolean))).join(', ')
        : ([s.strand, s.subStrand].filter(Boolean).join(' — ') || '—'),
      s.mode === 'daily'
        ? (s.days.map(d => d.indicator).filter(Boolean).slice(0, 2).join('; ') + (s.days.length > 2 ? '…' : ''))
        : ([s.contentStandard, s.indicator].filter(Boolean).join(' · ') || '—'),
      s.resources || s.days.map(d => d.resources).filter(Boolean)[0] || '—'
    ]);

    doc.autoTable(Object.assign({}, baseOpts, {
      startY: y,
      head: [
        [{ content: 'WEEKLY LEARNING SCHEME — ALL SUBJECTS (' + weekBanner + ')', colSpan: 4, styles: { halign: 'center' } }],
        ['Subject', 'Strand / Sub-strand', 'Content Standard / Indicator', 'Resources']
      ],
      body: sumBody,
      columnStyles: {
        0: { cellWidth: usableW * 0.22, fontStyle: 'bold' },
        1: { cellWidth: usableW * 0.28 },
        2: { cellWidth: usableW * 0.32 },
        3: { cellWidth: usableW * 0.18 }
      }
    }));

    scheme.subjects.forEach(s => {
      y = doc.lastAutoTable.finalY + 12;
      if (s.mode === 'daily' && s.days.length) {
        doc.autoTable(Object.assign({}, baseOpts, {
          startY: y,
          head: [
            [{ content: s.subject.toUpperCase() + ' — DAILY STRANDS BREAKDOWN', colSpan: 5, styles: { halign: 'center' } }],
            ['Day', 'Strand', 'Sub-strand', 'Standard / Indicator', 'Lesson Focus']
          ],
          body: s.days.map(d => [d.day, d.strand || '—', d.subStrand || '—', [d.contentStandard, d.indicator].filter(Boolean).join(' · ') || '—', d.focus || '—']),
          columnStyles: {
            0: { cellWidth: usableW * 0.13, fontStyle: 'bold' },
            1: { cellWidth: usableW * 0.19 },
            2: { cellWidth: usableW * 0.20 },
            3: { cellWidth: usableW * 0.24 },
            4: { cellWidth: usableW * 0.24 }
          }
        }));
      } else {
        const body = [
          ['Strand / Sub-strand', [s.strand, s.subStrand].filter(Boolean).join(' › ') || '—'],
          ['Content Standard', s.contentStandard || '—'],
          ['Indicator', s.indicator || '—'],
          ['Resources / Ref.', [s.resources, s.references].filter(Boolean).join(' · ') || '—']
        ].concat(s.days.map(d => [d.day, d.focus || '—']));
        doc.autoTable(Object.assign({}, baseOpts, {
          startY: y,
          head: [[{ content: s.subject.toUpperCase(), colSpan: 2, styles: { halign: 'center' } }]],
          body: body,
          columnStyles: { 0: { cellWidth: usableW * 0.26, fontStyle: 'bold' }, 1: { cellWidth: usableW * 0.74 } }
        }));
      }
    });
  }

  function downloadPdf(filename, title, markdown, type, meta) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      printDoc(title, markdown, type, meta);
      return;
    }
    const doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    if (isWeeklySchemeMarkdown(type, markdown)) {
      const scheme = parseWeeklyScheme(markdown, meta);
      if (scheme.subjects.length) {
        renderWeeklySchemeToPdf(doc, scheme);
        TM.download(filename || 'weekly-scheme.pdf', doc.output('blob'), 'application/pdf');
        return;
      }
    }
    const plans = isGesPlanMarkdown(type, markdown, meta) ? normalizeGesPlanList(markdown, meta) : [];
    if (plans.length) {
      renderGesPlanToPdf(doc, plans);
    } else {
      renderMdToPdf(doc, markdown, title);
    }
    TM.download(filename || 'teachmate-document.pdf', doc.output('blob'), 'application/pdf');
  }

  function downloadMultiPdf(filename, title, items) {
    const valid = (items || []).filter(it => it && it.markdown && it.markdown.trim());
    if (!valid.length) return;
    if (!window.jspdf || !window.jspdf.jsPDF) {
      printDoc(title, valid.map(v => v.markdown).join('\n\n---\n\n'), 'plan');
      return;
    }
    const doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    let drawn = false;
    valid.forEach(item => {
      const plans = normalizeGesPlanList(item.markdown, item.meta);
      if (!plans.length) return;
      if (drawn) doc.addPage();
      renderGesPlanToPdf(doc, plans);
      drawn = true;
    });
    if (!drawn) renderMdToPdf(doc, valid.map(v => v.markdown).join('\n\n---\n\n'), title);
    TM.download(filename || 'weekly-lesson-plans.pdf', doc.output('blob'), 'application/pdf');
  }

  function downloadMultiWord(filename, title, items) {
    const valid = (items || []).filter(it => it && it.markdown && it.markdown.trim());
    if (!valid.length) return;
    const body = valid.map(it => renderDoc('plan', it.markdown, it.meta))
      .join('<br clear="all" style="page-break-before:always">');
    const html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + SHEET_PRINT_CSS + '</style></head>' +
      '<body>' + body + '</body></html>';
    TM.download(filename || 'weekly-lesson-plans.doc', '\ufeff' + html, 'application/msword;charset=utf-8');
  }

  TM.md = render;
  TM.renderDoc = renderDoc;
  TM.normalizeGesPlanList = normalizeGesPlanList;
  TM.parseGesPlanList = parseGesPlanList;
  TM.gesPlanToMarkdown = function (src, meta) { return plainToGesPlan(src, meta); };
  TM.parseWeeklyScheme = parseWeeklyScheme;
  TM.renderWeeklyScheme = renderWeeklyScheme;
  TM.filterWeeklySchemeMarkdown = filterWeeklySchemeMarkdown;
  TM.subjectKey = subjectKey;
  TM.applyDayRulesToScheme = applyDayRulesToParsed;
  TM.weekdayName = weekdayName;
  TM.printDoc = printDoc;
  TM.downloadWord = downloadWord;
  TM.downloadPdf = downloadPdf;
  TM.downloadMultiPdf = downloadMultiPdf;
  TM.downloadMultiWord = downloadMultiWord;
})();
