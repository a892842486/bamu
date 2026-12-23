// 首頁右邊的小路：hero.js、edges.js、road.js 共用的位置與狀態。
// 螢幕夠寬才有路，手機沒有空間，維持交界處各自的小風景。
const lane = {
  on: matchMedia('(min-width:1000px)'),
  calm: matchMedia('(prefers-reduced-motion: reduce)'),
  // 路中心的水平位置（px）：內容右緣和視窗右緣的中間
  x() {
    const right = document.getElementById('works').getBoundingClientRect().right
    return Math.round(right + Math.min((document.documentElement.clientWidth - right) / 2, 110))
  },
  // 信箱：x 是左緣，y 是地面，up 是旗子有沒有舉起來
  box(c, x, y, up) {
    const r = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h) }
    r(6, -8, 3, 9, '#8a6046'); r(0, -18, 16, 11, '#d0493a'); r(1, -19, 14, 1, '#d0493a'); r(13, -18, 3, 11, '#a83a31'); r(2, -14, 7, 2, '#5c2a2a')
    if (up) { r(12, -25, 2, 9, '#ffd24a'); r(14, -25, 4, 3, '#ffd24a') } else r(9, -16, 5, 2, '#ffd24a')
  },
  sent: matchMedia('(prefers-reduced-motion: reduce)').matches, // 信寄出去了沒
}
