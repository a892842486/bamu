// 區塊之間的像素風景。窄螢幕：小兔在風景裡跟著捲動走；寬螢幕：小兔走右邊的小路（road.js），這裡只畫沿路的景色。
// 不捲就不動，也不耗電。
{
  const U = 3, H = 34, GY = 28 // 一格 3px；風景高 34 格，地面在第 28 格
  const calm = lane.calm, sysDark = matchMedia('(prefers-color-scheme: dark)')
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

  // 小圖用文字排出來，一個字一格，空白是透明
  const INK = { r: '#d0493a', R: '#a83a31', w: '#fffaf0', g: '#5d9c59', k: '#45364c', y: '#ffd24a', o: '#e8895f', b: '#4f7ea3', B: '#2f4f6e', s: '#c9bda5', t: '#b98a5e', p: '#f2d9bd', c: '#8fd3e0', m: '#8b93a3', M: '#646c7d' }
  const art = (c, x, y, rows) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (INK[ch]) r(c, Math.round(x) + i, y + j, 1, 1, INK[ch]) }))
  const stand = (c, x, rows) => art(c, x, GY + 1 - rows.length, rows) // 底部對齊地面
  // 作品埋在土裡：公仔、番茄鐘、葵花子、日文卡、星星、筆記本
  const TREASURE = [
    ['  rrr   ', ' rrrrr  ', '  ppp   ', '  pkp   ', ' bbbbb  ', '  b b   ', 'kkkkkkk ', ' sssss  '],
    ['   g    ', ' g ggg  ', ' rrrrr  ', 'rrwwwrr ', 'rrwkwrr ', 'rrwwkrr ', ' rrrrr  ', '  RRR   '],
    ['   k    ', '  kwk   ', '  kwk   ', ' kwkwk  ', ' kwkwk  ', ' kwkwk  ', '  kkk   '],
    ['wwwwwwww', 'wwrrrrww', 'wwrwwrww', 'wwrrrrww', 'wwrwwrww', 'wwrrrrww', 'wwwwwwww'],
    ['   y    ', '   y    ', ' yyyyy  ', 'yyywyyy ', ' yyyyy  ', '   y    ', '   y    '],
    ['tbbbbbb ', 'sbwwwwb ', 'tbbbbbb ', 'sbbbbbb ', 'tbbbbbb ', 'sbbbbbb ', 'tbbbbbb '],
  ]
  const TRAIN = ['                    kkkk     ', '  tt  tt            kyyk  kk ', ' tttttttt    kkkk   rrrr  kk ', ' tttttttt    kcck rrrrrrrrrr ', 'BBBBBBBBBB   rrrr rrrrrrrrrrr', 'BbbbbbbbbB   rrrrrrrrrrrrrrry', 'BbbbbbbbbB   rrrrrrrrrrrrrrr ', 'BBBBBBBBBBkkkRRRRRRRRRRRRRRR ', '  kk  kk     kkk  kkk  kkk k ', '  kk  kk     kmk  kmk  kmk kk']
  const ROBOT = ['     y      ', '     m      ', '  mmmmmmm   ', '  mkkkkkm   ', '  mkckckm  m', '  mkkkkkm  m', '  mmmmmmm mm', '    MMM  mm ', ' mmmmmmmmm  ', 'mmmmyrmmm   ', 'm mmmmmmm   ', 'm mmmmmmm   ', '   MM MM    ', '   MM MM    ', '  MMM MMM   ']
  const PENCIL = ['rrrr', 'rrrr', 'ssss', 'yoyy', 'yoyy', 'yoyy', 'yoyy', 'yoyy', 'yoyy', 'yoyy', 'yoyy', 'pppp', ' pp ', ' kk ']
  const DESK = ['    MMMMMMMMMMMM         ', '    MccccccccccM     s s ', '    MccwwwcccccM      w  ', '    McccccwwwccM    ooooo', '    MccwwcccccwM    oooooo', '    MccccccccccM    oooooo', '  mmmmmmmmmmmmmmmm  ooooo', 'tttttttttttttttttttttttttt', ' tt                    tt ', ' tt                    tt ', ' tt                    tt ', ' tt                    tt ']
  const SHOE = [' oo       ', ' ooo  w   ', ' oooowoww ', ' ooooooooo', 'wwwwwwwwww']
  const FLAG = ['krwkwkwkwk', 'kwkwkwkwk ', 'kkwkwkwkwk', 'kwkwkwkwk ', 'k', 'k', 'k', 'k', 'k', 'k', 'k', 'k', 'k', 'k', 'k']
  const ZEN = ['     ss     ', '    ssss    ', '    MMM     ', '   mmmmm    ', '    MMM     ', '  mmmmmmm   ', ' MMMMMMMMM  ', 'bbbbbbbbbbbb', 'BBBBBBBBBBBB']
  const LAMP = ['  yyyyy  ', ' yyyyyyy ', 'yyyyyyyyy', '    k    ', '    k    ', '    k    ', '    k    ', '    k    ', '    k    ', '    k    ', '    k    ', '    k    ', '    k    ', '    k    ', '    k    ', '  kkkkk  ']
  const PLANE = ['mm            ', 'mwmmm         ', ' mwwwmmm      ', ' mwwwwwwmmm   ', '  mssssssssmmm', '  mwwwwmmmm   ', '  mwwmm       ', '  mmm         ']
  const mailFlower = (c, x, h, p) => { r(c, x + 4, GY - h, 1, h + 1, p.leaf); r(c, x + 2, GY - 3, 2, 1, p.leaf2); r(c, x + 5, GY - 4, 2, 1, p.leaf2); art(c, x, GY - h - 5, ['ttttttttt', 'ttwwwwwtt', 'twtwwwtwt', 'twwtttwwt', 'twwwwwwwt', 'ttttttttt']) }

  // 每個交界的草叢，都跟下面那一區的主題有關。back 畫不動的東西，live 畫會隨捲動變的東西；
  // from、to 是窄螢幕小兔走的範圍（佔寬度的比例），gap 讓牠不會撞到東西
  const SCENES = {
    trip: { from: .04, to: .56, gap: W => W * .72 - 24, // 從手寫 Rails 到用 AI：鉛筆、鐵軌、機器人
      back(c, W, p) {
        for (let x = 0; x < W; x += 6) r(c, x, GY - 1, 3, 2, p.wood2)
        r(c, 0, GY - 2, W, 1, '#8b93a3')
        if (W > 200) { stand(c, W * .055, PENCIL); stand(c, W * .055 + 7, PENCIL.slice(4)); tree(c, W * .74, GY - 1, 5, p); tree(c, W * .96, GY - 1, 6, p) }
        const x = Math.round(W * (W > 200 ? .84 : .74))
        art(c, x, GY - 2 - ROBOT.length, ROBOT)
      },
      live(c, W, p, k) {
        if (W < 200) return
        const x = Math.round(W * (.12 + .5 * k)), y = GY - 2 - TRAIN.length
        art(c, x, y, TRAIN)
        for (let i = 0; i < 3; i++) r(c, x + 25 - i * 5 - (x % 4), y - 3 - i * 3, 3 + i, 2 + (i > 0), p.pale)
      } },
    garden: { from: .9, to: .42, // 關於我：書桌、跑步、打坐
      back(c, W, p) {
        stand(c, W * .07, DESK)
        if (W < 200) return
        stand(c, W * .4, FLAG); stand(c, W * .44, SHOE); stand(c, W * .475, SHOE); stand(c, W * .7, ZEN)
        for (const f of [.22, .29, .56, .62, .79, .84]) flower(c, W * f, GY, [p.bloom, p.pale, p.star][Math.round(f * 100) % 3], p)
        tree(c, W * .95, GY, 6, p); tree(c, W * .9, GY, 4, p)
      },
      live(c, W, p, k) { // 蝴蝶
        const x = W * (.66 - .28 * k), y = 9 + Math.sin(k * 14) * 4, o = Math.sin(k * 60) > 0 ? 3 : 2
        r(c, x - o, y - 1, o, 3, '#e8895f'); r(c, x + 1, y - 1, o, 3, '#e8895f'); r(c, x, y - 1, 1, 4, '#45364c')
      } },
    books: { from: .02, to: .5, // 閱讀：書本排成的籬笆、書堆、檯燈
      back(c, W, p) {
        const x = Math.round(W * .66), col = ['#a24f55', '#4f7ea3', '#d9a441', '#5d9c59', '#7a6aa8', '#e8895f']
        if (W > 200) {
          let a = Math.round(W * .06)
          for (let i = 0; i < 17; i++) { const w = 4 + Math.floor(hash(i + 3) * 3), h = 10 + Math.floor(hash(i + 20) * 6); r(c, a, GY + 1 - h, w, h, col[i % 6]); r(c, a, GY + 3 - h, w, 1, 'rgba(255,255,255,.55)'); r(c, a, GY - 2, w, 1, 'rgba(255,255,255,.35)'); a += w + (i % 6 === 5 ? 5 : 0) }
          stand(c, x - 16, LAMP)
          books(c, x + 36, GY + 1, [[0, 20, '#5b6ee1'], [1, 18, '#e8895f']]); tree(c, W * .93, GY, 6, p)
        }
        books(c, x, GY + 1, [[0, 26, '#a24f55'], [2, 22, '#4f7ea3'], [-1, 24, '#d9a441'], [3, 19, '#5d9c59']])
        r(c, x + 9, GY - 18, 7, 3, '#fff8e6'); r(c, x + 17, GY - 18, 7, 3, '#fff8e6'); r(c, x + 16, GY - 17, 1, 3, '#b98a5e'); r(c, x + 10, GY - 17, 5, 1, '#c9bda5'); r(c, x + 18, GY - 17, 5, 1, '#c9bda5')
        flower(c, W * .42, GY, p.bloom, p); flower(c, W * .5, GY, p.pale, p)
      } },
    mail: { from: .06, to: .6, letter: true, // 聯絡我：開著信封的花、紙飛機。窄螢幕信箱在這裡，寬螢幕在信紙旁邊（post.js）
      back(c, W, p) {
        if (W < 200) { mailFlower(c, W * .2, 8, p); return }
        ;[[.08, 9], [.115, 13], [.15, 8], [.44, 8], [.475, 12], [.72, 9], [.755, 14], [.79, 10]].forEach(([f, h]) => mailFlower(c, W * f, h, p))
        tree(c, W * .9, GY, 5, p); tree(c, W * .96, GY, 6, p)
      },
      live(c, W, p, k) {
        if (lane.on.matches) return art(c, W * (.2 + .42 * k), Math.round(10 - Math.sin(k * 3.1) * 8), PLANE)
        lane.box(c, Math.round(W * .6) + 26, GY, k === 1)
        lane.deliver?.(k === 1)
      } },
  }

  const edges = [...document.querySelectorAll('.edge')].map(el => {
    const cv = el.appendChild(document.createElement('canvas')), g = cv.getContext('2d'), name = el.dataset.scene, sc = SCENES[name]
    const e = { el, last: -1, dir: 1 }
    const next = el.nextElementSibling || el.closest('main').nextElementSibling
    let W, wide, back
    e.paint = () => {
      const p = night() ? P.n : P.d, h = sc ? H : 24
      W = Math.ceil(el.clientWidth / U); wide = lane.on.matches ? Math.min(W, Math.round((document.getElementById('works').getBoundingClientRect().right) / U)) : W; back = document.createElement('canvas')
      cv.width = back.width = W; cv.height = back.height = h; cv.style.width = W * U + 'px'; cv.style.height = h * U + 'px'
      const c = back.getContext('2d')
      if (!sc) { // 草地下面的泥土：下一區的作品像寶藏一樣埋在裡面
        for (let x = 0; x < W; x++) {
          const d = 16 + Math.round(2 * Math.sin(x / 13) + 1.5 * Math.sin(x / 5 + 2)) + (hash(Math.floor(x / 2)) > .7 ? 1 : 0)
          r(c, x, 0, 1, d, p.soil); r(c, x, d - 2, 1, 2, p.soil2); r(c, x, 0, 1, 2 + Math.floor(hash(Math.floor(x / 3) + 50) * 3), p.turf); r(c, x, 0, 1, 1, p.turf2)
        }
        const gap = W < 200 ? 21 : 27
        for (let i = 0; i < W / gap; i++) {
          const x = 7 + i * gap + hash(i + 9) * 8
          art(c, x, 5, TREASURE[i % 6]); r(c, x + 13, 5 + hash(i) * 6, 3, 2, p.stone); r(c, x + 10, 12, 2, 1, p.stone)
        }
        g.drawImage(back, 0, 0); return
      }
      const ground = el.dataset.ground ? getComputedStyle(document.querySelector(el.dataset.ground)).backgroundColor : bgOf(next)
      el.style.backgroundColor = bgOf(el.previousElementSibling)
      sc.back(c, wide, p)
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
      if (sc.live) sc.live(g, wide, night() ? P.n : P.d, k)
      if (!lane.on.matches) rabbit(g, x, GY + 1, x * .3, ahead * (k === 1 ? 1 : e.dir), k > 0 && k < 1, sc.letter && k < 1)
    }
    return e
  })
  const paint = () => edges.forEach(e => e.paint())
  lane.on.addEventListener('change', paint)
  let queued = false
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; edges.forEach(e => { const b = e.el.getBoundingClientRect(); if (b.bottom > -80 && b.top < innerHeight + 80) e.draw() }) }) } }
  addEventListener('scroll', draw, { passive: true })
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  sysDark.addEventListener('change', paint)
  let width = 0
  new ResizeObserver(() => { if (width !== document.body.clientWidth) { width = document.body.clientWidth; paint() } else draw() }).observe(document.body)
}
