/**
 * 轻量 CRT 氛围层
 * 参考 cool-retro-term 的滚动亮带（randomPass）、水平同步错位（horizontalSync）
 * 与轻微闪烁（flickering），用纯 CSS 合成层实现，不逐帧占用主线程。
 * 仅 synth 风格显示；prefers-reduced-motion 下完全关闭。
 */

const SYNC_MIN_MS = 7000
const SYNC_MAX_MS = 16000
const SYNC_DURATION_MS = 260

let layer = null
let syncTimer = null
let reduced = false

function prefersReduced() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch (error) {
    return false
  }
}

function scheduleSync() {
  window.clearTimeout(syncTimer)
  if (reduced) return
  const wait = SYNC_MIN_MS + Math.random() * (SYNC_MAX_MS - SYNC_MIN_MS)
  syncTimer = window.setTimeout(() => {
    if (!document.hidden && layer) {
      const tear = layer.querySelector('.crt-ambience__tear')
      if (tear) tear.style.top = `${12 + Math.random() * 76}%`
      layer.classList.remove('is-syncing')
      // 强制回流一次，确保同一动画可以重复播放
      void layer.offsetHeight
      layer.classList.add('is-syncing')
      window.setTimeout(() => layer.classList.remove('is-syncing'), SYNC_DURATION_MS)
    }
    scheduleSync()
  }, wait)
}

export function initCrtAmbience() {
  if (layer || document.getElementById('crt-ambience')) return

  layer = document.createElement('div')
  layer.id = 'crt-ambience'
  layer.className = 'crt-ambience'
  layer.setAttribute('aria-hidden', 'true')
  layer.innerHTML = `
    <div class="crt-ambience__band"></div>
    <div class="crt-ambience__tear"></div>
    <div class="crt-ambience__flicker"></div>
  `
  document.body.appendChild(layer)

  reduced = prefersReduced()
  scheduleSync()

  try {
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (event) => {
      reduced = event.matches
      if (reduced) window.clearTimeout(syncTimer)
      else scheduleSync()
    })
  } catch (error) {
    /* 旧浏览器不支持 addEventListener，降级为静态判断 */
  }
}
