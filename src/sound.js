// 音效和背景音樂都用瀏覽器即時合成，不需要任何音檔。
// 瀏覽器規定要先點過或按過鍵才能出聲，所以第一次開場動畫是安靜的。
const sound = (() => {
  const Ctx = window.AudioContext || window.webkitAudioContext
  const fxBtn = document.getElementById('fx'), musicBtns = document.querySelectorAll('.music')
  let ctx, out, tune, touched = false, fxOn = true, musicOn = false, timer = 0, bar = 0, nextBar = 0
  try { fxOn = localStorage.getItem('fx') !== 'off' } catch {}

  const start = () => {
    if (!ctx) {
      ctx = new Ctx()
      out = ctx.createGain(); out.gain.value = .9; out.connect(ctx.destination)
      tune = ctx.createGain(); tune.gain.value = 0; tune.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') ctx.resume()
  }
  // 一個音：頻率可以滑到 to，音量先起再收
  const note = (to, at, freq, len, vol, type = 'square', slide = freq) => {
    const o = ctx.createOscillator(), v = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, at); o.frequency.exponentialRampToValueAtTime(slide, at + len)
    v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(vol, at + .008); v.gain.exponentialRampToValueAtTime(.0001, at + len)
    o.connect(v).connect(to); o.start(at); o.stop(at + len + .02)
  }
  const hz = n => 440 * 2 ** ((n - 69) / 12)

  const FX = {
    step: t => note(out, t, 190, .05, .05, 'triangle', 110),
    jump: t => note(out, t, 290, .16, .13, 'square', 640),
    land: t => note(out, t, 170, .09, .2, 'triangle', 70),
    star: (t, i) => [0, 4, 7].forEach((k, n) => note(out, t + n * .07, hz(72 + [0, 2, 4, 7][i] + k), .22, .11)),
    done: t => [72, 76, 79, 84, 88].forEach((n, i) => note(out, t + i * .09, hz(n), .5, .13, 'triangle')),
    // 開門：吱——呀一聲再叮咚；關門：短短一聲吱，然後「砰」
    open: t => { note(out, t, 230, .2, .17, 'square', 560); note(out, t + .2, hz(76), .22, .2); note(out, t + .31, hz(83), .4, .2) },
    close: t => { note(out, t, 520, .13, .14, 'square', 240); note(out, t + .13, 330, .1, .16, 'square', 120); note(out, t + .13, 170, .26, .34, 'triangle', 60) },
  }
  const fx = (name, i) => {
    if (!fxOn || !touched || !Ctx || document.hidden) return
    start(); FX[name](ctx.currentTime + .01, i)
  }

  // 背景音樂：八小節循環，每小節八個八分音符，0 是休止
  const BEAT = 60 / 84 / 2
  const LEAD = [
    [76, 0, 79, 0, 84, 0, 79, 0], [81, 0, 0, 79, 76, 0, 0, 0], [77, 0, 81, 0, 84, 0, 81, 0], [79, 0, 0, 76, 74, 0, 0, 0],
    [76, 0, 79, 0, 84, 0, 86, 0], [88, 0, 0, 84, 81, 0, 0, 0], [77, 0, 76, 0, 74, 0, 79, 0], [72, 0, 0, 0, 0, 0, 0, 0],
  ]
  const CHORD = [[48, 64, 67], [45, 60, 64], [41, 60, 65], [43, 59, 62], [48, 64, 67], [45, 60, 64], [43, 59, 65], [48, 60, 64]]
  const playBar = (at, i) => {
    LEAD[i].forEach((n, k) => n && note(tune, at + k * BEAT, hz(n), BEAT * 2.4, .13, 'triangle'))
    const [bass, a, b] = CHORD[i]
    note(tune, at, hz(bass), BEAT * 4, .22, 'triangle'); note(tune, at + BEAT * 4, hz(bass + 7), BEAT * 3.6, .14, 'triangle')
    ;[a, b, a, b].forEach((n, k) => note(tune, at + (k * 2 + 1) * BEAT, hz(n), BEAT * 1.5, .06, 'sine'))
  }
  const fill = () => { while (nextBar < ctx.currentTime + 1) { playBar(nextBar, bar % 8); bar++; nextBar += BEAT * 8 } }
  const fade = v => { tune.gain.cancelScheduledValues(ctx.currentTime); tune.gain.setTargetAtTime(v, ctx.currentTime, .12) }
  const label = () => {
    fxBtn.setAttribute('aria-pressed', fxOn); fxBtn.textContent = fxOn ? '音效 開' : '音效 關'
    musicBtns.forEach(b => { b.setAttribute('aria-pressed', musicOn); if (b.dataset.text) b.textContent = musicOn ? '音樂 開' : '音樂 關'; else b.hidden = !musicOn })
  }
  const setMusic = on => {
    musicOn = on; label(); start(); clearInterval(timer)
    if (on) { nextBar = Math.max(nextBar, ctx.currentTime + .08); fill(); timer = setInterval(fill, 250) }
    fade(on ? .72 : 0)
  }

  if (!Ctx) { fxBtn.hidden = true; musicBtns.forEach(b => { b.hidden = true }); return { fx() {} } }
  for (const type of ['click', 'keydown']) addEventListener(type, e => { if (e.isTrusted && e.key !== 'Escape') touched = true }, true)
  fxBtn.addEventListener('click', () => {
    fxOn = !fxOn; label()
    try { localStorage.setItem('fx', fxOn ? 'on' : 'off') } catch {}
    fx('star', 0)
  })
  musicBtns.forEach(b => b.addEventListener('click', () => setMusic(!musicOn)))
  // 切到別的分頁就暫停，回來再繼續
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume() })
  label()
  return { fx }
})()
