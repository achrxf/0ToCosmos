#!/usr/bin/env python3
"""Builds the site: wraps every page body in src/ with the shared head, navigation and footer.

Usage:  python3 build.py
Each src/*.html starts with a header block:
    <!--
    title: Page title
    desc: One-line description for search engines
    ch: math            (chapter colour of the page)
    nav: math           (which nav link is current)
    script: js/math.js  (optional, page module)
    -->
The built pages land in the project root, ready for GitHub Pages.
"""
import pathlib, re, os, sys, json, hashlib

ROOT = pathlib.Path(__file__).parent
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT  # python3 build.py <folder> makes a CDN-based copy
CDN = OUT != ROOT
SRC = ROOT / 'src'

CHAPTERS = [  # key, file, title, one line
    ('math', 'math.html', 'Numbers', 'The language of everything'),
    ('motion', 'motion.html', 'Motion', 'Why things move and stop'),
    ('gravity', 'gravity.html', 'Gravity', 'The pull of everything'),
    ('light', 'light.html', 'Light & Time', 'The cosmic speed limit'),
    ('quantum', 'quantum.html', 'Quantum', 'The rules of the very small'),
    ('space', 'space.html', 'Space', 'Planets, stars and scale'),
    ('holes', 'holes.html', 'Black holes', 'Where space and time break'),
    ('galaxies', 'galaxies.html', 'Galaxies', 'And the dark universe'),
    ('theories', 'theories.html', 'Big theories', 'Strings and everything'),
]
NAV = [('sky', 'sky.html', 'Night sky'), ('lab', 'lab.html', 'Gravity lab'), ('scale', 'scale.html', 'Scale'), ('tonight', 'tonight.html', 'Tonight'), ('stories', 'stories.html', 'Stories')]
PLAY = [  # key, file, title, one line, colour
    ('sky', 'sky.html', 'Night sky', 'Every star you can see', '#ffb0cf'),
    ('fly', 'sky.html?fly=free', 'Fly free', 'An open universe to explore', '#ffb0cf'),
    ('lab', 'lab.html', 'Gravity lab', 'Build your own solar system', '#b9c8ff'),
    ('scale', 'scale.html', 'Scale of everything', 'From the smallest to it all', '#f3ea7a'),
    ('tonight', 'tonight.html', 'Tonight', 'What is up over your city', '#93f1f7'),
    ('passport', 'passport.html', 'Passport', 'Your stamps and progress', '#9ae187'),
]
MORE = [('stories', 'stories.html', 'Stories'), ('quiz', 'quiz.html', 'Quiz'), ('glossary', 'glossary.html', 'Glossary'), ('home', 'index.html', 'Home')]
CH_COL = {'math': '#f3ea7a', 'motion': '#fbb65c', 'gravity': '#b9c8ff', 'light': '#93f1f7', 'quantum': '#9ae187', 'space': '#ffb0cf',
          'holes': '#ff8a6b', 'galaxies': '#d4f07a', 'theories': '#e9d5b5',
          'lab': '#b9c8ff', 'scale': '#f3ea7a', 'tonight': '#93f1f7', 'passport': '#9ae187', 'stories': '#ffffff', 'glossary': '#ffffff', 'quiz': '#93f1f7', 'sky': '#ffb0cf'}

LOGO = '<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="5" fill="#000"/><ellipse cx="13" cy="13" rx="12" ry="5" fill="none" stroke="#000" stroke-width="2.6" transform="rotate(-28 13 13)"/></svg>'

HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="claude:search" content="A free learning website that teaches physics, maths and space from zero, with 3D scenes, live simulations, gentle maths, true stories, a quiz and a glossary. Bold colour chapters on black, a draggable galaxy and a live ray-traced black hole. Like an interactive science museum or a beginner physics course.">
<meta name="description" content="{desc}">
<meta name="theme-color" content="#000000">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%2393f1f7'/%3E%3Ccircle cx='16' cy='16' r='6' fill='%23000'/%3E%3Cellipse cx='16' cy='16' rx='13' ry='5.5' fill='none' stroke='%23000' stroke-width='2.6' transform='rotate(-28 16 16)'/%3E%3C/svg%3E">
<link rel="preload" href="fonts/red-hat-display-latin-900-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="img/icon-192.png">
<link rel="stylesheet" href="css/site.css?v={ver}">
{extra_css}
<script type="importmap">{{ "imports": {{ "three": "./lib/three.module.min.js", "three/addons/": "./lib/", "lenis": "./lib/lenis.mjs" }} }}</script>
</head>
<body data-ch="{ch}">
<a class="sr-only" href="#main">Skip to content</a>
'''


def nav_html(current):
    in_ch = any(k == current for k, *_ in CHAPTERS)
    links = [f'<li><button class="nav__chapters" aria-expanded="false" aria-controls="drawer"{" aria-current=\"page\"" if in_ch else ""}>Chapters <span class="caret" aria-hidden="true"></span></button></li>']
    for key, href, label in NAV:
        cur = ' aria-current="page"' if key == current else ''
        links.append(f'<li><a href="{href}" data-ch="{key}" style="--accent:{CH_COL[key]}"{cur}>{label}</a></li>')
    tiles = ''.join(f'<a href="{href}" class="dr__ch" style="--c:{CH_COL[k]}"{" aria-current=\"page\"" if k == current else ""}><span class="dr__t">{t}</span><span class="dr__d">{d}</span></a>' for k, href, t, d in CHAPTERS)
    play = ''.join(f'<a href="{href}" class="dr__ch dr__play" style="--c:{c}"{" aria-current=\"page\"" if k == current else ""}><span class="dr__t">{t}</span><span class="dr__d">{d}</span></a>' for k, href, t, d, c in PLAY)
    extra = ''.join(f'<a href="{href}" class="dr__x">{label}</a>' for key, href, label in MORE)
    find = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.8"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2.8"/></svg>'
    return f'''<header class="nav">
  <a class="nav__mark" href="index.html" aria-label="Zero to Cosmos, home">{LOGO}<span>Zero to cosmos</span></a>
  <ul class="nav__links">{''.join(links)}</ul>
  <button class="nav__find" data-search aria-label="Search the site">{find}</button>
  <div class="nav__action"><a class="btn btn--sm" href="quiz.html">Take the quiz</a></div>
  <button class="nav__menu" aria-expanded="false" aria-controls="drawer"><span></span>Menu</button>
</header>
<nav class="drawer" id="drawer" aria-label="All chapters and pages" data-lenis-prevent><p class="dr__h">Learn</p><div class="dr__grid">{tiles}</div><p class="dr__h">Explore</p><div class="dr__grid dr__grid--play">{play}</div><div class="dr__more">{extra}</div></nav>
'''


FOOT = '''<footer class="foot">
  <div class="foot__tiles">
    <div class="foot__tile foot__a">
      <h2>The chapters</h2>
      <ul>
        <li><a href="math.html">Numbers: the language of everything</a></li>
        <li><a href="motion.html">Motion: why things move</a></li>
        <li><a href="gravity.html">Gravity: the pull of everything</a></li>
        <li><a href="light.html">Light &amp; Time: the cosmic speed limit</a></li>
        <li><a href="quantum.html">Quantum: the very small</a></li>
        <li><a href="space.html">Space: the very big</a></li>
        <li><a href="holes.html">Black holes: where space breaks</a></li>
        <li><a href="galaxies.html">Galaxies and the dark universe</a></li>
        <li><a href="theories.html">The big theories</a></li>
      </ul>
    </div>
    <div class="foot__tile foot__b">
      <h2>Keep going</h2>
      <ul>
        <li><a href="sky.html">The night sky in 3D</a></li>
        <li><a href="sky.html?fly=free">Fly free through the universe</a></li>
        <li><a href="lab.html">The gravity lab</a></li>
        <li><a href="scale.html">The scale of everything</a></li>
        <li><a href="tonight.html">What is up tonight</a></li>
        <li><a href="passport.html">Your passport</a></li>
        <li><a href="stories.html">Stories worth retelling</a></li>
        <li><a href="quiz.html">The quiz</a></li>
        <li><a href="glossary.html">Every word explained</a></li>
        <li><a href="index.html#how">How this site works</a></li>
      </ul>
    </div>
    <div class="foot__tile foot__c">
      <h2>About</h2>
      <p>A free, open learning site for curious people who start from zero. No sign-up, nothing to install, and it works offline once you have visited: your progress stays on your own device.</p>
      <p class="foot__small">Every scene is drawn live in your browser. Planet and Moon maps by Solar System Scope (CC BY 4.0); galaxy and black hole disc images rendered in Blender. Facts checked against standard physics and astronomy references; if you spot a mistake, open an issue on GitHub.</p>
    </div>
    <div class="foot__name" aria-hidden="true"><b>Zero to cosmos</b></div>
  </div>
</footer>
'''


VER = hashlib.sha1(b''.join(p.read_bytes() for p in sorted((ROOT / 'css').glob('*.css')))).hexdigest()[:8]
strip = lambda h: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', h)).replace('&amp;', '&').strip()


def search_index():
    """Collects every page and lesson into js/search-data.js, which the search box reads."""
    out = [['Page', t, d, f] for _, f, t, d in CHAPTERS] + [['Page', t, d, f] for _, f, t, d, _ in PLAY]
    out += [['Page', 'Stories', 'True stories worth retelling', 'stories.html'], ['Page', 'Quiz', 'Test yourself', 'quiz.html'], ['Page', 'Glossary', 'Every word explained', 'glossary.html']]
    for key, f, *_ in CHAPTERS:
        for sec in re.finditer(r'<section class="lesson[^"]*" id="([^"]+)".*?</section>', (SRC / f).read_text(encoding='utf-8'), re.S):
            h, big = re.search(r'<h2[^>]*>(.*?)</h2>', sec[0], re.S), re.search(r'<p class="big-idea">(.*?)</p>', sec[0], re.S)
            if h: out.append(['Lesson', strip(h[1]), strip(big[1]) if big else '', f'{f}#{sec[1]}'])
    (OUT / 'js' / 'search-data.js').write_text('// Generated by build.py from src/. Do not edit.\nexport const INDEX = ' + json.dumps(out, ensure_ascii=False, indent=0) + ';\n', encoding='utf-8')


def worker():
    """Fills in the list of files the offline copy keeps."""
    t = (ROOT / 'tools' / 'sw-template.js').read_text(encoding='utf-8')
    files = sorted(p.name for p in SRC.glob('*.html')) + [str(p.relative_to(ROOT)) for d in ('css', 'js', 'fonts', 'lib') for p in sorted((ROOT / d).rglob('*')) if p.is_file()]
    assets = hashlib.sha1(b''.join(p.read_bytes() for d in ('img', 'fonts', 'lib') for p in sorted((ROOT / d).rglob('*')) if p.is_file())).hexdigest()[:8]
    (ROOT / 'sw.js').write_text(t.replace('/*FILES*/[]', json.dumps(files)).replace('cosmos-v1', 'cosmos-' + assets), encoding='utf-8')


def build():
    search_index()
    if not CDN: worker()
    for src in sorted(SRC.glob('*.html')):
        text = src.read_text(encoding='utf-8')
        m = re.match(r'\s*<!--(.*?)-->', text, re.S)
        meta = {}
        for line in m.group(1).strip().splitlines():
            k, _, v = line.partition(':')
            meta.setdefault(k.strip(), []).append(v.strip())
        body = text[m.end():]
        g = lambda k, d='': meta.get(k, [d])[0]
        extra_css = '\n'.join(f'<link rel="stylesheet" href="{c}?v={VER}">' for c in meta.get('css', []))
        scripts = '\n'.join(f'<script type="module" src="{s}"></script>' for s in meta.get('script', []))
        html = HEAD.format(title=g('title'), desc=g('desc'), ch=g('ch', 'light'), extra_css=extra_css, ver=VER)
        html += nav_html(g('nav'))
        html += '<main id="main">\n' + body.strip() + '\n</main>\n'
        html += FOOT
        html += '<script type="module" src="js/site.js"></script>\n<script type="module" src="js/fx.js"></script>\n' + scripts + '\n</body>\n</html>\n'
        if CDN:
            html = html.replace('<link rel="preload" href="fonts/red-hat-display-latin-900-normal.woff2" as="font" type="font/woff2" crossorigin>',
                '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@900&family=Red+Hat+Text:wght@400;500;700&display=swap" rel="stylesheet">')
            html = html.replace('"three": "./lib/three.module.min.js", "three/addons/": "./lib/", "lenis": "./lib/lenis.mjs"', '"three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js", "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/", "lenis": "https://cdn.jsdelivr.net/npm/lenis@1.3.31/dist/lenis.mjs"')
        (OUT / src.name).write_text(html, encoding='utf-8')
        print('built', src.name)


if __name__ == '__main__':
    build()
