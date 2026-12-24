// 產生整個網站到 dist/。不需要安裝任何套件：node build.mjs
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'

const site = {
  name: '陳宏育 Bamu',
  email: 'a892842486@gmail.com',
  github: 'https://github.com/a892842486',
  discord: 'https://discord.com/invite/WNFuXQ3EfV',
}
const works = JSON.parse(readFileSync('content/works.json', 'utf8'))
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// ── 讀取筆記 ────────────────────────────────
const dir = 'content/reading/'
const notes = readdirSync(dir).filter(f => f.endsWith('.md')).map(file => {
  const raw = readFileSync(dir + file, 'utf8').replace(/\r\n/g, '\n')
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!m) throw new Error(`${file} 開頭少了 --- 設定區`)
  const meta = Object.fromEntries(m[1].split('\n').filter(Boolean).map(l => {
    const i = l.indexOf(':')
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
  }))
  if (!meta.title || !/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) throw new Error(`${file} 需要 title 和 date（例如 2026-01-31）`)
  const images = (meta.images || '').split(',').map(s => s.trim()).filter(Boolean)
  for (const i of images) if (!existsSync(dir + 'images/' + i)) throw new Error(`${file} 找不到圖片 ${i}`)
  const cover = images[0] && (existsSync(dir + 'images/thumbs/' + images[0]) ? 'thumbs/' : '') + images[0]
  return { slug: file.slice(0, -3), title: meta.title, date: meta.date, featured: Number(meta.featured) || 0, draft: meta.draft === 'true', images, cover, body: m[2].trim() }
}).filter(n => !n.draft).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug < b.slug ? 1 : -1))

const showDate = d => { const [y, m, day] = d.split('-').map(Number); return `${y} 年 ${m} 月 ${day} 日` }

// 筆記多半是逐行寫的重點，所以保留原本的換行。支援 ## 標題、**粗體**、[連結](網址)。
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')
const render = body => body.split(/\n\s*\n+/).map(b => {
  const h = b.match(/^(#{1,4}) +(.+)$/)
  if (h) return `<h2>${inline(h[2])}</h2>`
  return `<p>${b.replace(/^\n+|\s+$/g, '').split('\n').map(l =>
    /^\s*p\s?\.?\s?\d+([~\-、, ]+p?\d+)*\s*$/i.test(l) ? `<span class="page">${esc(l.trim())}</span>` : inline(l)).join('<br>')}</p>`
}).join('\n')

// ── 版型 ────────────────────────────────────
const icon = {
  left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5 7 7-7 7"/></svg>',
  moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.500 10.500z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.500"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300 19 19M5 19l1.700-1.700M17.300 6.700 19 5"/></svg>',
}
const page = ({ title, desc, root = '', body, scripts = '', here = '' }) => `<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="claude:search" content="${esc(desc)}">
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<link rel="icon" href="${root}img/favicon.svg" type="image/svg+xml">
<script>try{const t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch{}</script>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Chiron+GoRound+TC:wght@400;700;800&display=swap">
<link rel="stylesheet" href="${root}style.css">
</head>
<body${here ? '' : ' class="home"'}>
<a class="skip" href="#main">跳到內容</a>
<header class="top wrap">
  <a class="me" href="${root}index.html"><img src="${root}img/favicon.svg" alt="" width="30" height="30">${esc(site.name)}</a>
  <nav aria-label="主選單">
    <a href="${root}index.html#works">作品</a>
    <a href="${root}index.html#path">歷程</a>
    <a href="${here === 'reading' ? root + 'reading.html" aria-current="page' : 'index.html#reading'}">閱讀</a>
    <a href="#contact">聯絡</a>
    <button id="theme" type="button" aria-label="切換深色或淺色模式">${icon.moon}${icon.sun}</button>
  </nav>
</header>
<main id="main">
${body}
</main>
<footer id="contact">
  <div class="grass" aria-hidden="true"></div>
  <div class="wrap"><p class="bye"><b>陳宏育 Bamu</b>後端、前端、全端工程師</p><div class="letter">
    <h2>聯絡我</h2>
    <div class="mail"><a href="mailto:${site.email}">${site.email}</a><button id="copy" type="button" data-copy="${site.email}">複製</button></div>
    <p><a href="${site.github}">github.com/a892842486</a></p>
    <div class="stamp" aria-hidden="true"><svg viewBox="0 0 20 24" shape-rendering="crispEdges"><path fill="#9cd3ea" d="M0 0h20v24H0z"/><path fill="#7fb064" d="M0 19h20v5H0z"/><path fill="#f2d9bd" d="M5 3h3v7H5zM12 3h3v7h-3zM4 9h12v11H4z"/><path fill="#d89991" d="M6 4h1v5H6zM13 4h1v5h-1z"/><path fill="#fff0db" d="M5 12h10v7H5z"/><path fill="#45364c" d="M6 12h2v2H6zM12 12h2v2h-2z"/><path fill="#d88f8c" d="M9 15h2v1H9z"/></svg><b></b></div>
  </div></div>
</footer>
<div class="corner" hidden>
  ${here ? '' : `<button class="music" type="button" hidden>關掉音樂</button>`}
  <button id="totop" type="button" aria-label="回到最上面" title="回到最上面"><svg viewBox="0 0 26 28" width="78" height="84" shape-rendering="crispEdges" aria-hidden="true"><g class="peek"><path fill="#f2d9bd" d="M7 1h4v9H7zM14 1h4v9h-4zM5 8h15v12H5z"/><path fill="#d89991" d="M8 3h2v6H8zM15 3h2v6h-2z"/><path fill="#45364c" d="M8 10h2v2H8zM15 10h2v2h-2z"/></g><path fill="#5b6374" d="M7 13h12v1h3v2h2v3h1v8H1v-8h1v-3h2v-2h3z"/><path fill="#747d8f" d="M7 13h12v1h2v2h2v3h1v6H3v-1H2v-5h1v-3h2v-2h2z"/><path fill="#969fae" d="M8 13h7v1H8zM5 15h3v1H5zM3 18h2v1H3z"/><path fill="#7da25f" d="M17 13h3v1h2v2h-3v-1h-2zM1 25h5v2H1zM21 26h4v1h-4z"/><path fill="#fff8e6" d="M12 16h2v1h1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v5h-2v-5h-1v1h-1v1H8v-2h1v-1h1v-1h1v-1h1z"/></svg></button>
</div>
<script src="${root}site.js"></script>
${scripts}
</body>
</html>
`

const pic = w => w.imageDark
  ? `<img class="lite" src="${w.image}" alt="${esc(w.alt)}" width="1280" height="800" loading="lazy"><img class="dark" src="${w.imageDark}" alt="${esc(w.alt)}" width="1280" height="800" loading="lazy">`
  : `<img src="${w.image}" alt="${esc(w.alt)}" width="1280" height="800" loading="lazy">`

// 圖片或示範影片，點了直接開作品
const shot = w => `<div class="shot">
    <a href="${w.url}"${w.video && w.url === w.github ? ' data-zoom' : ''} aria-label="${esc(w.name)}：${esc(w.open)}">${w.video
      ? `<video src="${w.video}" poster="${w.image}" width="1280" height="800" muted loop playsinline preload="none" aria-label="${esc(w.alt)}"></video>` : pic(w)}</a>
    <div class="ctl">${w.video ? '<button class="play" type="button">播放示範</button>' : ''}<button class="zoom" type="button" data-name="${esc(w.name)}">放大看</button></div>
  </div>`

// 作品區：主舞台一次放一件，上面的選單切換
const all = [...works.main, ...works.small]
const newest = all.reduce((a, b) => b.date > a.date ? b : a)
const work = w => `<article class="work" id="${w.id}" style="--c:${w.color}" aria-labelledby="tab-${w.id}">
  ${shot(w)}
  <div class="text">
    <p class="kind">${esc(w.kind)}</p>
    <h3>${esc(w.name)}</h3>
    <p class="line">${esc(w.line)}</p>
    ${w.points ? `<ul>${w.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
    <p class="how"><b>怎麼做的</b>${esc(w.how)}</p>
    ${w.tags ? `<p class="tags">${w.tags.map(t => `<span>${esc(t)}</span>`).join('')}</p>` : ''}
    ${w.docs ? `<p class="docs"><b>開發筆記</b>${w.docs.map(d => `<a href="${d.url}">${esc(d.label)}</a>`).join('')}</p>` : ''}
    <p class="go">${w.url !== w.github ? `<a class="btn" href="${w.url}">${esc(w.open)}</a>` : ''}<a class="btn ghost" href="${w.github}">GitHub</a>${w.extra ? `<a class="more" href="${w.extra.url}">${esc(w.extra.label)}</a>` : ''}</p>
    ${w.note ? `<p class="note">${esc(w.note)}</p>` : ''}
  </div>
</article>`
const tab = w => `<button class="tab" type="button" id="tab-${w.id}" aria-controls="${w.id}" style="--c:${w.color}">
  <span class="thumb"><img src="${w.image}" alt="" width="320" height="200" loading="lazy">${w === newest ? '<i>最新</i>' : ''}</span>
  <b>${esc(w.name)}</b><small>${esc(w.kind)}</small></button>`
const step = t => { const w = all.find(w => w.name === t.name), url = t.url || (w && '#' + w.id); return url ? `<a href="${url}">${esc(t.name)}</a>` : esc(t.name) }

const book = (n, root = '') => `<a class="book" href="${root}reading/${n.slug}.html" data-t="${esc(n.title.toLowerCase())}" data-y="${n.date.slice(0, 4)}">
  <span class="cover">${n.cover ? `<img src="${root}reading/images/${n.cover}" alt="" loading="lazy">` : ''}</span>
  <b>${esc(n.title)}</b><time datetime="${n.date}">${showDate(n.date)}</time></a>`

const home = page({
  title: site.name,
  desc: '陳宏育（Bamu）的個人作品集。amiibo 購物網站、日常手帖、Chrome 擴充功能、日文練習網站，以及閱讀筆記，都可以直接打開試用。',
  body: `
<section class="hero" aria-label="自我介紹">
  <canvas id="scene" aria-hidden="true"></canvas>
  <div class="wrap">
    <div class="say">
      <h1>陳宏育 Bamu</h1>
      <p class="role">網站與應用程式開發<span>Ruby on Rails、React、TypeScript</span></p>
      <p>從手寫的 Rails 電商網站，到跨平台 App 和 Chrome 擴充功能，大多能直接打開試用。</p>
      <p class="go"><a class="btn" href="#works">看作品</a><a class="btn ghost" href="${site.github}">GitHub</a></p>
    </div>
  </div>
  <div id="stars">${works.main.map(w => `<a href="#${w.id}"><span>${esc(w.star)}</span></a>`).join('')}</div>
  <button id="door" type="button" hidden>E 開門</button>
  <p id="keys" hidden><kbd>←</kbd><kbd>→</kbd>移動小兔<kbd>↑</kbd>跳</p>
  <p id="taps" hidden>點一下跳，按住滑動走路</p>
  <div class="tools"><button class="music" data-text="1" type="button">音樂 關</button><button id="fx" type="button">音效 開</button><button id="replay" type="button">停止動畫</button></div>
</section>

<div class="edge soil" data-scene="soil" aria-hidden="true"></div>
<section class="wrap" id="works">
  <div class="head"><h2>作品</h2><p class="turn" hidden><button id="prev" type="button" aria-label="上一件作品">${icon.left}</button><span id="nth" role="status"></span><button id="next" type="button" aria-label="下一件作品">${icon.right}</button></p></div>
  <div class="pick" role="group" aria-label="選擇作品" hidden>${all.map(tab).join('\n')}</div>
  <div class="stage">${all.map(work).join('\n')}</div>
  <dialog id="big" aria-labelledby="bigname"><div class="bar"><b id="bigname"></b><button id="bigclose" type="button">關閉</button></div><video controls muted loop playsinline preload="none"></video><img alt="" hidden></dialog>
</section>

<div class="edge" data-scene="trip" aria-hidden="true"></div>
<section class="band" id="path">
  <div class="wrap">
    <h2>從手寫 Rails 到用 AI 開發</h2>
    <ol class="path">${works.timeline.map(t => `<li><time>${esc(t.date)}</time><b>${step(t)}</b><span>${esc(t.text)}</span></li>`).join('')}</ol>
    <p class="note">日期是各專案在 GitHub 的第一次提交。</p>
  </div>
</section>

<div class="edge" data-scene="garden" aria-hidden="true"></div>
<section class="wrap about" id="about">
  <div class="hi"><img class="lite" src="img/hi.webp" alt="插畫：坐在筆電前揮手打招呼的人" width="760" height="633" loading="lazy"><img class="dark" src="img/hi-dark.webp" alt="插畫：坐在筆電前揮手打招呼的人" width="760" height="633" loading="lazy"></div>
  <div>
    <h2>關於我</h2>
    <p>義守大學材料系畢業，之後自學程式。先用 Ruby on Rails 手寫打底，現在主要用 Claude 和 Codex 開發，自己負責規劃、測試和除錯。</p>
    <dl>
      <dt>職務方向</dt><dd>後端、前端、全端工程師</dd>
      <dt>語言</dt><dd>Ruby、JavaScript、TypeScript、Python</dd>
      <dt>框架</dt><dd>Ruby on Rails、React、Tailwind CSS、Tauri</dd>
      <dt>AI 工具</dt><dd>Claude、Codex、ChatGPT</dd>
      <dt>社群</dt><dd>和夥伴經營 <a href="${site.discord}">Guild Wars 2 Discord 社群</a>約五年，1,600 人，寫了大量中文攻略與資料整理</dd>
      <dt>習慣</dt><dd>跑步九年，每天起床拉筋後會打坐幾個呼吸</dd>
    </dl>
  </div>
</section>

<div class="edge" data-scene="books" aria-hidden="true"></div>
<section class="band" id="reading">
  <div class="wrap">
    <div class="head"><h2>閱讀筆記</h2><a class="more" href="reading.html">全部 ${notes.length} 篇</a></div>
    <div class="books six">${notes.filter(n => n.featured).sort((a, b) => a.featured - b.featured).slice(0, 6).map(n => book(n)).join('')}</div>
  </div>
</section>
<div class="edge" data-scene="mail" data-ground=".grass" aria-hidden="true"></div>`,
  scripts: '<script src="sound.js"></script><script src="lane.js"></script><script src="hero.js"></script><script src="edges.js"></script><script src="post.js"></script><script src="road.js"></script>',
})

const years = [...new Set(notes.map(n => n.date.slice(0, 4)))]
const list = page({
  title: '閱讀筆記｜' + site.name, here: 'reading',
  desc: `陳宏育（Bamu）的 ${notes.length} 篇閱讀筆記，可以用書名、內文或年份搜尋。`,
  body: `<section class="wrap reading">
  <h1>閱讀筆記</h1>
  <div class="find"><input id="q" type="search" placeholder="搜尋書名或內容" aria-label="搜尋書名或內容" autocomplete="off">
  <div class="years" role="group" aria-label="年份"><button type="button" aria-pressed="true" data-y="">全部</button>${years.map(y => `<button type="button" aria-pressed="false" data-y="${y}">${y}</button>`).join('')}</div></div>
  <p id="count" role="status">${notes.length} 篇</p>
  <div class="books" id="books">${notes.map(n => book(n)).join('')}</div>
</section>`,
  scripts: '<script src="reading-index.js"></script><script src="reading.js"></script>',
})

const note = (n, i) => page({
  title: n.title + '｜閱讀筆記', root: '../', here: 'reading',
  desc: `《${n.title}》閱讀筆記，${showDate(n.date)}。`,
  body: `<article class="wrap note-page">
  <p><a class="more" href="../reading.html">回到所有筆記</a></p>
  <h1>${esc(n.title)}</h1>
  <time datetime="${n.date}">${showDate(n.date)}</time>
  ${n.images.length ? `<div class="pics${n.images.length > 1 ? ' many' : ''}" tabindex="0" role="group" aria-label="書籍與筆記圖片">${n.images.map((s, k) => `<a href="images/${s}"><img src="images/${s}" alt="${esc(n.title)}，圖 ${k + 1}"${k ? ' loading="lazy"' : ''}></a>`).join('')}</div>` : ''}
  <div class="body">${render(n.body)}</div>
  <nav class="near" aria-label="其他筆記">${[[notes[i + 1], '較早'], [notes[i - 1], '較新']].map(([o, l]) => o ? `<a href="${o.slug}.html"><small>${l}</small>${esc(o.title)}</a>` : '<span></span>').join('')}</nav>
</article>`,
})

// ── 輸出 ────────────────────────────────────
rmSync('dist', { recursive: true, force: true })
mkdirSync('dist/reading', { recursive: true })
cpSync('static', 'dist', { recursive: true })
cpSync(dir + 'images', 'dist/reading/images', { recursive: true })
for (const f of ['style.css', 'site.js', 'sound.js', 'lane.js', 'hero.js', 'edges.js', 'post.js', 'road.js', 'reading.js']) cpSync('src/' + f, 'dist/' + f)
writeFileSync('dist/reading-index.js', 'window.NOTES=' + JSON.stringify(notes.map(n => n.body.replace(/\s+/g, ' ').toLowerCase())).replace(/</g, '\\u003c'))
// 在 css 和 js 的網址加上內容代碼，檔案一改網址就變，瀏覽器不會拿到舊檔
const stamp = html => html.replace(/(?<=(?:src|href)="(?:\.\.\/)?)((?:img\/)?[\w-]+\.(?:js|css|webp))(?=")/g, f => f + '?v=' + createHash('sha256').update(readFileSync('dist/' + f)).digest('hex').slice(0, 8))
writeFileSync('dist/index.html', stamp(home))
writeFileSync('dist/reading.html', stamp(list))
notes.forEach((n, i) => writeFileSync(`dist/reading/${n.slug}.html`, stamp(note(n, i))))
console.log(`完成：首頁、閱讀頁、${notes.length} 篇筆記 → dist/`)
