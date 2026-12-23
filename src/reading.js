{
  const q = document.getElementById('q'), count = document.getElementById('count')
  const books = [...document.querySelectorAll('#books .book')], years = [...document.querySelectorAll('.years button')]
  let year = ''
  const run = () => {
    const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
    let n = 0
    books.forEach((b, i) => {
      const text = b.dataset.t + ' ' + (window.NOTES?.[i] || '')
      const ok = (!year || b.dataset.y === year) && words.every(w => text.includes(w))
      b.hidden = !ok
      n += ok
    })
    count.textContent = n ? `${n} 篇` : '找不到，換個關鍵字試試'
  }
  q.addEventListener('input', run)
  for (const y of years) y.addEventListener('click', () => {
    year = y.dataset.y
    years.forEach(o => o.setAttribute('aria-pressed', o === y))
    run()
  })
  run()
}
