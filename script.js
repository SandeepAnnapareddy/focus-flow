(() => {
  const RING_CIRCUMFERENCE = 2 * Math.PI * 100;

  const el = {
    timeDisplay: document.getElementById('timeDisplay'),
    ringProgress: document.getElementById('ringProgress'),
    startPauseBtn: document.getElementById('startPauseBtn'),
    resetBtn: document.getElementById('resetBtn'),
    skipBtn: document.getElementById('skipBtn'),
    modeTabs: document.querySelectorAll('.mode-tab'),
    currentTaskLabel: document.getElementById('currentTaskLabel'),
    streak: document.getElementById('streak'),
    taskForm: document.getElementById('taskForm'),
    taskInput: document.getElementById('taskInput'),
    taskList: document.getElementById('taskList'),
    workMins: document.getElementById('workMins'),
    shortMins: document.getElementById('shortMins'),
    longMins: document.getElementById('longMins'),
  };

  const DURKEY = 'focusflow.durations';
  const TASKKEY = 'focusflow.tasks';
  const STREAKKEY = 'focusflow.streak';
  const SELKEY = 'focusflow.selectedTask';

  let durations = JSON.parse(localStorage.getItem(DURKEY) || 'null') || {
    work: 25, short: 5, long: 15,
  };
  el.workMins.value = durations.work;
  el.shortMins.value = durations.short;
  el.longMins.value = durations.long;

  let tasks = JSON.parse(localStorage.getItem(TASKKEY) || '[]');
  let selectedTaskId = localStorage.getItem(SELKEY) || null;

  let streakData = JSON.parse(localStorage.getItem(STREAKKEY) || 'null') || { date: '', count: 0 };
  const today = new Date().toDateString();
  if (streakData.date !== today) streakData = { date: today, count: 0 };

  let mode = 'work';
  let workSessionsCompleted = 0;
  let remaining = durations.work * 60;
  let running = false;
  let timerId = null;

  function saveDurations() {
    localStorage.setItem(DURKEY, JSON.stringify(durations));
  }
  function saveTasks() {
    localStorage.setItem(TASKKEY, JSON.stringify(tasks));
  }
  function saveStreak() {
    localStorage.setItem(STREAKKEY, JSON.stringify(streakData));
  }
  function saveSelected() {
    if (selectedTaskId) localStorage.setItem(SELKEY, selectedTaskId);
    else localStorage.removeItem(SELKEY);
  }

  function formatTime(totalSeconds) {
    const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function modeColor() {
    if (mode === 'work') return '#ff6b5e';
    if (mode === 'short') return '#5ec8ff';
    return '#4ade80';
  }

  function renderTimer() {
    el.timeDisplay.textContent = formatTime(remaining);
    const total = durations[mode] * 60;
    const progress = total > 0 ? remaining / total : 0;
    el.ringProgress.style.stroke = modeColor();
    el.ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - progress));
    el.startPauseBtn.textContent = running ? 'Pause' : 'Start';

    const task = tasks.find(t => t.id === selectedTaskId);
    el.currentTaskLabel.textContent = task ? task.text : 'No task selected';
  }

  function renderStreak() {
    el.streak.textContent = `\u{1F525} ${streakData.count} session${streakData.count === 1 ? '' : 's'} today`;
  }

  function renderModeTabs() {
    el.modeTabs.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
  }

  function renderTasks() {
    el.taskList.innerHTML = '';
    if (tasks.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty-hint';
      li.textContent = 'Add a task to focus on.';
      el.taskList.appendChild(li);
      return;
    }
    tasks.forEach(task => {
      const li = document.createElement('li');
      li.className = 'task-item' + (task.id === selectedTaskId ? ' selected' : '') + (task.done ? ' done' : '');

      const check = document.createElement('input');
      check.type = 'checkbox';
      check.className = 'task-check';
      check.checked = task.done;
      check.addEventListener('click', e => e.stopPropagation());
      check.addEventListener('change', () => {
        task.done = check.checked;
        saveTasks();
        renderTasks();
      });

      const text = document.createElement('span');
      text.className = 'task-text';
      text.textContent = task.text;

      const pomos = document.createElement('span');
      pomos.className = 'task-pomos';
      pomos.textContent = task.pomos > 0 ? `\u{1F345} ${task.pomos}` : '';

      const remove = document.createElement('button');
      remove.className = 'task-remove';
      remove.textContent = '✕';
      remove.addEventListener('click', e => {
        e.stopPropagation();
        tasks = tasks.filter(t => t.id !== task.id);
        if (selectedTaskId === task.id) selectedTaskId = null;
        saveTasks();
        saveSelected();
        renderTasks();
        renderTimer();
      });

      li.addEventListener('click', () => {
        selectedTaskId = task.id;
        saveSelected();
        renderTasks();
        renderTimer();
      });

      li.appendChild(check);
      li.appendChild(text);
      li.appendChild(pomos);
      li.appendChild(remove);
      el.taskList.appendChild(li);
    });
  }

  function switchMode(newMode, { autoStart = false } = {}) {
    mode = newMode;
    remaining = durations[mode] * 60;
    running = false;
    clearInterval(timerId);
    renderModeTabs();
    renderTimer();
    if (autoStart) toggleStartPause();
  }

  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const now = ctx.currentTime;
      [660, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now + i * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.2, now + i * 0.15 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.15 + 0.4);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + i * 0.15);
        osc.stop(now + i * 0.15 + 0.4);
      });
    } catch (e) { /* audio unavailable */ }
  }

  function onSessionComplete() {
    playChime();
    running = false;
    clearInterval(timerId);

    if (mode === 'work') {
      streakData.count += 1;
      saveStreak();
      renderStreak();
      workSessionsCompleted += 1;

      const task = tasks.find(t => t.id === selectedTaskId);
      if (task) {
        task.pomos = (task.pomos || 0) + 1;
        saveTasks();
      }

      const nextMode = workSessionsCompleted % 4 === 0 ? 'long' : 'short';
      switchMode(nextMode);
    } else {
      switchMode('work');
    }
    renderTasks();
  }

  function tick() {
    remaining -= 1;
    if (remaining <= 0) {
      remaining = 0;
      renderTimer();
      onSessionComplete();
      return;
    }
    renderTimer();
  }

  function toggleStartPause() {
    running = !running;
    if (running) {
      timerId = setInterval(tick, 1000);
    } else {
      clearInterval(timerId);
    }
    renderTimer();
  }

  el.startPauseBtn.addEventListener('click', toggleStartPause);

  el.resetBtn.addEventListener('click', () => {
    running = false;
    clearInterval(timerId);
    remaining = durations[mode] * 60;
    renderTimer();
  });

  el.skipBtn.addEventListener('click', () => {
    running = false;
    clearInterval(timerId);
    onSessionComplete();
  });

  el.modeTabs.forEach(btn => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  el.taskForm.addEventListener('submit', e => {
    e.preventDefault();
    const text = el.taskInput.value.trim();
    if (!text) return;
    const task = { id: crypto.randomUUID(), text, done: false, pomos: 0 };
    tasks.push(task);
    if (!selectedTaskId) selectedTaskId = task.id;
    saveTasks();
    saveSelected();
    el.taskInput.value = '';
    renderTasks();
    renderTimer();
  });

  function bindDurationInput(input, key) {
    input.addEventListener('change', () => {
      const val = Math.max(1, Math.min(180, Number(input.value) || 1));
      input.value = val;
      durations[key] = val;
      saveDurations();
      if (mode === key && !running) {
        remaining = durations[mode] * 60;
        renderTimer();
      }
    });
  }
  bindDurationInput(el.workMins, 'work');
  bindDurationInput(el.shortMins, 'short');
  bindDurationInput(el.longMins, 'long');

  renderModeTabs();
  renderTasks();
  renderTimer();
  renderStreak();
})();
