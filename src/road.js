// 小兔出門：往下捲，牠就從家門口沿著右邊的小路往下走；捲回最上面，牠就回家，換鍵盤操作。
// 規則是「誰最後動，就聽誰的」：捲動聽捲動，按方向鍵聽鍵盤。
{
  const U = 3, R = 2, home = lane.hero // U：路的一格；R：小兔的一格
  const sysDark = matchMedia('(prefers-color-scheme: dark)')
  const night = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : sysDark.matches
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
  const hash = i => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s) }
  const r = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
  const road = document.createElement('canvas'), pet = document.createElement('canvas')
  road.id = 'road'; pet.id = 'pet'; pet.hidden = true; pet.width = 36; pet.height = 30
  for (const c of [road, pet]) { c.setAttribute('aria-hidden', 'true'); document.body.append(c) }
  const g = pet.getContext('2d')

  // top：開場畫面的下緣；y0：轉彎處（小兔腳的高度）；y1：信箱前面
  let cx, top, y0, y1
  const sway = y => 12 * Math.sin((y - top) / 150) * clamp((y - top) / 160) * clamp((y1 - y) / 160)

  function layout() {
    road.hidden = !lane.on.matches
    if (road.hidden) { if (out) comeHome(true); return }
    cx = lane.x(); top = home.bottom(); y0 = home.y()
    y1 = lane.dock()
    document.documentElement.style.setProperty('--lane', document.documentElement.clientWidth - cx + 'px')
    paint(); follow()
  }
  function paint() {
    const p = night() ? { a: '#343f52', b: '#2c3649', c: '#414c5e', tuft: '#3f5e55', bloom: '#c98f6c', pale: '#b9b8b0' }
      : { a: '#e3dac2', b: '#d5c9ab', c: '#eee7d5', tuft: '#a9c496', bloom: '#e0a184', pale: '#ffffff' }
    const W = 40, H = Math.ceil((y1 - top) / U) + 3
    road.width = W; road.height = H
    road.style.width = W * U + 'px'; road.style.height = H * U + 'px'; road.style.left = cx - W / 2 * U + 'px'; road.style.top = top + 'px'
    const c = road.getContext('2d')
    for (let j = 0; j < H; j++) {
      const m = Math.round(W / 2 + sway(top + j * U) / U), end = Math.max(0, j - H + 4), a = 4 - end + (hash(Math.floor(j / 4)) > .6 ? 1 : 0), b = 4 - end + (hash(Math.floor(j / 5) + 90) > .6 ? 1 : 0)
      r(c, m - a, j, a + b, 1, p.a); r(c, m - a, j, 1, 1, p.b); r(c, m + b - 1, j, 1, 1, p.b)
    }
    for (let j = 6; j < H - 6; j += 7) { // 路上的小石子，路邊的草和花
      const m = Math.round(W / 2 + sway(top + j * U) / U), h = hash(j), side = h > .5 ? 1 : -1
      r(c, m - 2 + h * 3, j, h > .6 ? 2 : 1, 1, h > .4 ? p.b : p.c)
      if (hash(j + 7) > .74) { const x = m + side * (7 + hash(j + 3) * 3) - 1; r(c, x, j, 3, 1, p.tuft); r(c, x + 1, j - 1, 1, 1, p.tuft) }
      if (hash(j + 11) > .95) { const x = m - side * 9; r(c, x + 1, j - 2, 1, 3, p.tuft); r(c, x, j - 4, 3, 3, j % 2 ? p.bloom : p.pale); r(c, x + 1, j - 3, 1, 1, '#ffd24a') }
    }
  }

  // ── 小兔：s 是沿路走了多遠。負的是在家門前的橫路上，0 是轉彎，正的是往下的路 ──
  let out = false, s = 0, side = 1, hold = -99, raf = 0, last = 0, step = 0, face = 'side', dir = 1
  const corner = () => cx - 8 * R
  const goal = () => { // 要走到哪：null 是回家
    if (scrollY < 40 || Math.abs(scrollY - hold) < 30) return null
    const vh = innerHeight, max = document.documentElement.scrollHeight - vh
    const line = vh * .62, need = Math.max(line, y1 - max + 4) // 捲到底時一定走得到信箱
    return clamp(scrollY + line + (need - line) * clamp((scrollY - max + 400) / 400) - y0, 0, y1 - y0)
  }
  const place = () => s < 0 ? [corner() + side * s, y0] : [cx + sway(y0 + s) - 8 * R, y0 + s]
  const scale = x => s >= 0 ? R : R + (home.u - R) * clamp((corner() - x) / Math.max(1, corner() - home.door))

  function draw(walking) {
    const [x, y] = place(), u = scale(x)
    pet.style.width = 36 * u + 'px'; pet.style.height = 30 * u + 'px'
    pet.style.transform = `translate(${Math.round(x - 9 * u)}px,${Math.round(y - 26 * u)}px)`
    g.clearRect(0, 0, 36, 30)
    const hop = walking ? Math.round(Math.abs(Math.sin(step)) * 3) : 0, f = walking ? Math.round(Math.sin(step) * 2) : 0
    const skin = '#f2d9bd', pink = '#d89991', eye = '#45364c', X = 9, Y = 26 - hop
    const part = (ox, oy, w, h, col) => r(g, face !== 'side' || dir > 0 ? X + ox : X + 15 - ox - w, Y + oy, w, h, col)
    const letter = !lane.sent && s > -4
    r(g, X - 1, 26, 17, 2, 'rgba(20,40,40,.28)')
    if (face === 'side') {
      part(2, hop > 1 ? -21 : -22, 4, 9, skin); part(9, -23, 4, 10, skin); part(3, -20, 2, 6, pink); part(10, -21, 2, 6, pink)
      part(0, -14, 15, 13, skin); part(2, -11, 12, 9, '#fff0db'); part(9, -10, 2, 3, eye); part(13, -7, 2, 2, '#d88f8c'); part(-2, -6, 3, 4, '#fff')
      part(2 + f, -2, 4, 2, skin); part(9 - f, -2, 4, 2, skin)
      if (letter) { part(13, -6, 9, 6, '#b98a5e'); part(14, -5, 7, 4, '#fffaf0'); part(17, -4, 1, 2, '#d0493a') }
      return
    }
    const back = face === 'back'
    part(2, hop > 1 ? -22 : -23, 4, 10, skin); part(9, -23, 4, 10, skin)
    part(0, -14, 15, 13, skin)
    if (back) part(5, -7, 5, 5, '#fff')
    else {
      part(3, -21, 2, 7, pink); part(10, -21, 2, 7, pink); part(2, -11, 11, 9, '#fff0db')
      part(4, -10, 2, 3, eye); part(9, -10, 2, 3, eye); part(7, -7, 1, 1, '#d88f8c'); part(6, -8, 3, 1, '#d88f8c')
      if (letter) { part(12, -8, 9, 6, '#b98a5e'); part(13, -7, 7, 4, '#fffaf0'); part(16, -6, 1, 2, '#d0493a'); part(11, -6, 2, 3, skin) } // 信拿在手邊
    }
    part(2, f > 0 ? -2 : -1, 4, 2, skin); part(9, f < 0 ? -2 : -1, 4, 2, skin)
  }

  function comeHome(now) {
    out = false; pet.hidden = true; cancelAnimationFrame(raf); raf = 0
    home.arrive(now ? home.goal : place()[0])
    if (lane.sent) { lane.sent = false; lane.mail?.() }
  }
  function walk(now) {
    const dt = clamp((now - last) / 1000, 0, .05); last = Math.max(last, now); raf = 0
    const g0 = goal(), to = g0 ?? -Math.abs(corner() - home.goal)
    // 離畫面太遠就從畫面邊緣跑進來，不用追半天
    if (s > 0 && to > s) s = Math.max(s, Math.min(to, scrollY - 20 - y0))
    if (s > 0 && to < s) s = Math.min(s, Math.max(to, 0, scrollY + innerHeight + 90 - y0))
    const d = to - s, before = s, m = Math.min(Math.abs(d), Math.max(120, Math.abs(d) * 5) * dt)
    if (g0 === null && s <= 0) side = home.goal < corner() ? 1 : -1
    s += Math.sign(d) * m; step += Math.min(m * .1, .8)
    if (m > .01) {
      if (before < 0 || s < 0) { face = 'side'; dir = Math.sign(d) * side } else face = d > 0 ? 'front' : 'back'
    }
    const there = Math.abs(to - s) < .5
    if (there) {
      s = to
      if (g0 === null) return comeHome()
      face = 'front'
      if (s >= y1 - y0 - 1) { face = 'side'; dir = -1; if (!lane.sent) { lane.sent = true; lane.mail?.() } }
    }
    draw(!there)
    if (!there) raf = requestAnimationFrame(walk)
  }
  function follow() {
    if (road.hidden || lane.calm.matches) return
    if (!out) {
      if (goal() === null) return
      const x = home.x()
      side = x > corner() ? -1 : 1; s = -Math.abs(corner() - x)
      if (scrollY > innerHeight) s = Math.max(0, goal() - 160) // 直接開在頁面中間
      out = true; home.leave(); pet.hidden = false
      draw(true)
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(walk) }
  }
  // 按了方向鍵：小兔馬上聽鍵盤的
  lane.call = () => {
    hold = scrollY
    if (!out) return
    if (s <= 0) comeHome(); else follow()
  }
  lane.reset = () => { hold = scrollY; if (out) comeHome(true) }

  addEventListener('scroll', () => { if (Math.abs(scrollY - hold) >= 30) hold = -99; follow() }, { passive: true })
  new MutationObserver(() => { if (!road.hidden) paint() }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  sysDark.addEventListener('change', () => { if (!road.hidden) paint() })
  lane.on.addEventListener('change', layout)
  new ResizeObserver(layout).observe(document.body)
  layout()
}
