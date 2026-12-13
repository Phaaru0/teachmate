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

  function printDoc(title, markdown) {
    const w = window.open('', '_blank');
    if (!w) { alert('Allow pop-ups to print this document.'); return; }
    const css = [
      '@page{margin:16mm}',
      'body{font-family:Georgia,"Times New Roman",serif;font-size:11.5pt;line-height:1.55;color:#111;margin:0}',
      'h1{font-size:19pt;margin:0 0 6pt;line-height:1.25}',
      'h2{font-size:14pt;margin:18pt 0 6pt;border-bottom:1px solid #ddd;padding-bottom:3pt;page-break-after:avoid}',
      'h3{font-size:12pt;margin:13pt 0 4pt;page-break-after:avoid}',
      'p{margin:0 0 8pt}',
      'ul,ol{margin:0 0 8pt 18pt;padding:0}',
      'li{margin:0 0 3pt}',
      'hr{border:0;border-top:1px solid #ccc;margin:14pt 0}',
      'table{border-collapse:collapse;width:100%;font-size:9.5pt;margin:8pt 0;font-family:Arial,Helvetica,sans-serif}',
      'th,td{border:1px solid #999;padding:4pt 6pt;vertical-align:top;text-align:left}',
      'th{background:#f0eee8}',
      'code{background:#f4f4f4;padding:0 2pt;border-radius:2pt}',
      'blockquote{border-left:3pt solid #c9c4b8;margin:8pt 0;padding-left:8pt;color:#444}',
      '.tbl{overflow:visible}'
    ].join('');
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title) +
      '</title><style>' + css + '</style></head><body>' + render(markdown) + '</body></html>');
    w.document.close();
    w.focus();
    setTimeout(() => { try { w.print(); } catch (e) {} }, 350);
  }

  TM.md = render;
  TM.printDoc = printDoc;
})();
