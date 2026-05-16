const MODES = {
  focus: { label: '专注时间', minutes: 25, notify: '专注完成！', notifyBody: '休息一下吧 ☕' },
  short: { label: '短休息',   minutes: 5,  notify: '休息结束',   notifyBody: '继续专注吧 💪' },
  long:  { label: '长休息',   minutes: 15, notify: '长休息结束', notifyBody: '精力满满，继续！🚀' }
}

const CIRCUMFERENCE = 2 * Math.PI * 88  // r=88

let currentMode = 'focus'
let totalSeconds = MODES.focus.minutes * 60
let remaining = totalSeconds
let running = false
let timer = null
let todayKey = new Date().toDateString()

// Stats stored in localStorage
function loadStats() {
  const saved = JSON.parse(localStorage.getItem('pomodoroStats') || '{}')
  if (saved.todayKey !== todayKey) {
    saved.today = 0
    saved.todayKey = todayKey
  }
  return { today: saved.today || 0, total: saved.total || 0, todayKey }
}

function saveStats(stats) {
  localStorage.setItem('pomodoroStats', JSON.stringify(stats))
}

let stats = loadStats()

// DOM refs
const timeDisplay = document.getElementById('timeDisplay')
const modeLabel   = document.getElementById('modeLabel')
const progressCircle = document.getElementById('progressCircle')
const btnMain     = document.getElementById('btnMain')
const btnReset    = document.getElementById('btnReset')
const btnSkip     = document.getElementById('btnSkip')
const todayCount  = document.getElementById('todayCount')
const totalCount  = document.getElementById('totalCount')
const tomatoRow   = document.getElementById('tomatoRow')
const tabs        = document.querySelectorAll('.tab')

function formatTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, '0')
  const sec = (s % 60).toString().padStart(2, '0')
  return `${m}:${sec}`
}

function updateProgress() {
  const ratio = remaining / totalSeconds
  const offset = CIRCUMFERENCE * (1 - ratio)
  progressCircle.style.strokeDashoffset = offset
  progressCircle.style.strokeDasharray = CIRCUMFERENCE
}

function render() {
  timeDisplay.textContent = formatTime(remaining)
  modeLabel.textContent = MODES[currentMode].label
  updateProgress()
  btnMain.textContent = running ? '暂停' : (remaining < totalSeconds ? '继续' : '开始')
  todayCount.textContent = stats.today
  totalCount.textContent = stats.total
}

function renderTomatoes() {
  tomatoRow.innerHTML = ''
  const count = Math.min(stats.today, 8)
  for (let i = 0; i < count; i++) {
    const span = document.createElement('span')
    span.className = 'tomato-icon'
    span.textContent = '🍅'
    tomatoRow.appendChild(span)
  }
  if (stats.today > 8) {
    const more = document.createElement('span')
    more.className = 'tomato-icon'
    more.textContent = `+${stats.today - 8}`
    more.style.fontSize = '12px'
    more.style.color = 'var(--text-dim)'
    more.style.alignSelf = 'center'
    tomatoRow.appendChild(more)
  }
}

function setMode(mode) {
  clearInterval(timer)
  running = false
  currentMode = mode
  totalSeconds = MODES[mode].minutes * 60
  remaining = totalSeconds
  document.body.dataset.mode = mode
  tabs.forEach(t => t.classList.toggle('active', t.dataset.mode === mode))
  render()
}

function onComplete() {
  running = false
  clearInterval(timer)

  if (currentMode === 'focus') {
    stats.today++
    stats.total++
    saveStats(stats)
    renderTomatoes()
  }

  const m = MODES[currentMode]
  window.electronAPI?.notify(m.notify, m.notifyBody)

  // Auto switch
  if (currentMode === 'focus') {
    setMode(stats.today % 4 === 0 ? 'long' : 'short')
  } else {
    setMode('focus')
  }
}

function tick() {
  remaining--
  if (remaining <= 0) {
    remaining = 0
    render()
    onComplete()
  } else {
    render()
  }
}

function toggleTimer() {
  if (running) {
    clearInterval(timer)
    running = false
  } else {
    running = true
    timer = setInterval(tick, 1000)
  }
  render()
}

function resetTimer() {
  clearInterval(timer)
  running = false
  remaining = totalSeconds
  render()
}

function skipTimer() {
  clearInterval(timer)
  running = false
  onComplete()
}

// Events
btnMain.addEventListener('click', toggleTimer)
btnReset.addEventListener('click', resetTimer)
btnSkip.addEventListener('click', skipTimer)

tabs.forEach(tab => {
  tab.addEventListener('click', () => setMode(tab.dataset.mode))
})

document.getElementById('btnClose').addEventListener('click', () => {
  window.electronAPI?.closeWindow()
})
document.getElementById('btnMinimize').addEventListener('click', () => {
  window.electronAPI?.minimizeWindow()
})

// Init
document.body.dataset.mode = currentMode
render()
renderTomatoes()
