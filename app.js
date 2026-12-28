/**
 * Morning Bloom — Interactive V60 Brew Ratio Calculator, Live Pour Timer & Dial-In Guide
 * Pure Vanilla JS, zero external dependencies.
 */
(function () {
  'use strict';

  const ROAST_PROFILES = {
    light: {
      label: 'Light',
      tempC: 94,
      tempF: 201,
      grind: 'Medium-Fine',
      note: 'Light-roasted washed coffees are denser and reward hotter water (94°C / 201°F) with a medium-fine grind.'
    },
    medium: {
      label: 'Medium',
      tempC: 92,
      tempF: 198,
      grind: 'Medium-Fine',
      note: 'Medium roasts balance sweetness and body nicely around 92°C / 198°F with steady, gentle pours.'
    },
    dark: {
      label: 'Dark',
      tempC: 88,
      tempF: 190,
      grind: 'Medium',
      note: 'Darker roasts are more soluble — slightly cooler water (88°C / 190°F) and a coarser grind prevent harshness.'
    }
  };

  const state = {
    dose: 15,
    ratio: 16,
    roast: 'light',
    elapsedSeconds: 0,
    timerId: null
  };

  const TOTAL_BREW_SECONDS = 180; // 3:00 target drawdown

  // Elements
  const doseSlider = document.getElementById('dose-slider');
  const doseDisplay = document.getElementById('dose-display');
  const roastNoteEl = document.getElementById('roast-note');

  const outDose = document.getElementById('out-dose');
  const outWater = document.getElementById('out-water');
  const outTemp = document.getElementById('out-temp');
  const outGrind = document.getElementById('out-grind');

  const stageWeights = [
    document.getElementById('stage-weight-0'),
    document.getElementById('stage-weight-1'),
    document.getElementById('stage-weight-2'),
    document.getElementById('stage-weight-3')
  ];
  const stageItems = Array.from(document.querySelectorAll('.stage-item'));

  const timerClock = document.getElementById('timer-clock');
  const timerTargetWeight = document.getElementById('timer-target-weight');
  const timerStageLabel = document.getElementById('timer-stage-label');
  const timerProgress = document.getElementById('timer-progress');
  const btnTimerToggle = document.getElementById('btn-timer-toggle');
  const btnTimerReset = document.getElementById('btn-timer-reset');

  const ctaSummaryRecipe = document.getElementById('cta-summary-recipe');
  const dynamicSheetLinks = Array.from(document.querySelectorAll('[data-sheet-link]'));

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function computeStages(dose, totalWater) {
    const bloom = Math.min(Math.round(dose * 3), Math.round(totalWater * 0.25));
    const pour1 = Math.round(totalWater * 0.6);
    const pour2 = Math.round(totalWater * 0.82);
    const finalPour = totalWater;
    return [
      { start: 0, end: 45, name: 'Bloom', weight: bloom },
      { start: 45, end: 85, name: 'First Pour', weight: pour1 },
      { start: 85, end: 125, name: 'Second Pour', weight: pour2 },
      { start: 125, end: TOTAL_BREW_SECONDS, name: 'Final Pour & Drawdown', weight: finalPour }
    ];
  }

  function updateCalculatorUI() {
    const totalWater = state.dose * state.ratio;
    const roastInfo = ROAST_PROFILES[state.roast] || ROAST_PROFILES.light;
    const stages = computeStages(state.dose, totalWater);

    if (doseDisplay) doseDisplay.textContent = `${state.dose}g`;
    if (doseSlider && Number(doseSlider.value) !== state.dose) {
      doseSlider.value = String(state.dose);
    }

    if (outDose) outDose.textContent = `${state.dose}g`;
    if (outWater) outWater.textContent = `${totalWater}g`;
    if (outTemp) outTemp.textContent = `${roastInfo.tempC}°C`;
    if (outGrind) outGrind.textContent = roastInfo.grind;
    if (roastNoteEl) roastNoteEl.textContent = roastInfo.note;

    stages.forEach((stage, idx) => {
      if (stageWeights[idx]) {
        stageWeights[idx].textContent = `${stage.weight}g`;
      }
    });

    // Update serving preset aria-pressed state
    document.querySelectorAll('[data-preset-dose]').forEach((btn) => {
      const presetDose = Number(btn.getAttribute('data-preset-dose'));
      btn.setAttribute('aria-pressed', String(presetDose === state.dose));
    });

    // Update CTA summary and dynamically append non-PII recipe query params
    if (ctaSummaryRecipe) {
      ctaSummaryRecipe.textContent = `${state.dose}g coffee · ${totalWater}g water (1:${state.ratio}) · ${roastInfo.label} roast (${roastInfo.tempC}°C)`;
    }

    const params = new URLSearchParams({
      dose: String(state.dose),
      ratio: String(state.ratio),
      roast: state.roast
    });
    const sheetHref = `/thank-you.html?${params.toString()}`;
    dynamicSheetLinks.forEach((link) => {
      link.setAttribute('href', sheetHref);
    });

    updateTimerUI(stages);
  }

  function updateTimerUI(stages) {
    const activeStages = stages || computeStages(state.dose, state.dose * state.ratio);
    const secs = state.elapsedSeconds;

    if (timerClock) timerClock.textContent = formatTime(secs);

    const pct = Math.min(100, (secs / TOTAL_BREW_SECONDS) * 100);
    if (timerProgress) timerProgress.style.width = `${pct}%`;

    let activeIndex = activeStages.findIndex((s) => secs >= s.start && secs < s.end);
    if (secs >= TOTAL_BREW_SECONDS) {
      activeIndex = activeStages.length; // Finished
    }

    stageItems.forEach((item, idx) => {
      item.classList.toggle('is-active', state.elapsedSeconds > 0 && idx === activeIndex);
      item.classList.toggle('is-done', state.elapsedSeconds > 0 && idx < activeIndex);
    });

    if (secs === 0) {
      if (timerStageLabel) timerStageLabel.textContent = 'Ready to bloom';
      if (timerTargetWeight) timerTargetWeight.textContent = `${activeStages[0].weight}g`;
    } else if (activeIndex >= activeStages.length) {
      if (timerStageLabel) timerStageLabel.textContent = 'Brew complete — enjoy';
      if (timerTargetWeight) timerTargetWeight.textContent = `${activeStages[3].weight}g`;
    } else {
      const current = activeStages[activeIndex];
      if (timerStageLabel) timerStageLabel.textContent = current.name;
      if (timerTargetWeight) timerTargetWeight.textContent = `${current.weight}g`;
    }
  }

  function stopTimer() {
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
    if (btnTimerToggle) {
      btnTimerToggle.textContent = state.elapsedSeconds > 0 ? 'Resume Timer' : 'Start Timer';
    }
  }

  function toggleTimer() {
    if (state.timerId !== null) {
      stopTimer();
      return;
    }
    if (state.elapsedSeconds >= TOTAL_BREW_SECONDS) {
      state.elapsedSeconds = 0;
    }
    if (btnTimerToggle) btnTimerToggle.textContent = 'Pause';
    state.timerId = window.setInterval(() => {
      state.elapsedSeconds += 1;
      updateTimerUI();
      if (state.elapsedSeconds >= TOTAL_BREW_SECONDS) {
        stopTimer();
        if (btnTimerToggle) btnTimerToggle.textContent = 'Brew Again';
      }
    }, 1000);
  }

  function resetTimer() {
    stopTimer();
    state.elapsedSeconds = 0;
    if (btnTimerToggle) btnTimerToggle.textContent = 'Start Timer';
    updateTimerUI();
  }

  // Event bindings: presets, slider, roast, strength
  document.querySelectorAll('[data-preset-dose]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.dose = Number(btn.getAttribute('data-preset-dose'));
      updateCalculatorUI();
    });
  });

  if (doseSlider) {
    doseSlider.addEventListener('input', (event) => {
      state.dose = Number(event.target.value);
      updateCalculatorUI();
    });
  }

  document.querySelectorAll('[data-roast]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.roast = btn.getAttribute('data-roast');
      document.querySelectorAll('[data-roast]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      updateCalculatorUI();
    });
  });

  document.querySelectorAll('[data-ratio]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.ratio = Number(btn.getAttribute('data-ratio'));
      document.querySelectorAll('[data-ratio]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      updateCalculatorUI();
    });
  });

  if (btnTimerToggle) btnTimerToggle.addEventListener('click', toggleTimer);
  if (btnTimerReset) btnTimerReset.addEventListener('click', resetTimer);

  // Tasting Compass Tabs
  const dialinTabs = Array.from(document.querySelectorAll('[data-dialin-tab]'));
  const dialinPanels = Array.from(document.querySelectorAll('[data-dialin-panel]'));

  dialinTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-dialin-tab');
      dialinTabs.forEach((t) => {
        t.setAttribute('aria-selected', String(t === tab));
      });
      dialinPanels.forEach((panel) => {
        panel.hidden = panel.getAttribute('data-dialin-panel') !== target;
      });
    });
  });

  // Initial render
  updateCalculatorUI();
})();
