(() => {
  const BASE_TITLE = "Contatore Regressivo";
  const RADIUS = 98;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  const timerCard = document.querySelector(".timer-card");
  const timeDisplay = document.getElementById("time-display");
  const statusText = document.getElementById("status-text");
  const progressCircle = document.getElementById("progress-circle");

  const hoursInput = document.getElementById("hours-input");
  const minutesInput = document.getElementById("minutes-input");
  const secondsInput = document.getElementById("seconds-input");
  const presetButtons = Array.from(document.querySelectorAll(".preset-btn"));

  const startPauseBtn = document.getElementById("start-pause-btn");
  const resetBtn = document.getElementById("reset-btn");
  const soundToggleBtn = document.getElementById("sound-toggle");
  const soundLabel = document.getElementById("sound-label");

  progressCircle.style.strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;

  let initialSeconds = 300;
  let remainingSeconds = 300;
  let targetEndTime = null;
  let intervalId = null;
  let isRunning = false;
  let soundEnabled = true;

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function formatTime(totalSeconds) {
    const safeSeconds = Math.max(0, Math.floor(totalSeconds));
    const hrs = Math.floor(safeSeconds / 3600);
    const mins = Math.floor((safeSeconds % 3600) / 60);
    const secs = safeSeconds % 60;
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }

  function clampInput(input, max) {
    const parsed = parseInt(input.value, 10);
    if (Number.isNaN(parsed) || parsed < 0) {
      input.value = "0";
      return 0;
    }
    if (parsed > max) {
      input.value = String(max);
      return max;
    }
    input.value = String(parsed);
    return parsed;
  }

  function readSecondsFromInputs() {
    const hrs = clampInput(hoursInput, 99);
    const mins = clampInput(minutesInput, 59);
    const secs = clampInput(secondsInput, 59);
    return hrs * 3600 + mins * 60 + secs;
  }

  function writeSecondsToInputs(totalSeconds) {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    hoursInput.value = String(hrs);
    minutesInput.value = String(mins);
    secondsInput.value = String(secs);
  }

  function updatePresetHighlight(seconds) {
    presetButtons.forEach((btn) => {
      const btnSeconds = Number(btn.dataset.seconds);
      btn.classList.toggle("is-active", btnSeconds === seconds);
    });
  }

  function setInputsDisabled(disabled) {
    hoursInput.disabled = disabled;
    minutesInput.disabled = disabled;
    secondsInput.disabled = disabled;
    presetButtons.forEach((btn) => {
      btn.disabled = disabled;
    });
  }

  function updateProgressRing() {
    if (initialSeconds <= 0) {
      progressCircle.style.strokeDashoffset = String(CIRCUMFERENCE);
      return;
    }
    const progress = remainingSeconds / initialSeconds;
    const offset = CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, progress)));
    progressCircle.style.strokeDashoffset = String(offset);
  }

  function updateUI() {
    const formatted = formatTime(remainingSeconds);
    timeDisplay.textContent = formatted;
    updateProgressRing();

    const isWarning = isRunning && remainingSeconds > 0 && remainingSeconds <= 10;
    const isFinished = !isRunning && remainingSeconds === 0 && initialSeconds > 0;

    timerCard.classList.toggle("is-warning", isWarning);
    timerCard.classList.toggle("is-finished", isFinished);

    if (isRunning) {
      document.title = `${formatted} - ${BASE_TITLE}`;
      startPauseBtn.textContent = "Pausa";
      startPauseBtn.classList.add("is-running");
      statusText.textContent = "Conteggio in corso...";
    } else if (isFinished) {
      document.title = `Tempo scaduto! - ${BASE_TITLE}`;
      startPauseBtn.textContent = "Avvia";
      startPauseBtn.classList.remove("is-running");
      statusText.textContent = "Tempo scaduto!";
    } else if (remainingSeconds < initialSeconds && remainingSeconds > 0) {
      document.title = `${formatted} (In pausa) - ${BASE_TITLE}`;
      startPauseBtn.textContent = "Riprendi";
      startPauseBtn.classList.remove("is-running");
      statusText.textContent = "In pausa";
    } else {
      document.title = BASE_TITLE;
      startPauseBtn.textContent = "Avvia";
      startPauseBtn.classList.remove("is-running");
      statusText.textContent = initialSeconds > 0 ? "Pronto per iniziare" : "Imposta una durata";
    }

    startPauseBtn.disabled = !isRunning && remainingSeconds <= 0;
  }

  function playCompletionSound() {
    if (!soundEnabled) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      const ctx = new AudioContextClass();
      const notes = [880, 1046.5, 1318.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startAt = ctx.currentTime + idx * 0.16;

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, startAt);

        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.18, startAt + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.28);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + 0.3);
      });
    } catch {
      // Ignora errori di riproduzione se il browser blocca l'audio automatico.
    }
  }

  function stopInterval() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function finishTimer() {
    stopInterval();
    isRunning = false;
    remainingSeconds = 0;
    targetEndTime = null;
    setInputsDisabled(false);
    updateUI();
    playCompletionSound();
  }

  function tick() {
    if (!isRunning || targetEndTime === null) return;
    const msLeft = targetEndTime - Date.now();
    const nextRemaining = Math.ceil(msLeft / 1000);

    if (nextRemaining <= 0) {
      finishTimer();
      return;
    }

    if (nextRemaining !== remainingSeconds) {
      remainingSeconds = nextRemaining;
      updateUI();
    }
  }

  function startTimer() {
    if (remainingSeconds <= 0) return;
    isRunning = true;
    targetEndTime = Date.now() + remainingSeconds * 1000;
    setInputsDisabled(true);
    updateUI();
    stopInterval();
    intervalId = setInterval(tick, 200);
  }

  function pauseTimer() {
    if (!isRunning) return;
    tick();
    stopInterval();
    isRunning = false;
    targetEndTime = null;
    setInputsDisabled(false);
    updateUI();
  }

  function resetTimer() {
    stopInterval();
    isRunning = false;
    targetEndTime = null;
    initialSeconds = readSecondsFromInputs();
    remainingSeconds = initialSeconds;
    setInputsDisabled(false);
    updateUI();
  }

  function applyDuration(seconds) {
    if (isRunning) return;
    initialSeconds = Math.max(0, seconds);
    remainingSeconds = initialSeconds;
    writeSecondsToInputs(initialSeconds);
    updatePresetHighlight(initialSeconds);
    updateUI();
  }

  startPauseBtn.addEventListener("click", () => {
    if (isRunning) {
      pauseTimer();
    } else {
      startTimer();
    }
  });

  resetBtn.addEventListener("click", resetTimer);

  presetButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const seconds = Number(btn.dataset.seconds);
      applyDuration(seconds);
    });
  });

  [hoursInput, minutesInput, secondsInput].forEach((input) => {
    input.addEventListener("input", () => {
      if (isRunning) return;
      const total = readSecondsFromInputs();
      initialSeconds = total;
      remainingSeconds = total;
      updatePresetHighlight(total);
      updateUI();
    });
  });

  soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggleBtn.setAttribute("aria-pressed", String(soundEnabled));
    soundToggleBtn.title = soundEnabled ? "Segnale acustico attivo" : "Segnale acustico disattivato";
    soundLabel.textContent = soundEnabled ? "Audio: ON" : "Audio: OFF";
  });

  document.addEventListener("keydown", (event) => {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === "INPUT") return;

    if (event.code === "Space") {
      event.preventDefault();
      if (isRunning) {
        pauseTimer();
      } else if (remainingSeconds > 0) {
        startTimer();
      }
    } else if (event.key.toLowerCase() === "r") {
      resetTimer();
    }
  });

  updateUI();
})();
