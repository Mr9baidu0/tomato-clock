// Timer state machine
const PHASES = { IDLE: 'idle', WORK: 'work', SHORT_BREAK: 'shortBreak', LONG_BREAK: 'longBreak' };

const state = {
  phase: PHASES.IDLE,
  running: false,
  remaining: 25 * 60,       // seconds
  total: 25 * 60,
  completedPomodoros: 0,    // in current session (resets for long break calc)
  settings: { work: 25, shortBreak: 5, longBreak: 15, longBreakInterval: 4, soundEnabled: true, notificationEnabled: true },
  history: []
};

// DOM refs
const $countdown = document.getElementById('countdown');
const $phaseLabel = document.getElementById('phase-label');
const $sessionCount = document.getElementById('session-count');
const $ring = document.getElementById('ring');
const $btnStart = document.getElementById('btn-start');
const $btnReset = document.getElementById('btn-reset');
const $btnSkip = document.getElementById('btn-skip');

const RING_CIRCUMFERENCE = 2 * Math.PI * 90; // ~565.49

let timerInterval = null;

// --- Audio ---
let audioCtx = null;
function playBeep() {
  if (!state.settings.soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = 880;
    osc.type = 'sine';
    gain.gain.value = 0.3;
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
    osc.stop(audioCtx.currentTime + 0.3);
  } catch (e) { /* ignore */ }
}

// --- Display ---
function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function updateDisplay() {
  $countdown.textContent = fmtTime(state.remaining);
  const progress = state.total > 0 ? state.remaining / state.total : 1;
  $ring.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);

  switch (state.phase) {
    case PHASES.IDLE:
      $phaseLabel.textContent = '准备开始';
      $ring.style.stroke = '#e94560';
      break;
    case PHASES.WORK:
      $phaseLabel.textContent = '专注工作';
      $ring.style.stroke = '#e94560';
      break;
    case PHASES.SHORT_BREAK:
      $phaseLabel.textContent = '短休息';
      $ring.style.stroke = '#4ecca3';
      break;
    case PHASES.LONG_BREAK:
      $phaseLabel.textContent = '长休息';
      $ring.style.stroke = '#4ecca3';
      break;
  }

  if (state.phase !== PHASES.IDLE && state.completedPomodoros > 0) {
    $sessionCount.textContent = `已完成 ${state.completedPomodoros} 个番茄`;
  } else {
    $sessionCount.textContent = '';
  }

  // Tray tooltip
  if (state.running) {
    const phaseName = state.phase === PHASES.WORK ? '工作' : '休息';
    window.electronAPI.updateTray(`${phaseName} - ${fmtTime(state.remaining)}`);
  } else {
    window.electronAPI.updateTray('番茄钟');
  }
}

// --- Phase transitions ---
function setPhase(phase) {
  state.phase = phase;
  switch (phase) {
    case PHASES.WORK:
      state.total = state.settings.work * 60;
      break;
    case PHASES.SHORT_BREAK:
      state.total = state.settings.shortBreak * 60;
      break;
    case PHASES.LONG_BREAK:
      state.total = state.settings.longBreak * 60;
      break;
    default:
      state.total = state.settings.work * 60;
  }
  state.remaining = state.total;
  updateDisplay();
}

function onPhaseComplete() {
  playBeep();

  if (state.phase === PHASES.WORK) {
    state.completedPomodoros++;
    const record = {
      type: 'work',
      date: new Date().toISOString(),
      duration: state.total
    };
    state.history.push(record);
    window.electronAPI.addHistory(record).then(history => {
      state.history = history;
      if (typeof updateHistoryPanel === 'function') updateHistoryPanel();
    });
    window.electronAPI.showNotification({ title: '番茄钟', body: '工作完成！休息一下吧。' });

    if (state.completedPomodoros % state.settings.longBreakInterval === 0) {
      setPhase(PHASES.LONG_BREAK);
    } else {
      setPhase(PHASES.SHORT_BREAK);
    }
  } else {
    window.electronAPI.showNotification({ title: '番茄钟', body: '休息结束，开始工作吧！' });
    setPhase(PHASES.WORK);
  }
  updateDisplay();
}

// --- Controls ---
function startTimer() {
  if (state.phase === PHASES.IDLE) {
    setPhase(PHASES.WORK);
  }
  state.running = true;
  $btnStart.textContent = '暂停';
  $btnStart.classList.add('running');

  timerInterval = setInterval(() => {
    state.remaining--;
    updateDisplay();
    if (state.remaining <= 0) {
      onPhaseComplete();
    }
  }, 1000);
}

function pauseTimer() {
  state.running = false;
  clearInterval(timerInterval);
  timerInterval = null;
  $btnStart.textContent = '开始';
  $btnStart.classList.remove('running');
  updateDisplay();
}

function resetTimer() {
  pauseTimer();
  state.phase = PHASES.IDLE;
  state.completedPomodoros = 0;
  setPhase(PHASES.IDLE);
  updateDisplay();
}

function skipPhase() {
  if (state.phase === PHASES.IDLE) return;
  if (state.running) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  state.remaining = 0;
  onPhaseComplete();
  if (state.running) {
    // restart interval after phase change
    timerInterval = setInterval(() => {
      state.remaining--;
      updateDisplay();
      if (state.remaining <= 0) onPhaseComplete();
    }, 1000);
  }
}

$btnStart.addEventListener('click', () => {
  if (state.running) pauseTimer();
  else startTimer();
});

$btnReset.addEventListener('click', resetTimer);
$btnSkip.addEventListener('click', skipPhase);

// --- Settings update ---
function applySettings(settings) {
  state.settings = settings;
  if (state.phase === PHASES.IDLE) {
    setPhase(PHASES.IDLE);
  }
  updateDisplay();
}

// --- Init ---
async function initTimer() {
  const data = await window.electronAPI.loadData();
  state.settings = data.settings;
  state.history = data.history || [];
  setPhase(PHASES.IDLE);
  updateDisplay();
  updateHistoryPanel();
}

initTimer();
