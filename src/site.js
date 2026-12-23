{
  const root = document.documentElement
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  document.getElementById('theme').addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark'
    try { localStorage.setItem('theme', root.dataset.theme) } catch {}
  })

  // 右下角的置頂按鈕：往下捲超過半個畫面才出現
  const top = document.getElementById('totop')
  const reach = () => { top.parentElement.hidden = scrollY < innerHeight * .6 }
  addEventListener('scroll', reach, { passive: true }); reach()
  top.addEventListener('click', () => scrollTo({ top: 0 }))

  const copy = document.getElementById('copy')
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = '已複製' } catch { copy.textContent = '請手動選取' }
    setTimeout(() => { copy.textContent = '複製' }, 2000)
  })

  // 作品示範影片：進入畫面才播放，按鈕可以停
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  for (const v of document.querySelectorAll('.shot video')) {
    const b = v.closest('.shot').querySelector('.play')
    let stopped = calm.matches
    const label = () => { b.textContent = v.paused ? '播放示範' : '暫停' }
    v.addEventListener('play', label)
    v.addEventListener('pause', label)
    b.addEventListener('click', () => { if (v.paused) { stopped = false; v.play().catch(() => {}) } else { stopped = true; v.pause() } })
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !stopped) v.play().catch(() => {})
      else if (!e.isIntersecting) v.pause()
    }, { threshold: 0.4 }).observe(v)
  }

  // 放大看：從小影片目前的時間接著播
  const big = document.getElementById('big')
  if (big) {
    const film = big.querySelector('video')
    let from = null, wasPlaying = false
    const show = shot => {
      from = shot.querySelector('video')
      wasPlaying = !from.paused
      from.pause()
      document.getElementById('bigname').textContent = shot.querySelector('.zoom').dataset.name
      film.poster = from.poster
      film.src = from.currentSrc || from.src
      film.currentTime = from.currentTime
      big.showModal()
      film.play().catch(() => {})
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
