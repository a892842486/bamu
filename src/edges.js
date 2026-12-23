// 區塊之間的像素風景：小兔跟著捲動往前走，不捲就不動，也不耗電。
{
  const U = 3, H = 34, GY = 28 // 一格 3px；風景高 34 格，地面在第 28 格
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), sysDark = matchMedia('(prefers-color-scheme: dark)')
  const night = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : sysDark.matches
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
  const hash = i => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s) }
  const r = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
  const bgOf = el => { const b = getComputedStyle(el).backgroundColor; return /, 0\)$|transparent/.test(b) ? getComputedStyle(document.body).backgroundColor : b }
  const P = {
    d: { turf: '#9cc87a', turf2: '#7fb064', soil: '#c49a72', soil2: '#ab805b', stone: '#e0c7a6', leaf: '#5f9a72', leaf2: '#78b184', trunk: '#7d5a4c', wood: '#a97a58', wood2: '#8a6046', tuft: '#7fae66', bloom: '#e8895f', pale: '#ffffff', star: '#ffd24a' },
    n: { turf: '#486a58', turf2: '#3a5748', soil: '#3d3a48', soil2: '#302e3d', stone: '#5a5768', leaf: '#35594f', leaf2: '#446d5d', trunk: '#5c4744', wood: '#8a6650', wood2: '#6b4d40', tuft: '#4f7561', bloom: '#f0a878', pale: '#f3ecd9', star: '#ffecaa' },
  }

  function rabbit(c, x, y, step, dir, walking, letter) {
    const hop = walking ? Math.round(Math.abs(Math.sin(step)) * 3) : 0, f = walking ? Math.round(Math.sin(step) * 2) : 0, top = y - hop
    r(c, x - 1, y, 17, 1, 'rgba(20,40,40,.25)')
    const part = (ox, oy, w, h, col) => r(c, dir > 0 ? x + ox : x + 15 - ox - w, top + oy, w, h, col)
    const s = '#f2d9bd', k = '#d89991'
    part(2, hop > 1 ? -21 : -22, 4, 9, s); part(9, -23, 4, 10, s); part(3, -20, 2, 6, k); part(10, -21, 2, 6, k)
    part(0, -14, 15, 13, s); part(2, -11, 12, 9, '#fff0db'); part(9, -10, 2, 3, '#45364c'); part(13, -7, 2, 2, '#d88f8c'); part(-2, -6, 3, 4, '#fff')
    part(2 + f, -2, 4, 2, s); part(9 - f, -2, 4, 2, s)
    if (letter) { part(13, -6, 9, 6, '#b98a5e'); part(14, -5, 7, 4, '#fffaf0'); part(17, -4, 1, 2, '#d0493a') }
  }
  function tree(c, x, y, s, p) {
    r(c, x - 1, y - 4, 3, 5, p.trunk)
    for (let i = 0; i < s; i++) { const w = 4 + i * 2; r(c, x - w / 2, y - 4 - (s - i) * 3, w, 3, i % 3 === 2 ? p.leaf2 : p.leaf) }
  }
  const flower = (c, x, y, col, p) => { r(c, x + 1, y - 3, 1, 4, p.leaf); r(c, x, y - 5, 3, 3, col); r(c, x + 1, y - 4, 1, 1, p.star) }
  function books(c, x, y, list) {
    list.forEach(([dx, w, col], i) => { const t = y - (i + 1) * 4; r(c, x + dx, t, w, 4, col); r(c, x + dx + w - 3, t + 1, 3, 2, '#fff8e6'); r(c, x + dx + 2, t, 1, 4, 'rgba(255,255,255,.35)') })
  }

  // 每個交界：back 畫不動的東西，from、to 是小兔走的範圍（佔寬度的比例），gap 讓小兔在窄螢幕不會撞到東西，live 畫會變的東西
  const SCENES = {
    trip: { from: .04, to: .56, gap: W => W * .66 - 28,
      back(c, W, p) {
        const x = Math.round(W * .66)
        r(c, x, GY - 15, 2, 16, p.wood2); r(c, x - 7, GY - 17, 16, 7, p.wood); r(c, x + 9, GY - 16, 1, 5, p.wood); r(c, x + 10, GY - 15, 1, 3, p.wood)
        r(c, x - 4, GY - 14, 8, 1, p.pale); r(c, x + 2, GY - 15, 1, 3, p.pale)
        for (const [f, s] of W < 200 ? [[.86, 4], [.97, 6]] : [[.76, 4], [.83, 6], [.9, 5], [.97, 6]]) tree(c, W * f, GY, s, p)
        flower(c, W * .2, GY, p.bloom, p); flower(c, W * .47, GY, p.pale, p)
      } },
    garden: { from: .9, to: .34,
      back(c, W, p) {
        const a = Math.round(W * .06), n = Math.max(4, Math.floor(W * .22 / 8))
        r(c, a, GY - 8, n * 8 - 5, 2, p.wood); r(c, a, GY - 4, n * 8 - 5, 2, p.wood)
        for (let i = 0; i < n; i++) { r(c, a + i * 8, GY - 11, 3, 12, p.wood); r(c, a + i * 8 + 1, GY - 12, 1, 1, p.wood); r(c, a + i * 8 + 2, GY - 11, 1, 12, p.wood2) }
        for (let i = 0; i < W / 26; i++) flower(c, W * .3 + i * 19 + hash(i) * 9, GY, [p.bloom, p.pale, p.star][i % 3], p)
        tree(c, W * .95, GY, 6, p)
      },
      live(c, W, p, k) { // 蝴蝶跟在旁邊飛
        const x = W * (.5 - .28 * k), y = 9 + Math.sin(k * 14) * 4, o = Math.sin(k * 60) > 0 ? 3 : 2
        r(c, x - o, y - 1, o, 3, '#e8895f'); r(c, x + 1, y - 1, o, 3, '#e8895f'); r(c, x, y - 1, 1, 4, '#45364c')
      } },
    books: { from: .02, to: .5,
      back(c, W, p) {
        const x = Math.round(W * .66)
        books(c, x, GY + 1, [[0, 26, '#a24f55'], [2, 22, '#4f7ea3'], [-1, 24, '#d9a441'], [3, 19, '#5d9c59']])
        r(c, x + 9, GY - 18, 7, 3, '#fff8e6'); r(c, x + 17, GY - 18, 7, 3, '#fff8e6'); r(c, x + 16, GY - 17, 1, 3, '#b98a5e'); r(c, x + 10, GY - 17, 5, 1, '#c9bda5'); r(c, x + 18, GY - 17, 5, 1, '#c9bda5')
        if (W > 200) { books(c, x + 36, GY + 1, [[0, 20, '#5b6ee1'], [1, 18, '#e8895f']]); tree(c, W * .93, GY, 6, p) }
        flower(c, W * .16, GY, p.pale, p); flower(c, W * .4, GY, p.bloom, p)
      } },
    mail: { from: .06, to: .6, letter: true,
      back(c, W, p) {
        const x = Math.round(W * .6) + 26
        r(c, x + 6, GY - 8, 3, 9, p.wood2); r(c, x, GY - 18, 16, 11, '#d0493a'); r(c, x + 1, GY - 19, 14, 1, '#d0493a'); r(c, x + 13, GY - 18, 3, 11, '#a83a31'); r(c, x + 2, GY - 14, 7, 2, '#5c2a2a')
        if (W > 200) for (const [f, s] of [[.88, 5], [.95, 6]]) tree(c, W * f, GY, s, p)
        flower(c, W * .3, GY, p.bloom, p); flower(c, W * .47, GY, p.pale, p)
      },
      live(c, W, p, k) { // 信寄出去，旗子就舉起來
        const x = Math.round(W * .6) + 26
        if (k < 1) { r(c, x + 9, GY - 16, 5, 2, p.star) } else {
          r(c, x + 12, GY - 25, 2, 9, p.star); r(c, x + 14, GY - 25, 4, 3, p.star)
          for (const [a, b] of [[-5, -23], [3, -26], [22, -21]]) { r(c, x + a, GY + b, 3, 1, p.star); r(c, x + a + 1, GY + b - 1, 1, 3, p.star) }
        }
      } },
  }

  const edges = [...document.querySelectorAll('.edge')].map(el => {
    const cv = el.appendChild(document.createElement('canvas')), g = cv.getContext('2d'), name = el.dataset.scene, sc = SCENES[name]
    const e = { el, last: -1, dir: 1 }
    const next = el.nextElementSibling || el.closest('main').nextElementSibling
    let W, back
    e.paint = () => {
      const p = night() ? P.n : P.d, h = sc ? H : 15
      W = Math.ceil(el.clientWidth / U); back = document.createElement('canvas')
      cv.width = back.width = W; cv.height = back.height = h; cv.style.width = W * U + 'px'; cv.style.height = h * U + 'px'
      const c = back.getContext('2d')
      if (!sc) { // 草地下面的泥土：埋著紅蘿蔔和小石頭
        for (let x = 0; x < W; x++) {
          const d = 8 + Math.round(2 * Math.sin(x / 13) + 1.5 * Math.sin(x / 5 + 2)) + (hash(Math.floor(x / 2)) > .7 ? 1 : 0)
          r(c, x, 0, 1, d, p.soil); r(c, x, d - 2, 1, 2, p.soil2); r(c, x, 0, 1, 2 + Math.floor(hash(Math.floor(x / 3) + 50) * 3), p.turf); r(c, x, 0, 1, 1, p.turf2)
        }
        for (let i = 0; i < W / 23; i++) {
          const x = 8 + i * 23 + hash(i + 9) * 11
          if (i % 3 === 1) { r(c, x, 2, 5, 3, '#f08a4b'); r(c, x + 1, 5, 3, 3, '#f08a4b'); r(c, x + 2, 8, 1, 3, '#d9713a'); r(c, x + 3, 3, 2, 1, '#d9713a'); r(c, x + 1, 0, 1, 2, p.leaf); r(c, x + 3, 0, 1, 2, p.leaf) }
          else { r(c, x, 5, 3, 2, p.stone); if (i % 2) r(c, x + 7, 4, 2, 1, p.stone) }
        }
        g.drawImage(back, 0, 0); return
      }
      const ground = el.dataset.ground ? getComputedStyle(document.querySelector(el.dataset.ground)).backgroundColor : bgOf(next)
      el.style.backgroundColor = bgOf(el.previousElementSibling)
      sc.back(c, W, p)
      for (let x = 0; x < W; x++) r(c, x, GY + (hash(Math.floor(x / 4) + name.length * 40) > .55 ? 0 : 1), 1, H, ground)
      for (let i = 0; i < W / 11; i++) { const x = hash(i + 300 + name.length) * W; r(c, x, GY, 3, 1, p.tuft); r(c, x + 1, GY - 1, 1, 1, p.tuft) }
      e.last = -1; e.draw()
    }
    e.draw = () => {
      if (!sc) return
      const vh = innerHeight, y = el.getBoundingClientRect().top + scrollY, max = document.documentElement.scrollHeight - vh
      const s1 = Math.min(y - vh * .35, max - 8), s0 = Math.min(y - vh * .92, s1 - 120)
      const k = calm.matches ? 1 : clamp((scrollY - s0) / (s1 - s0))
      if (k === e.last) return
      const ahead = sc.to > sc.from ? 1 : -1
      if (e.last >= 0) e.dir = k > e.last ? 1 : -1
      e.last = k
      const stop = sc.gap ? Math.min(W * sc.to, sc.gap(W)) : W * sc.to
      const x = Math.round(W * sc.from + (stop - W * sc.from) * k)
      g.clearRect(0, 0, W, H); g.drawImage(back, 0, 0)
      if (sc.live) sc.live(g, W, night() ? P.n : P.d, k)
      rabbit(g, x, GY + 1, x * .3, ahead * (k === 1 ? 1 : e.dir), k > 0 && k < 1, sc.letter && k < 1)
    }
    return e
  })
  const paint = () => edges.forEach(e => e.paint())
  let queued = false
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; edges.forEach(e => { const b = e.el.getBoundingClientRect(); if (b.bottom > -80 && b.top < innerHeight + 80) e.draw() }) }) } }
  addEventListener('scroll', draw, { passive: true })
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  sysDark.addEventListener('change', paint)
  let width = 0
  new ResizeObserver(() => { if (width !== document.body.clientWidth) { width = document.body.clientWidth; paint() } else draw() }).observe(document.body)
}
