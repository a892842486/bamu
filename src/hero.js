// 開場動畫（約 10 秒）：小兔走過草地撿起四顆星，每顆星升空變成一個作品。
// 播完後可以操作小兔。鍵盤：左右鍵移動、上鍵跳，靠近門按 E 開關門。
// 觸控：點一下空白處會跳；往左或往右滑（斜的也算）會一直走到放開；靠近門會出現開門按鈕。
{
  const hero = document.querySelector('.hero'), cv = document.getElementById('scene'), g = cv.getContext('2d')
  const box = document.getElementById('stars'), links = [...box.children], btn = document.getElementById('replay')
  const doorBtn = document.getElementById('door'), hint = document.getElementById('keys'), tip = document.getElementById('taps')
  const go = document.querySelector('.say .go'), finger = matchMedia('(hover: none)')
  const LEN = 10, calm = matchMedia('(prefers-reduced-motion: reduce)'), sysDark = matchMedia('(prefers-color-scheme: dark)')
  let W, H, U, gy, door, goal, spots, back, t = 0, raf = 0, last = 0
  // 操作小兔用的狀態：位置、離地高度、垂直速度、方向、腳步、門打開的程度
  let game = 0, px = 0, up = 0, vy = 0, dir = 1, step = 0, open = false, swing = 0
  let away = false // 小兔出門了（見 road.js），開場畫面就不畫牠
  let held = [], nudge = 0 // 按住的鍵（後按的在最後）；輕點一下至少會走的秒數
  let steer = 0 // 手指滑動的方向，-1 往左、1 往右
  let aim = null, played = false // 手指要小兔走去的位置；有沒有用手指玩過

  const night = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : sysDark.matches
  const P = {
    n: { sky: ['#17213a', '#1c2844', '#22304e', '#283856', '#33466a', '#425878'], far: '#3a4d6c', mid: '#345061', near: '#33504f', field: '#3f5e55', front: '#486a58', path: '#7f735f', path2: '#8f8068', tuft: '#5d7d5c', bloom: '#f0c39e', star: '#ffecaa', core: '#fffbe2', line: '#c9bd8e', wall: '#b9745a', shade: '#9c5c4c', roof: '#7a4152', roof2: '#94505a', glass: '#f8dc95', dust: '#fff0bd' },
    d: { sky: ['#8fcbe4', '#9dd3e8', '#acdbec', '#bce3ef', '#cdebf1', '#dff2ef'], far: '#a9cbd6', mid: '#93bfb4', near: '#82b38c', field: '#8dbd72', front: '#9cc87a', path: '#d3b98c', path2: '#e2cba0', tuft: '#6f9f5a', bloom: '#ffffff', star: '#ffd24a', core: '#fff6c9', line: '#5d86a0', wall: '#dd9270', shade: '#c47a5c', roof: '#a24f55', roof2: '#bd6461', glass: '#cfeaf0', dust: '#ffffff' },
  }
  const ease = x => 1 - (1 - x) ** 3
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
  // 顏色調柔（飽和度 0.72）。直接算進顏色裡，不用 CSS 濾鏡，手機畫起來輕很多
  const soften = {}
  const soft = col => soften[col] ??= col[0] !== '#' ? col : (() => {
    const [a, b, c] = (col.length === 4 ? [1, 2, 3].map(i => col[i] + col[i]) : [1, 3, 5].map(i => col.slice(i, i + 2))).map(v => parseInt(v, 16))
    const grey = .213 * a + .715 * b + .072 * c
    return `rgb(${[a, b, c].map(v => Math.round(grey + (v - grey) * .72)).join()})`
  })()
  // 只有真的改變時才動到網頁元素，免得每一格都重新排版
  const put = (el, key, v) => { if (el[`_${key}`] !== v) { el[`_${key}`] = v; if (key === 'text') el.textContent = v; else if (key === 'hidden') el.hidden = v; else el.style[key] = v } }
  const r = (c, x, y, w, h, col) => { c.fillStyle = soft(col); c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
  const hash = i => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s) }

  const slim = () => hero.clientWidth < 700

  function layout() {
    // 手機：星星排在按鈕下面，房子再排在星星下面，螢幕太矮就讓畫面長一點
    const low = slim() ? go.getBoundingClientRect().bottom - hero.getBoundingClientRect().top : 0
    hero.style.minHeight = low ? Math.ceil((low + 230) / .84) + 'px' : ''
    const w = hero.clientWidth, h = hero.clientHeight
    U = w < 700 ? 3 : Math.max(3, Math.round(h / 185))
    W = Math.ceil(w / U); H = Math.ceil(h / U)
    cv.width = W; cv.height = H; cv.style.width = W * U + 'px'; cv.style.height = H * U + 'px'
    gy = Math.round(H * 0.84)
    door = slim() ? W - 40 : Math.round(Math.min(W * 0.8, W - 92))
    goal = door - 20
    px = t < LEN ? goal : clamp(px || goal, 0, W - 16)
    // 星座：寬螢幕在右側天空，手機在文字下方
    let f = [[.55, .3], [.66, .16], [.79, .33], [.9, .19]]
    if (slim()) {
      f = [[.14, .45], [.39, .5], [.63, .43], [.86, .47]]
      if (f.some(([, y]) => y * h < low + 24)) f = [[.14, 30], [.39, 38], [.63, 26], [.86, 22]].map(([x, y]) => [x, (low + y) / h])
    }
    spots = f.map(([x, y]) => ({ x: Math.round(W * x), y: Math.round(H * y) }))
    links.forEach((a, i) => { a.style.paddingTop = 14 * U + 'px' })
    paintBack(); draw()
  }

  function hills(c, base, amp, step, seed, col) {
    for (let x = 0; x < W; x += 2) {
      const y = base - amp * (0.5 + 0.32 * Math.sin(x / step + seed) + 0.18 * Math.sin(x / (step * 0.37) + seed * 3))
      r(c, x, y, 2, H - y, col)
    }
  }
  function tree(c, x, y, s, a, b) {
    r(c, x - 1, y - 4, 3, 5, '#6b4a45')
    for (let i = 0; i < s; i++) { const w = 4 + i * 2; r(c, x - w / 2, y - 4 - (s - i) * 3, w, 3, i % 3 === 2 ? b : a) }
  }
  function paintBack() {
    const n = night(), p = n ? P.n : P.d
    back = document.createElement('canvas'); back.width = W; back.height = H
    const c = back.getContext('2d'), k = p.sky.length, bh = gy / k
    p.sky.forEach((col, i) => {
      r(c, 0, i * bh, W, bh + 2, col)
      if (i) for (let x = 0; x < W; x += 4) { r(c, x, i * bh - 2, 2, 1, col); r(c, x + 2, i * bh - 4, 1, 1, col) }
    })
    if (n) {
      for (let i = 0; i < W / 4; i++) r(c, hash(i) * W, hash(i + 99) * gy * 0.7, hash(i + 7) > 0.85 ? 2 : 1, hash(i + 7) > 0.85 ? 2 : 1, i % 3 ? '#8d9bb8' : p.dust)
    }
    // 月亮或太陽
    const mx = Math.round(W * (W < 240 ? (slim() ? 0.86 : 0.4) : 0.47)), my = Math.round(H * (slim() ? 0.1 : W < 240 ? 0.56 : 0.2)), R = W < 240 ? 9 : 12
    const disc = (rad, col) => { for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y)); r(c, mx - w, my + y, w * 2, 1, col) } }
    if (n) { disc(R + 7, '#273757'); disc(R + 3, '#34476a'); disc(R, '#f6d995'); r(c, mx - 6, my - 4, 4, 3, '#e4c27d'); r(c, mx + 2, my + 3, 5, 3, '#e4c27d'); r(c, mx + 3, my - 6, 2, 2, '#e4c27d') }
    else { disc(R + 5, '#c4e4e6'); disc(R, '#fff3bf')
      for (const [x, y, w] of [[.62, .1, 34], [.08, .5, 30], [.93, .42, 40], [.3, .06, 22]]) { if (slim() && (y < .2 || y > .45)) continue; const a = W * x, b = H * y; r(c, a, b, w, 5, '#fff'); r(c, a + 5, b - 4, w * .5, 5, '#fff'); r(c, a + w * .45, b - 2, w * .35, 5, '#fff'); r(c, a + 2, b + 4, w - 4, 2, '#d6ebf2') } }
    hills(c, gy - 14, H * 0.13, 38, 1, p.far); hills(c, gy - 7, H * 0.09, 24, 4, p.mid); hills(c, gy, H * 0.035, 17, 2, p.near)
    for (let i = 0; i < W / 17; i++) { const x = i * 17 + hash(i + 3) * 12; if (Math.abs(x - door - 20) > 50) tree(c, x, gy + 1, 4 + Math.floor(hash(i + 40) * 4), n ? '#2c4a4b' : '#5f9a72', n ? '#355654' : '#70aa7c') }
    r(c, 0, gy, W, H, p.field); r(c, 0, gy + (H - gy) * 0.6, W, H, p.front)
    for (let x = 0; x < W; x += 3) if (hash(x) > .5) { r(c, x, gy - 1, 1, 1, p.field); r(c, x, gy + (H - gy) * .6 - 1, 2, 1, p.front) }
    // 有小路的時候，門前的路往右延伸，再轉彎往下
    const lx = lane.on.matches ? Math.round(lane.x() / U) : 0, hw = Math.round(13 / U), far = lx ? lx + hw : door + 12
    if (lx) { r(c, lx - hw, gy + 9, hw * 2, H, p.path); r(c, lx - hw, gy + 15, 1, H, p.path2); r(c, lx + hw - 1, gy + 11, 1, H, p.path2) }
    r(c, 0, gy + 9, far, 4, p.path); r(c, 0, gy + 12, lx ? lx - hw : door + 4, 3, p.path2)
    for (let x = 3; x < (lx ? lx - hw : door); x += 9) r(c, x + hash(x) * 5, gy + 10, 3, 1, p.path2)
    for (let i = 0; i < W / 7; i++) { const x = hash(i + 300) * W, y = gy + 3 + hash(i + 500) * (H - gy - 6); if (y > gy + 7 && y < gy + 17 && x < far + 2 || lx && Math.abs(x + 2 - lx) < 11) continue; r(c, x, y, 4, 2, p.tuft); r(c, x + 1, y - 1, 1, 1, p.tuft); if (i % 2) r(c, x + 2, y - 2, 2, 2, i % 4 === 1 ? p.bloom : '#e8895f') }
    house(c, p, n)
  }
  function house(c, p, n) {
    const x = door - 8, y = gy + 8
    r(c, x + 56, y - 66, 8, 18, p.shade); r(c, x + 55, y - 68, 10, 3, p.roof)
    r(c, x, y - 40, 72, 40, p.wall); r(c, x + 60, y - 40, 12, 40, p.shade)
    for (let i = 0; i < 9; i++) r(c, x + 4 + (i * 23) % 52, y - 34 + (i * 11) % 30, 5, 1, p.shade)
    for (let i = 0; i < 5; i++) r(c, x - 6 + i * 5, y - 44 - i * 4, 84 - i * 10, 5, i % 2 ? p.roof2 : p.roof)
    r(c, x + 6, y - 26, 16, 26, '#6d4350'); r(c, x + 8, y - 24, 12, 24, '#85525c'); r(c, x + 17, y - 12, 2, 2, '#f5d995')
    // 窗裡有人在寫程式
    r(c, x + 30, y - 31, 28, 20, '#f3e3c8'); r(c, x + 32, y - 29, 24, 16, p.glass)
    r(c, x + 38, y - 24, 6, 6, '#5a4147'); r(c, x + 36, y - 18, 10, 5, '#5a4147'); r(c, x + 48, y - 20, 6, 5, '#33415e'); r(c, x + 49, y - 19, 4, 3, '#a8e0ea'); r(c, x + 46, y - 15, 9, 2, '#6d4350')
    r(c, x + 29, y - 10, 30, 3, '#6d4350'); for (let i = 0; i < 6; i++) r(c, x + 31 + i * 5, y - 12, 3, 2, i % 2 ? '#e8895f' : '#7da25f')
    if (n) { c.fillStyle = 'rgba(248,220,149,.16)'; c.fillRect(x + 24, y, 40, 9); c.fillRect(x + 28, y, 32, 5) }
  }
  function star(x, y, s, p) {
    r(g, x - 1, y - 2 - s, 3, 5 + s * 2, p.star); r(g, x - 2 - s, y - 1, 5 + s * 2, 3, p.star); r(g, x - 1, y - 1, 3, 3, p.core)
  }
  function rabbit(x, y, step, sit, dir = 1, air = 0) {
    const hop = air || (sit ? 0 : Math.round(Math.abs(Math.sin(step)) * 3)), top = y - hop
    r(g, x - 1, y, 17, 2, 'rgba(20,40,40,.35)')
    const part = (ox, oy, w, h, col) => r(g, dir > 0 ? x + ox : x + 15 - ox - w, top + oy, w, h, col)
    const s = '#f2d9bd', k = '#d89991', f = air ? 2 : sit ? 0 : Math.round(Math.sin(step) * 2)
    part(2, hop > 1 ? -21 : -22, 4, 9, s); part(9, -23, 4, 10, s); part(3, -20, 2, 6, k); part(10, -21, 2, 6, k)
    part(0, -14, 15, 13, s); part(2, -11, 12, 9, '#fff0db'); part(9, -10, 2, 3, '#45364c'); part(13, -7, 2, 2, '#d88f8c'); part(-2, -6, 3, 4, '#fff')
    part(2 + f, -2, 4, 2, s); part(9 - f, -2, 4, 2, s)
  }
  function openDoor() {
    const x = door - 2, y = gy - 18, w = Math.round(12 * (1 - swing * .72))
    r(g, x + 2, y + 2, 12, 24, '#f8dc95'); r(g, x + 2, y + 2, 12, 5, '#e2b974'); r(g, x + 2, y + 21, 12, 5, '#b98a5e')
    r(g, x + 9, y + 13, 5, 2, '#6d4350'); r(g, x + 10, y + 15, 1, 6, '#6d4350'); r(g, x + 10, y + 10, 3, 3, '#d0493a')
    r(g, x + 2, y + 2, w, 24, '#85525c'); r(g, x + w, y + 2, 2, 24, '#5c3843')
    if (swing < .6) r(g, x + w - 2, y + 14, 2, 2, '#f5d995')
  }

  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' }
  const WALK = 8.4 // 小兔走到門口的秒數
  const rx = s => -18 + (goal + 18) * clamp(s / WALK)
  // 第 i 顆星的位置，和小兔撿到它的時間
  const at = i => goal * (i + .7) / 4.4, when = i => WALK * (at(i) + 18) / (goal + 18)
  const foot = (a, b) => { if (Math.floor(a / Math.PI) !== Math.floor(b / Math.PI)) sound.fx('step') }
  function draw() {
    const p = night() ? P.n : P.d
    g.drawImage(back, 0, 0)
    // 煙囪的煙
    for (let i = 0; i < 4; i++) { const a = (t * .35 + i / 4) % 1; g.globalAlpha = (1 - a) * .5; r(g, door + 50 + Math.sin(a * 6 + i) * 3 + a * 6, gy - 62 - a * 22, 3 + a * 4, 3 + a * 3, p.dust); g.globalAlpha = 1 }
    // 流星（第 9 秒）
    if (night() && t > 8.8 && t < 9.7) { const a = (t - 8.8) / .9; for (let i = 0; i < 9; i++) r(g, W * (.98 - a * .3) + i * 3, H * (.05 + a * .12) - i, 3, 1, i < 3 ? p.core : p.line) }
    // 連成星座
    const join = clamp((t - 8.3) / 1.2) * 3
    for (let i = 0; i < 3; i++) { const a = spots[i], b = spots[i + 1], m = clamp(join - i), n = Math.hypot(b.x - a.x, b.y - a.y) / 4; for (let k = 2; k < n - 1 && k / n < m; k++) r(g, a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, 1, 1, p.line) }
    links.forEach((l, i) => {
      const hit = when(i), a = clamp((t - hit) / 1.1), e = ease(a), x0 = at(i) + 8, y0 = gy - 18
      const x = x0 + (spots[i].x - x0) * e, y = y0 + (spots[i].y - y0) * e - Math.sin(a * Math.PI) * 10
      star(x, a ? y : y + Math.round(Math.sin(t * 5 + i)), a === 1 ? 2 + (Math.sin(t * 4 + i * 2) > .6 ? 1 : 0) : 1, p)
      if (a > 0 && a < 1) for (let k = 1; k < 6; k++) { const b = ease(clamp(a - k * .035)); r(g, x0 + (spots[i].x - x0) * b, y0 + (spots[i].y - y0) * b - Math.sin(clamp(a - k * .035) * Math.PI) * 10, 1, 1, p.star) }
      const pop = (t - hit) / .5
      if (pop > 0 && pop < 1) for (let k = 0; k < 8; k++) r(g, x0 + Math.cos(k * .785) * pop * 14, y0 + Math.sin(k * .785) * pop * 14, 2, 2, k % 2 ? p.star : p.core)
      // 連結跟著星星走，所以星星本身隨時可以點
      put(l, 'left', x * U + 'px'); put(l, 'top', (y - 7) * U + 'px')
      l.classList.toggle('on', a === 1)
    })
    if (night()) for (let i = 0; i < 7; i++) if (Math.sin(t * 2.2 + i * 1.7) > -.2) r(g, hash(i + 70) * W + Math.sin(t * .8 + i) * 6, gy - 6 + hash(i + 20) * 24 + Math.cos(t + i) * 3, 2, 2, '#fff1a8')
    if (swing) openDoor()
    if (away) { /* 在 road.js 畫 */ }
    else if (t < LEN) rabbit(rx(t), gy + 12, t * 9, t >= WALK)
    else rabbit(px, gy + 12, step, !moving(), dir, Math.round(up))
    const near = !away && t >= LEN && Math.abs(px - door) < 26
    put(doorBtn, 'hidden', !near)
    if (near) { put(doorBtn, 'left', (door + 6) * U + 'px'); put(doorBtn, 'top', (gy - 25) * U + 'px'); put(doorBtn, 'text', (finger.matches ? '' : 'E ') + (open ? '關門' : '開門')) }
    const show = finger.matches && !played && !away && t >= LEN
    put(tip, 'hidden', !show)
    if (show) { put(tip, 'right', Math.max(8, (W - px - 15) * U) + 'px'); put(tip, 'top', (gy - 16) * U + 'px') }
  }

  const label = () => { btn.textContent = raf ? '停止動畫' : '重播動畫' }
  const way = () => { if (steer) return steer; if (aim !== null) return Math.abs(aim - px) < 2 ? 0 : Math.sign(aim - px); const k = held.findLast(c => KEYS[c] !== 'jump'); return k ? (KEYS[k] === 'right' ? 1 : -1) : 0 }
  const moving = () => way() !== 0 || nudge > 0
  const stop = () => { cancelAnimationFrame(raf); raf = 0; label() }
  const end = () => { t = LEN; stop(); hint.hidden = false; draw() }
  function tick(now) {
    const was = t
    t += clamp((now - last) / 1000, 0, .05) * (away ? 8 : 1); last = Math.max(last, now) // 小兔先出門了，星星就快轉收尾
    if (!away && hero.getBoundingClientRect().bottom > 0) {
      const passed = s => was < s && t >= s
      links.forEach((_, i) => { if (passed(when(i))) sound.fx('star', i) })
      if (passed(9.5)) sound.fx('done')
      if (t < WALK) foot(was * 9, t * 9)
    }
    if (t >= LEN) return end()
    draw(); raf = requestAnimationFrame(tick)
  }
  const play = () => {
    lane.reset?.()
    cancelAnimationFrame(game); game = 0; held = []; nudge = 0; steer = 0; aim = null
    px = goal; up = vy = swing = 0; dir = 1; open = false; hint.hidden = true
    t = 0; last = performance.now(); raf = requestAnimationFrame(tick); label()
  }
  btn.addEventListener('click', e => { if (e.detail) btn.blur(); if (raf) end(); else play() })

  // ── 操作小兔 ──
  const GRAVITY = 520, TOP = 44 // 落下的速度；連續點擊時最高跳到的高度
  function move(now) {
    if (away) { game = 0; return }
    // 第一格的時間可能比按鍵還早，不能讓 dt 變成負的
    const dt = clamp((now - last) / 1000, 0, .05); last = Math.max(last, now); t += dt
    if (moving()) { dir = way() || dir; px = clamp(px + dir * 72 * dt, 0, W - 16); if (!up) foot(step, step + dt * 12); step += dt * 12; nudge -= dt }
    if (aim !== null && !way() && !press) aim = null
    // 往下掉才算落地：iPhone 起跳的第一格時間常常是 0，不能當成已經落地
    if (vy || up) { up += vy * dt; vy -= GRAVITY * dt; if (up <= 0 && vy <= 0) { up = vy = 0; sound.fx('land') } }
    if (held.some(c => KEYS[c] === 'jump') && !up) { vy = 140; sound.fx('jump') }
    swing = clamp(swing + (open ? 1 : -1) * dt * 5)
    draw()
    // 沒事做就停下來，不耗電
    game = moving() || up || vy || swing !== +open ? requestAnimationFrame(move) : 0
  }
  const wake = () => { if (!game && !away) { last = performance.now(); game = requestAnimationFrame(move) } }
  const toggleDoor = () => { open = !open; sound.fx(open ? 'open' : 'close'); wake() }
  doorBtn.addEventListener('click', toggleDoor)
  // 手指：短短點一下是跳，左右滑或按住是走路。幾乎垂直的滑動才是捲動頁面，這時什麼都不做
  let press = 0, from = 0, fromY = 0, far = 0, hopped = -1e4 // hopped：上次跳的時間
  let tapped = false // 這一下已經跳過了
  // 在空中再點一下，會從現在的高度再跳一次，所以每一下都有反應
  const jump = () => {
    lane.call?.(); played = true; hopped = performance.now()
    vy = up ? Math.min(118, Math.sqrt(2 * GRAVITY * Math.max(4, TOP - up))) : 140
    sound.fx('jump'); wake()
  }
  const walkTo = x => { played = true; lane.call?.(); aim = clamp(x / U - 8, 0, W - 16); nudge = 0; wake() }
  const lift = () => { clearTimeout(press); press = 0; aim = null; steer = 0 }
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || t < LEN) return
    if (!e.isPrimary) return jump() // 一指走路、另一指點一下跳，或兩手輪流點
    from = far = e.clientX; fromY = e.clientY
    // 正在連續跳的時候，手指一碰到就跳；第一下等放開才跳，才不會和捲動頁面搞混
    const quick = performance.now() - hopped < 900
    if (quick) jump()
    clearTimeout(press); press = setTimeout(() => { press = -1; walkTo(from - cv.getBoundingClientRect().left) }, 260)
    tapped = quick
  })
  cv.addEventListener('touchmove', e => {
    if (!press) return
    const { clientX: x, clientY: y } = e.targetTouches[0], dx = Math.abs(x - from), dy = Math.abs(y - fromY)
    // 第一次移動就要決定：離垂直不到約 25 度就讓頁面捲動，其他都算左右
    if (press !== -1 && dx < dy * .45) return lift()
    if (e.cancelable) e.preventDefault()
    if (!steer && dx < 8) return
    const to = Math.sign(x - far)
    if (!steer) steer = Math.sign(x - from)
    else if (to === steer) far = x
    else if (Math.abs(x - far) > 12) { steer = to; far = x } // 沒放開就往回滑：立刻轉身
    else return
    if (press !== -1 || aim !== null) { clearTimeout(press); press = -1; aim = null; played = true; far = x; lane.call?.() }
    nudge = .12; wake()
  }, { passive: false })
  cv.addEventListener('pointerup', e => {
    if (!press || !e.isPrimary) return
    const tap = press !== -1 && !tapped
    lift()
    if (tap) jump(); else wake()
  })
  cv.addEventListener('pointercancel', lift)
  let touched = false // 玩過小兔之後，空白鍵才拿來跳，平常留給捲動頁面
  addEventListener('keydown', e => {
    if (t < LEN || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select,.pick')) return
    if (hero.getBoundingClientRect().bottom < hero.clientHeight * .45) return
    if (e.code === 'KeyE') { if (!doorBtn.hidden && !e.repeat) toggleDoor(); return }
    const k = KEYS[e.code]
    if (!k || (e.code === 'Space' && (!touched || e.target.closest('a,button')))) return
    e.preventDefault(); touched = true; aim = null
    lane.call?.()
    if (e.repeat) return
    held = held.filter(c => c !== e.code).concat(e.code)
    if (k !== 'jump') { dir = k === 'right' ? 1 : -1; nudge = .07 }
    wake()
  })
  addEventListener('keyup', e => { held = held.filter(c => c !== e.code) })
  addEventListener('blur', () => { held = [] })
  const repaint = () => { paintBack(); draw() }
  new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  sysDark.addEventListener('change', repaint)
  // 給 road.js 用：小兔在哪、出門、回家。位置都是整頁的 px，y 是腳的高度
  const topOf = () => hero.getBoundingClientRect().top + scrollY
  lane.hero = {
    get u() { return U }, get door() { return door * U }, get goal() { return goal * U },
    x: () => (t < LEN ? rx(t) : px) * U,
    y: () => topOf() + hero.clientHeight - (H - gy - 12) * U,
    bottom: () => topOf() + hero.clientHeight,
    leave() { away = true; up = vy = 0; draw() },
    arrive(x) { away = false; if (t < LEN) return; px = clamp(x / U, 0, W - 16); dir = 1; draw(); if (held.length) wake() },
  }
  lane.on.addEventListener('change', layout)
  if (calm.matches) t = LEN
  layout()
  new ResizeObserver(() => { if (Math.ceil(hero.clientWidth / U) !== W || Math.ceil(hero.clientHeight / U) !== H) layout() }).observe(hero)
  if (calm.matches) { hint.hidden = false; label() } else play()
}
