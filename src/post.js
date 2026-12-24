// 寄信：小兔把信投進信箱，信就飛到「聯絡我」的信紙上，貼上郵票、蓋上郵戳。
{
  const U = 3, R = 2, card = document.querySelector('.letter'), stamp = card.querySelector('.stamp')
  const post = document.createElement('canvas'), g = post.getContext('2d')
  post.id = 'post'; post.width = 22; post.height = 28; post.setAttribute('aria-hidden', 'true'); document.body.append(post)
  const fly = document.createElement('i')
  fly.id = 'fly'; fly.hidden = true; document.body.append(fly)
  let done = null

  // 信箱和小路的終點：就在信紙右邊，但不要被置頂按鈕蓋到
  lane.dock = () => {
    const b = card.getBoundingClientRect()
    return Math.min(b.bottom + scrollY - 24, document.documentElement.scrollHeight - 140)
  }
  function draw() {
    post.hidden = !lane.on.matches
    if (post.hidden) return
    post.style.left = lane.x() - 32 * R + 'px'; post.style.top = lane.dock() - 27 * R + 'px'
    g.clearRect(0, 0, 22, 28); g.fillStyle = 'rgba(10,30,20,.3)'; g.fillRect(3, 27, 12, 1)
    lane.box(g, 2, 26, lane.sent)
  }
  const from = () => { // 信從哪裡飛出來
    if (lane.on.matches) return [lane.x() - 60, lane.dock() - 44]
    const e = document.querySelector('[data-scene=mail]').getBoundingClientRect()
    return [(Math.round(Math.ceil(e.width / U) * .6) + 28) * U, e.top + scrollY + 36]
  }
  lane.deliver = on => {
    if (done === on) return
    const first = done === null; done = on
    fly.getAnimations().forEach(a => a.cancel()); fly.hidden = true
    if (!on || lane.calm.matches || (first && !lane.on.matches && scrollY < 40)) { card.classList.toggle('got', on); return }
    const [x, y] = from(), b = stamp.getBoundingClientRect(), tx = b.left + b.width / 2 - 18, ty = b.top + scrollY + b.height / 2 - 12
    const at = (k, up, turn, size) => ({ transform: `translate(${x + (tx - x) * k}px,${y + (ty - y) * k - up}px) rotate(${turn}deg) scale(${size})` })
    fly.hidden = false
    fly.animate([at(0, 0, 0, .5), at(.2, 50, -14, 1.1), at(.55, 74, 10, 1.5), at(1, 0, 0, 1.2)], { duration: 1000, easing: 'ease-in-out' })
      .finished.then(() => { fly.hidden = true; card.classList.add('got') }, () => {})
  }
  lane.mail = () => { draw(); lane.deliver(lane.sent) }
  lane.on.addEventListener('change', draw)
  new ResizeObserver(draw).observe(document.body)
  if (lane.calm.matches) card.classList.add('got')
}
