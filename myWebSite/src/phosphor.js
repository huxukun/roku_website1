/**
 * 荧光配色预设
 * 参考 cool-retro-term 的单色荧光粉染色（chroma 着色），
 * 只作用于终端 HUD / 自检日志 / 频谱等「终端文字」，不改变全站主题。
 */

const STORAGE_KEY = 'roku-phosphor'
const DEFAULT = 'cyan'

export const PHOSPHORS = {
  cyan: { label: 'CYAN', rgb: '50, 234, 255', whiteRgb: '217, 254, 255', hex: '#32eaff' },
  green: { label: 'GREEN', rgb: '57, 255, 136', whiteRgb: '214, 255, 224', hex: '#39ff88' },
  amber: { label: 'AMBER', rgb: '255, 176, 64', whiteRgb: '255, 233, 196', hex: '#ffb040' },
  white: { label: 'WHITE', rgb: '226, 238, 245', whiteRgb: '255, 255, 255', hex: '#e2eef5' }
}

let current = DEFAULT

function readSaved() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return PHOSPHORS[saved] ? saved : DEFAULT
  } catch (error) {
    return DEFAULT
  }
}

function writeSaved(name) {
  try {
    localStorage.setItem(STORAGE_KEY, name)
  } catch (error) {
    /* 隐私模式下不可写，忽略 */
  }
}

export function setPhosphor(name, { persist = true } = {}) {
  if (!PHOSPHORS[name]) name = DEFAULT
  current = name
  document.documentElement.dataset.phosphor = name
  if (persist) writeSaved(name)
  window.dispatchEvent(new CustomEvent('phosphorChange', { detail: { name } }))
}

export function getPhosphor() {
  return PHOSPHORS[current]
}

export function getPhosphorName() {
  return current
}

export function initPhosphor() {
  // 先落地已保存的预设，再开放 UI 切换；此时不重复写 localStorage
  setPhosphor(readSaved(), { persist: false })

  // 多标签页同步
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY && PHOSPHORS[event.newValue]) {
      setPhosphor(event.newValue, { persist: false })
    }
  })
}
