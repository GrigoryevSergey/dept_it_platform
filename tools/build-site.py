# -*- coding: utf-8 -*-
"""Сборка HTML-версии истории из Markdown-файлов docs/Часть_N.md.
Запуск из папки ИСТОРИЯ:  python tools/build-site.py
"""
import os, re, html, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, 'docs')
PARTS = [
    (1, 'Часть 1. Хаос, который достал', 'part1.html'),
    (2, 'Часть 2. Внутри платформы', 'part2.html'),
    (3, 'Часть 3. Надёжность и жизнь после рутины', 'part3.html'),
]

def esc(s):
    return html.escape(s, quote=True)

def inline(text):
    # protect inline code first
    codes = []
    def code_repl(m):
        codes.append(m.group(1))
        return f'\x00CODE{len(codes)-1}\x00'
    text = re.sub(r'`([^`]+)`', code_repl, text)
    text = esc(text)
    def clean_url(u):
        u = html.unescape(u).strip()
        return u.strip('<>')
    text = re.sub(r'!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)', lambda m: f'<img src="{clean_url(m.group(2))}" alt="{m.group(1)}" loading="lazy">', text)
    text = re.sub(r'\[([^\]]+)\]\((.+?)\)', lambda m: f'<a href="{clean_url(m.group(2))}">{m.group(1)}</a>', text)
    text = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', text, flags=re.S)
    text = re.sub(r'(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)', r'<em>\1</em>', text, flags=re.S)
    def code_back(m):
        return f'<code>{esc(codes[int(m.group(1))])}</code>'
    text = re.sub(r'\x00CODE(\d+)\x00', code_back, text)
    return text

def slug(text):
    t = re.sub(r'<[^>]+>', '', text)
    t = t.lower().strip()
    t = re.sub(r'[^\wа-яё]+', '-', t)
    return t.strip('-')[:80]

def is_table_sep(line):
    s = line.strip()
    return bool(re.match(r'^\|?[\s:|-]+\|?$', s)) and '-' in s

def parse_md(md, rewrite=True):
    md = md.replace('\r\n', '\n')
    if rewrite:
        md = md.replace('](../README.md)', '](index.html)')
        md = md.replace('](../screenshots/', '](screenshots/')
        md = md.replace('](../Когда_всё_надоело_', '](Когда_всё_надоело_')
    lines = md.split('\n')
    out = []
    i = 0
    while i < len(lines):
        line = lines[i]
        s = line.strip()
        if not s:
            i += 1; continue
        # code fence
        if s.startswith('```'):
            lang = s[3:].strip()
            buf = []; i += 1
            while i < len(lines) and not lines[i].strip().startswith('```'):
                buf.append(lines[i]); i += 1
            i += 1
            out.append(f'<pre><code class="lang-{esc(lang)}">{esc(chr(10).join(buf))}</code></pre>')
            continue
        # alert / blockquote
        if s.startswith('>'):
            buf = []
            while i < len(lines) and lines[i].strip().startswith('>'):
                buf.append(re.sub(r'^\s*>\s?', '', lines[i])); i += 1
            if buf and re.match(r'^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]', buf[0].strip()):
                kind = re.match(r'^\[!(\w+)\]', buf[0].strip()).group(1)
                title = buf[1].strip() if len(buf) > 1 else ''
                body = ' '.join(x.strip() for x in buf[2:] if x.strip())
                cls = {'NOTE':'note','TIP':'tip','IMPORTANT':'important','WARNING':'warning','CAUTION':'warning'}.get(kind,'note')
                icon = {'NOTE':'ℹ️','TIP':'💡','IMPORTANT':'❗','WARNING':'⚠️','CAUTION':'⚠️'}.get(kind,'ℹ️')
                label = {'NOTE':'Примечание','TIP':'Совет','IMPORTANT':'Важно','WARNING':'Внимание','CAUTION':'Осторожно'}.get(kind,'Примечание')
                title_html = inline(title) if title else label
                out.append(f'<div class="callout {cls}"><div class="callout-title">{icon} {title_html}</div><div class="callout-body">{inline(body)}</div></div>')
            else:
                out.append('<blockquote>' + '<br>'.join(inline(x) for x in buf) + '</blockquote>')
            continue
        # heading
        m = re.match(r'^(#{1,4})\s+(.*)$', s)
        if m:
            lvl = len(m.group(1)); txt = m.group(2).strip()
            out.append(f'<h{lvl} id="{slug(txt)}">{inline(txt)}</h{lvl}>')
            i += 1; continue
        # hr
        if re.match(r'^(-{3,}|\*{3,}|_{3,})$', s):
            out.append('<hr>'); i += 1; continue
        # standalone image (with optional caption)
        m = re.match(r'^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)$', s)
        if m:
            alt, src = m.group(1), m.group(2)
            cap = ''
            if i + 1 < len(lines) and re.match(r'^\*[^*].*\*$', lines[i+1].strip()):
                cap = lines[i+1].strip().strip('*'); i += 1
            fig = f'<figure><img src="{esc(src)}" alt="{esc(alt)}" loading="lazy">'
            if cap: fig += f'<figcaption>{inline(cap)}</figcaption>'
            fig += '</figure>'
            out.append(fig); i += 1; continue
        # table
        if '|' in s and i + 1 < len(lines) and is_table_sep(lines[i+1]):
            header = [c.strip() for c in s.strip().strip('|').split('|')]
            i += 2
            rows = []
            while i < len(lines) and '|' in lines[i] and lines[i].strip():
                rows.append([c.strip() for c in lines[i].strip().strip('|').split('|')]); i += 1
            th = ''.join(f'<th>{inline(c)}</th>' for c in header)
            trs = ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>' for r in rows)
            out.append(f'<div class="table-wrap"><table><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table></div>')
            continue
        # unordered list
        if re.match(r'^[-*]\s+', s):
            items = []
            while i < len(lines) and re.match(r'^\s*[-*]\s+', lines[i]):
                items.append(re.sub(r'^\s*[-*]\s+', '', lines[i]).strip()); i += 1
            out.append('<ul>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + '</ul>')
            continue
        # ordered list
        if re.match(r'^\d+\.\s+', s):
            items = []
            while i < len(lines) and re.match(r'^\s*\d+\.\s+', lines[i]):
                items.append(re.sub(r'^\s*\d+\.\s+', '', lines[i]).strip()); i += 1
            out.append('<ol>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + '</ol>')
            continue
        # paragraph
        buf = []
        while i < len(lines):
            cur = lines[i].strip()
            if not cur: break
            if cur.startswith('#') or cur.startswith('>') or cur.startswith('```') or cur.startswith('![') or cur in ('---','***','___'):
                break
            if re.match(r'^[-*]\s+', cur) or re.match(r'^\d+\.\s+', cur): break
            if '|' in cur and i + 1 < len(lines) and is_table_sep(lines[i+1]): break
            buf.append(cur); i += 1
        out.append('<p>' + inline(' '.join(buf)) + '</p>')
    return '\n'.join(out)

def page_nav(active):
    links = [('index.html','Главная','home'),('part1.html','Часть 1','part1'),('part2.html','Часть 2','part2'),('part3.html','Часть 3','part3'),('en.html','English','en')]
    return ''.join(f'<a class="nav-link{" active" if key==active else ""}" href="{href}">{label}</a>' for href,label,key in links)

def shell(title, body, active=''):
    return f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="История создания единого ИТ-портала: 22 портала, один вход, безопасность и автоматизация. Все данные в примерах вымышлены.">
<meta name="author" content="ИТ-специалист">
<link rel="icon" type="image/svg+xml" href="assets/platform-logo.svg">
<link rel="stylesheet" href="assets/story.css">
</head>
<body>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="index.html"><img src="assets/platform-logo.svg" alt="Логотип"><span>Когда всё надоело…</span></a>
    <nav class="site-nav">{page_nav(active)}</nav>
  </div>
</header>
<div class="wrap page-wrap">
{body}
</div>
<footer class="site-footer">
  <div class="wrap footer-inner">
    <span>© 2026 «Когда всё надоело…» · <a href="LICENSE">CC BY-NC-SA 4.0</a></span>
    <span>Данные в примерах смоделированные · <a href="README.md">README</a></span>
  </div>
</footer>
<!-- analytics: вставьте код Яндекс.Метрики или Plausible -->
</body>
</html>'''

def build():
    # copy/ensure css exists separately; here just pages
    for n, title, fname in PARTS:
        md = open(os.path.join(DOCS, f'Часть_{n}.md'), encoding='utf-8').read()
        body = f'<article class="story">\n{parse_md(md)}\n</article>'
        html_doc = shell(title + ' — Когда всё надоело…', body, active=f'part{n}')
        open(os.path.join(ROOT, fname), 'w', encoding='utf-8').write(html_doc)
        print('built', fname)
    # en page
    en_md = open(os.path.join(ROOT, 'README.en.md'), encoding='utf-8').read() if os.path.exists(os.path.join(ROOT,'README.en.md')) else '# When everything got on your nerves\n\nShort English summary will be here.'
    en_body = f'<article class="story en">\n{parse_md(en_md, rewrite=False)}\n</article>'
    open(os.path.join(ROOT,'en.html'),'w',encoding='utf-8').write(shell('English summary — When everything got on your nerves', en_body, active='en'))
    print('built en.html')

if __name__ == '__main__':
    build()
