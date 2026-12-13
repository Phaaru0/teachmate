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

  function renderGesPlan(src) {
    const plans = parseGesPlanList(src);
    if (!plans.length) return '';

    const hdr = plans[0].hdr;
    const year = hdr.academicyear || (new Date().getFullYear() + '/' + (new Date().getFullYear() + 1) + ' Academic Year');
    const termLong = formatTermLong(hdr.term);

    const cover =
      '<div class="ges-cover">' +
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

  function isGesPlanMarkdown(type, src) {
    return type === 'plan' || (/^##\s+HEADER\b/im.test(src || '') && /^##\s+PHASE\s+1\b/im.test(src || ''));
  }

  /* ------------------------------------------------------------------ */
  /* Weekly Learning Scheme (All Subjects)                              */
  /* ------------------------------------------------------------------ */
  function parseWeeklyScheme(src) {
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

      // Bullet day line:
      // Case A: - **Monday** | Strand: ... | Sub Strand: ... | Content Standard: ... | Indicator: ... | Focus: ...
      // Case B: - **Monday (Lesson 1 of 5):** Focus...
      const bullet = line.match(/^\s*[-*]\s+(.+)$/);
      if (bullet) {
        const body = bullet[1].trim();
        if (body.includes('|')) {
          const parts = body.split('|').map(p => p.trim());
          const dayEntry = {
            day: stripInlineMd(parts[0]).replace(/:\s*$/, '').trim(),
            strand: '',
            subStrand: '',
            contentStandard: '',
            indicator: '',
            focus: '',
            resources: '',
            references: ''
          };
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
          const simple = body.match(/^(?:\*\*)?([^:*]+?)(?:\*\*)?\s*:\s*(.+)$/);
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

    return { meta, subjects: subjects.filter(s => s.subject) };
  }

  function isWeeklySchemeMarkdown(type, src) {
    return type === 'weekly-scheme' || (/^#\s*Weekly Learning Scheme/im.test(src || '') && /^##\s*SUBJECT\s*:/im.test(src || ''));
  }

  function renderWeeklyScheme(src) {
    const { meta, subjects } = parseWeeklyScheme(src);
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

  function renderDoc(type, src) {
    if (isWeeklySchemeMarkdown(type, src)) {
      const html = renderWeeklyScheme(src);
      if (html) return html;
    }
    if (isGesPlanMarkdown(type, src)) {
      const html = renderGesPlan(src);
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
    '.ges-cover-term{font-size:13pt;color:#444;margin-bottom:12pt}',
    '.ges-cover-meta{display:inline-block;text-align:left;font-size:11.5pt}',
    '.ges-cover-meta div{margin:3pt 0}',
    '.ges-cover-meta span{display:inline-block;width:72pt;color:#555;text-align:right;margin-right:10pt}',
    '.ges-sheet{width:100%}',
    '.ges-sheet-next{margin-top:16pt}',
    '.ges-tbl{margin:0 !important;table-layout:fixed;width:100%;border-collapse:collapse;font-size:9.5pt}',
    '.ges-joined{border-top:0 !important}',
    '.ges-joined tr:first-child td,.ges-joined thead tr:first-child th{border-top:0}',
    '.ges-banner{text-align:center !important;background:#fff !important;font-weight:700;padding:6pt !important;line-height:1.35}',
    '.ges-dur{margin-top:2pt}',
    '.ges-act-col p:last-child,.ges-res-col p:last-child,.ges-act-col ul:last-child,.ges-act-col ol:last-child{margin-bottom:0}',
    '.ges-phases thead th{background:#fff !important;font-weight:700}'
  ].join('');

  function printDoc(title, markdown, type) {
    const html = '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title) +
      '</title><style>' + SHEET_PRINT_CSS + '</style></head><body>' + renderDoc(type, markdown) + '</body></html>';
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

  function downloadWord(filename, title, markdown, type) {
    const html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + SHEET_PRINT_CSS + '</style></head>' +
      '<body>' + renderDoc(type, markdown) + '</body></html>';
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
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 36;
    const usableW = pageW - margin * 2;
    const fontSize = 9.2;
    const firstHdr = plans[0].hdr;
    const year = firstHdr.academicyear || (new Date().getFullYear() + '/' + (new Date().getFullYear() + 1) + ' Academic Year');
    const termLong = formatTermLong(firstHdr.term);

    let y = 44;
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
        y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y) + 14;
        if (y > pageH - 180) {
          doc.addPage();
          y = margin;
        }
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

  function downloadPdf(filename, title, markdown, type) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      printDoc(title, markdown, type);
      return;
    }
    const doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    if (isWeeklySchemeMarkdown(type, markdown)) {
      const scheme = parseWeeklyScheme(markdown);
      if (scheme.subjects.length) {
        renderWeeklySchemeToPdf(doc, scheme);
        TM.download(filename || 'weekly-scheme.pdf', doc.output('blob'), 'application/pdf');
        return;
      }
    }
    const plans = isGesPlanMarkdown(type, markdown) ? parseGesPlanList(markdown) : [];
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
      const plans = parseGesPlanList(item.markdown);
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
    const body = valid.map(it => renderDoc('plan', it.markdown))
      .join('<br clear="all" style="page-break-before:always">');
    const html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + SHEET_PRINT_CSS + '</style></head>' +
      '<body>' + body + '</body></html>';
    TM.download(filename || 'weekly-lesson-plans.doc', '\ufeff' + html, 'application/msword;charset=utf-8');
  }

  TM.md = render;
  TM.renderDoc = renderDoc;
  TM.parseWeeklyScheme = parseWeeklyScheme;
  TM.renderWeeklyScheme = renderWeeklyScheme;
  TM.printDoc = printDoc;
  TM.downloadWord = downloadWord;
  TM.downloadPdf = downloadPdf;
  TM.downloadMultiPdf = downloadMultiPdf;
  TM.downloadMultiWord = downloadMultiWord;
})();
