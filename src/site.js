{
  const root = document.documentElement
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  document.getElementById('theme').addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark'
    try { localStorage.setItem('theme', root.dataset.theme) } catch {}
  })

  // 右下角的置頂按鈕：往下捲約三分之一個畫面就出現
  const top = document.getElementById('totop')
  const reach = () => { top.parentElement.hidden = scrollY < innerHeight * .35 }
  addEventListener('scroll', reach, { passive: true }); reach()
  top.addEventListener('click', () => scrollTo({ top: 0 }))

  const copy = document.getElementById('copy')
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = '已複製' } catch { copy.textContent = '請手動選取' }
    setTimeout(() => { copy.textContent = '複製' }, 2000)
  })

  // 作品示範影片：進入畫面、而且是台上那一件才播放，按鈕可以停
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const films = [...document.querySelectorAll('.shot video')].map(v => {
    const b = v.closest('.shot').querySelector('.play'), f = { near: false, stopped: calm.matches }
    const label = () => { b.textContent = v.paused ? '播放示範' : '暫停' }
    f.sync = () => {
      const show = f.near && (!root.classList.contains('js') || v.closest('.work').classList.contains('on'))
      if (show && !f.stopped) v.play().catch(() => {})
      else if (!show) v.pause()
    }
    v.addEventListener('play', label)
    v.addEventListener('pause', label)
    b.addEventListener('click', () => { if (v.paused) { f.stopped = false; v.play().catch(() => {}) } else { f.stopped = true; v.pause() } })
    new IntersectionObserver(([e]) => { f.near = e.isIntersecting; f.sync() }, { threshold: 0.4 }).observe(v)
    return f
  })

  // 作品區：一次看一件，用選單、左右按鈕、星星或網址切換
  const stage = document.querySelector('.stage')
  if (stage) {
    const works = [...stage.children], tabs = [...document.querySelectorAll('.tab')], pick = document.querySelector('.pick')
    let now = 0
    const show = i => {
      now = (i + works.length) % works.length
      works.forEach((w, k) => w.classList.toggle('on', k === now))
      tabs.forEach((b, k) => b.setAttribute('aria-pressed', k === now))
      document.getElementById('nth').textContent = `${now + 1} / ${works.length}`
      const b = tabs[now]
      pick.scrollTo({ left: b.offsetLeft - (pick.clientWidth - b.offsetWidth) / 2 })
      films.forEach(f => f.sync())
    }
    const choose = i => { show(i); history.replaceState(null, '', '#' + works[now].id) }
    const find = hash => works.findIndex(w => '#' + w.id === hash)
    const go = (hash, behavior = 'auto') => { const i = find(hash); if (i >= 0) { show(i); document.getElementById('works').scrollIntoView({ behavior }) } }
    root.classList.add('js')
    pick.hidden = document.querySelector('.turn').hidden = false
    tabs.forEach((b, i) => b.addEventListener('click', () => choose(i)))
    document.getElementById('prev').addEventListener('click', () => choose(now - 1))
    document.getElementById('next').addEventListener('click', () => choose(now + 1))
    for (const a of document.querySelectorAll('a[href^="#"]')) if (find(a.hash) >= 0) a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault(); history.pushState(null, '', a.hash); go(a.hash)
    })
    addEventListener('popstate', () => go(location.hash))
    show(Math.max(0, find(location.hash)))
    // 從網址直接打開某件作品：停在「作品」標題，讓人看得到上面的選單。
    // 瀏覽器載入完會自己再捲一次，所以載入後要再對齊；訪客已經動過就不打擾
    if (find(location.hash) >= 0) {
      let moved = false
      for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, () => { moved = true }, { once: true, passive: true })
      const align = () => { if (!moved) go(location.hash, 'instant') }
      align()
      addEventListener('load', () => { requestAnimationFrame(align); setTimeout(align, 300) })
      document.fonts.ready.then(align)
    }
  }

  // 放大看：影片從目前的時間接著播，圖片就放大目前這一張（有深淺兩張時是看得到的那張）
  const big = document.getElementById('big')
  if (big) {
    const film = big.querySelector('video'), photo = big.querySelector('img')
    let from = null, wasPlaying = false
    const show = shot => {
      from = shot.querySelector('video')
      film.hidden = !from; photo.hidden = !!from
      wasPlaying = !!from && !from.paused
      document.getElementById('bigname').textContent = shot.querySelector('.zoom').dataset.name
      if (from) {
        from.pause()
        film.poster = from.poster
        film.src = from.currentSrc || from.src
        film.currentTime = from.currentTime
      } else {
        const now = [...shot.querySelectorAll('img')].find(m => m.offsetWidth)
        photo.src = now.src; photo.alt = now.alt
      }
      big.showModal()
      if (from) film.play().catch(() => {})
    }
    for (const b of document.querySelectorAll('.zoom')) b.addEventListener('click', () => show(b.closest('.shot')))
    // 沒有線上網站可開的作品，點影片就放大
    for (const a of document.querySelectorAll('.shot a[data-zoom]')) a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      show(a.closest('.shot'))
    })
    document.getElementById('bigclose').addEventListener('click', () => big.close())
    big.addEventListener('click', e => { if (e.target === big) big.close() })
    big.addEventListener('close', () => { film.pause(); if (wasPlaying) from.play().catch(() => {}) })
  }
}
