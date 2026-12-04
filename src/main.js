import './style.css';
import { advanceTrial, outcomes, startTrial, steps } from './investigation.js';
import { setupLearningActivities, showNetwork, updateScienceVision } from './learning.js';
import { createKitchenAudio } from './audio.js';
import { createComparison } from './comparison.js';

const find = (id) => document.getElementById(id);
const form = find('trial');
const advance = find('advance');
const results = find('results');
const prediction = find('prediction');
const predictionReason = find('prediction-reason');
const treatments = form.querySelector('fieldset');
const motionToggle = find('motion-toggle');
const soundToggle = find('sound-toggle');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const records = new Map();
const audio = createKitchenAudio();
const initialPlayback = () => ({ active: false, paused: false, replaying: false, canReplay: false,
  canInspect: false, inspectionView: 'front', rate: 1 });

let trial = startTrial();
let scene;
let comparison;
let busy = false;
let loading = true;
let graphicsUnavailable = false;
let motionOverridden = false;
let actionProgress = 0;
let actionDescription = '';
let playback = initialPlayback();
let lastCookingAction;
let playbackGeneration = 0;
let printPausedPlayback;

if (motionToggle) motionToggle.checked = motionPreference.matches;
const reducedMotion = () => motionToggle?.checked ?? motionPreference.matches;
const locked = () => busy || playback.active;

function applyMotionPreference() {
  document.documentElement.dataset.reducedMotion = String(reducedMotion());
  scene?.setReducedMotion?.(reducedMotion());
  syncPlaybackControls();
}
motionToggle?.addEventListener('change', () => {
  motionOverridden = true;
  applyMotionPreference();
});
motionPreference.addEventListener('change', () => {
  if (motionOverridden) return;
  if (motionToggle) motionToggle.checked = motionPreference.matches;
  applyMotionPreference();
});

soundToggle?.addEventListener('click', async () => {
  soundToggle.disabled = true;
  const requested = !audio.enabled;
  const enabled = await audio.setEnabled(requested);
  soundToggle.disabled = false;
  soundToggle.setAttribute('aria-pressed', String(enabled));
  soundToggle.textContent = enabled ? 'Sound on' : 'Sound off';
  soundToggle.title = enabled ? 'Mute sound effects' : 'Enable sound effects';
  find('announcement').textContent = enabled ? 'Sound effects on.' : requested ? 'Sound effects are unavailable in this browser.' : 'Sound effects off.';
});

function setProgress(fraction) {
  actionProgress = Math.max(0, Math.min(1, fraction));
  find('action-progress').value = actionProgress;
  find('action-progress').hidden = !locked();
  const cookingStep = playback.replaying ? lastCookingAction?.next.step : trial.step;
  if (locked() && cookingStep === 9) {
    const caption = actionProgress < .76
      ? 'Bake · ' + steps[8][1]
      : 'After cooling · Cooling time is skipped in this animation. Inspect the scone only once cooled.';
    if (find('scene-caption').textContent !== caption) find('scene-caption').textContent = caption;
  }
}

function syncPlaybackControls() {
  const isLocked = locked();
  advance.disabled = isLocked || loading || (trial.step === 0 && !prediction.value);
  find('reveal').disabled = isLocked || (trial.step === 0 && !prediction.value);
  find('reset').disabled = isLocked;
  treatments.disabled = isLocked || trial.step !== 0;
  prediction.disabled = isLocked || trial.step !== 0;
  predictionReason.disabled = isLocked || trial.step !== 0;
  find('scene').setAttribute('aria-busy', String(isLocked || loading));
  find('pause-action').textContent = playback.paused ? 'Resume animation' : 'Pause animation';
  find('pause-action').setAttribute('aria-pressed', String(playback.paused));
  find('pause-action').disabled = !scene || !playback.active || reducedMotion();
  find('replay-action').disabled = !scene || !playback.canReplay || isLocked || loading;
  find('playback-speed').disabled = !scene || loading || reducedMotion();
  find('playback-speed').value = String(playback.rate);
  find('inspection-controls').hidden = !(scene && trial.step >= 9 && !graphicsUnavailable);
  find('inspection-controls').querySelectorAll('[data-inspection]').forEach((button) => {
    button.disabled = isLocked || !playback.canInspect;
    button.setAttribute('aria-pressed', String(button.dataset.inspection === playback.inspectionView));
  });
  find('action-status').textContent = loading ? 'Preparing the kitchen…'
    : playback.paused ? (playback.replaying ? 'Replay paused.' : 'Animation paused.') + ' Resume when you are ready.'
      : isLocked ? actionDescription || 'Action in progress…' : 'Ready';
  find('playback-note').textContent = graphicsUnavailable
    ? 'Animation playback is unavailable. The investigation and notebook remain available.'
    : reducedMotion()
      ? 'Reduced motion shows settled poses. Replay does not add kneads or change your trial.'
      : 'Replay revisits the animation without adding kneads or changing your trial.';
  comparison?.update(!isLocked && (trial.step === 0 || trial.step === 10));
}

function onPlaybackChange(state) {
  if (state.active && !playback.active) playbackGeneration++;
  playback = { ...playback, ...state };
  if (playback.paused) audio.stop();
  syncPlaybackControls();
}

function render() {
  const [title, detail, action] = steps[trial.step];
  find('step-number').textContent = trial.step < 10 ? 'Step ' + (trial.step + 1) + ' of 10' : 'Batch complete';
  find('step-title').textContent = title;
  find('step-detail').textContent = trial.step === 5
    ? detail + ' ' + trial.kneaded + ' of ' + trial.target + ' kneads completed.'
    : detail;
  advance.textContent = action;
  advance.setAttribute('aria-label', action);
  find('reveal').hidden = trial.step !== 0;
  find('retry-model').hidden = trial.step !== 0 || find('model').hidden;
  find('scene').hidden = graphicsUnavailable;
  find('scene').dataset.state = graphicsUnavailable ? 'unavailable' : loading ? 'loading' : 'ready';
  find('visual-status').hidden = !graphicsUnavailable;
  find('scene-loading').hidden = !loading;
  find('stage-progress').value = trial.step;
  find('scene-caption').textContent = title + ' · ' + (trial.step === 0 ? 'Choose a prediction to begin.' : detail);
  const group = trial.step <= 3 ? 0 : trial.step === 4 ? 1 : trial.step === 5 ? 2 : trial.step <= 7 ? 3 : trial.step === 8 ? 4 : 5;
  document.querySelectorAll('#stage-list [data-stage]').forEach((item) => {
    const active = Number(item.dataset.stage) === group;
    if (active) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
    item.dataset.complete = String(Number(item.dataset.stage) < group);
  });
  syncPlaybackControls();
  updateScienceVision(trial);
}

function renderRecords() {
  results.replaceChildren();
  for (const [count, record] of [...records].sort(([first], [second]) => first - second)) {
    const row = results.insertRow();
    for (const value of [count + ' kneads', record.prediction, outcomes[count]]) row.insertCell().textContent = value;
  }
  find('comparison-empty').hidden = records.size > 0;
  comparison?.update(!locked() && (trial.step === 0 || trial.step === 10));
}

function recordOutcome(count, guess, reason = '') {
  // One canonical record per treatment. Student notes live in stable fields so
  // repeating a treatment updates its prediction without discarding evidence.
  records.set(count, { prediction: guess, reason: reason.trim() });
  renderRecords();
  if (!reducedMotion()) {
    const row = [...results.rows].find((item) => item.cells[0].textContent === count + ' kneads');
    row?.animate([{ backgroundColor: '#d4ebdf' }, { backgroundColor: 'transparent' }], { duration: 450 });
  }
}

function reset(clearResults) {
  trial = startTrial();
  form.reset();
  audio.stop();
  lastCookingAction = undefined;
  printPausedPlayback = undefined;
  if (clearResults) {
    records.clear();
    comparison?.clearNotes();
    renderRecords();
  }
  find('model').hidden = true;
  try { scene?.reset(); } catch { showFallback(); }
  playback = { ...initialPlayback(), rate: playback.rate, ...scene?.getPlaybackState?.() };
  setProgress(0);
  render();
}

function showFallback() {
  if (graphicsUnavailable) return;
  graphicsUnavailable = true;
  loading = false;
  scene?.cancel?.();
  scene?.dispose?.();
  scene = undefined;
  playback = { ...initialPlayback(), rate: playback.rate };
  audio.stop();
  render();
}

const actionDescriptions = {
  1: 'Pouring flour into the bowl…', 2: 'Pouring thickened cream…',
  3: 'Adding lemonade and watching the bubbles…', 4: 'Gently gathering the ingredients…',
  5: 'Pressing and folding the dough…', 6: 'Completing the final gentle knead…',
  7: 'Patting the dough to an even thickness…', 8: 'Cutting and placing the rounds…',
  9: 'Loading, baking and inspecting the batch…', 10: 'Recording the model outcome…',
};

advance.addEventListener('click', async () => {
  if (locked() || loading || advance.disabled) return;
  if (trial.step === 10) {
    reset(false);
    find('announcement').textContent = 'Ready for the next trial. Your comparison notes are retained.';
    return;
  }
  // Lock synchronously. Playback callbacks only update presentation controls;
  // this handler is the only route that advances the cooking investigation.
  busy = true;
  const previous = trial;
  const selected = new FormData(form);
  trial = advanceTrial(trial, {
    target: Number(selected.get('kneads')),
    prediction: prediction.value,
    reason: predictionReason.value.trim(),
  });
  actionDescription = previous.step === 4 ? 'Moving the dough onto the bench…' : actionDescriptions[trial.step];
  syncPlaybackControls();
  find('announcement').textContent = actionDescription;
  setProgress(0);
  audio.play(previous, trial);
  try {
    if (scene) {
      await scene.transition(previous, trial);
      if (trial.step <= 9) lastCookingAction = { previous: { ...previous }, next: { ...trial } };
    }
  } catch {
    showFallback();
  } finally {
    busy = false;
    audio.stop();
    setProgress(1);
  }
  if (trial.step === 9) showNetwork(trial.target, outcomes[trial.target]);
  if (trial.step === 10) recordOutcome(trial.target, trial.prediction, trial.reason);
  render();
  if ([advance, find('pause-action')].includes(document.activeElement)) advance.focus({ preventScroll: true });
  find('announcement').textContent = trial.step === 5
    ? trial.kneaded + ' of ' + trial.target + ' kneads completed.'
    : steps[trial.step][0];
});

find('pause-action').addEventListener('click', () => {
  if (!scene || !playback.active || reducedMotion()) return;
  // An explicit learner pause/resume takes precedence over print restoration.
  printPausedPlayback = undefined;
  scene.setPaused(!playback.paused);
  find('announcement').textContent = playback.paused ? 'Animation paused. Your trial is unchanged.' : 'Animation resumed.';
});

find('replay-action').addEventListener('click', async () => {
  if (!scene || locked() || !playback.canReplay) return;
  busy = true;
  actionDescription = 'Replaying the last cooking action. Your trial is unchanged.';
  setProgress(0);
  syncPlaybackControls();
  find('announcement').textContent = actionDescription;
  if (lastCookingAction) audio.play(lastCookingAction.previous, lastCookingAction.next);
  let completed = false;
  try {
    completed = await scene.replayLastAction();
  } catch {
    showFallback();
  } finally {
    busy = false;
    audio.stop();
    setProgress(1);
  }
  render();
  find('announcement').textContent = completed && !graphicsUnavailable
    ? 'Replay finished. No kneads or trial records were added.'
    : 'Replay stopped. Your investigation and notebook are retained; no kneads or trial records were added.';
});

find('playback-speed').addEventListener('change', () => {
  if (!scene) return;
  scene.setPlaybackRate(Number(find('playback-speed').value));
  find('announcement').textContent = playback.rate === 0.5 ? 'Slow playback selected. Recipe conditions are unchanged.' : 'Normal playback selected.';
});

find('inspection-controls').addEventListener('click', (event) => {
  const button = event.target.closest('[data-inspection]');
  if (!button || button.disabled || !scene || locked() || !playback.canInspect) return;
  scene.inspect(button.dataset.inspection);
  find('announcement').textContent = button.textContent + ' selected. The illustrative scone is unchanged.';
});

find('reset').addEventListener('click', () => {
  if (locked()) return;
  reset(true);
  find('announcement').textContent = 'Investigation reset. Trial records and notebook notes cleared.';
});
form.addEventListener('submit', (event) => event.preventDefault());

find('reveal').addEventListener('click', () => {
  if (locked() || !prediction.value || trial.step !== 0) return;
  const count = Number(new FormData(form).get('kneads'));
  showNetwork(count, outcomes[count]);
  recordOutcome(count, prediction.value, predictionReason.value);
  render();
  find('announcement').textContent = 'Model outcome revealed for ' + count + ' kneads.';
});

function clearPrediction() {
  prediction.value = '';
  predictionReason.value = '';
  find('model').hidden = true;
  find('announcement').textContent = '';
  render();
}
function chooseTreatment(count) {
  if (locked() || ![0, 10].includes(trial.step)) return;
  if (trial.step === 10) reset(false);
  form.querySelector('[name="kneads"][value="' + count + '"]').checked = true;
  clearPrediction();
  prediction.focus();
  find('announcement').textContent = count + ' kneads selected. Make a prediction for this treatment.';
}
find('retry-model').addEventListener('click', () => {
  clearPrediction();
  prediction.focus();
});
treatments.addEventListener('change', clearPrediction);
prediction.addEventListener('change', render);

find('science-toggle').addEventListener('click', () => {
  const panel = find('science-panel');
  panel.hidden = !panel.hidden;
  find('science-toggle').setAttribute('aria-expanded', String(!panel.hidden));
  find('science-toggle').textContent = panel.hidden ? 'Open Science Vision' : 'Close Science Vision';
  if (!panel.hidden) updateScienceVision(trial);
});

comparison = createComparison({ records, onChoose: chooseTreatment });
setupLearningActivities();
applyMotionPreference();
renderRecords();
render();

const loadingTimeout = setTimeout(showFallback, 15000);
import('./bench.js')
  .then(({ createBench }) => createBench(find('scene'), () => trial, {
    reducedMotion, onProgress: setProgress, onUnavailable: showFallback, onPlaybackChange,
  }))
  .then((bench) => {
    clearTimeout(loadingTimeout);
    if (graphicsUnavailable) {
      bench.dispose?.();
      return;
    }
    scene = bench;
    loading = false;
    playback = { ...playback, ...scene.getPlaybackState?.() };
    applyMotionPreference();
    render();
  })
  .catch(() => { clearTimeout(loadingTimeout); showFallback(); });

// Native print dialogs can suspend rendering while the clock continues. Pause
// the current clip explicitly, and resume only that same automatically paused
// clip. A learner's existing or later explicit pause remains their choice.
window.addEventListener('beforeprint', () => {
  if (!scene || !playback.active || playback.paused || reducedMotion()) return;
  const current = { scene, generation: playbackGeneration };
  if (scene.setPaused(true)) {
    printPausedPlayback = current;
    find('announcement').textContent = 'Animation paused while printing.';
  }
});
window.addEventListener('afterprint', () => {
  const pausedForPrint = printPausedPlayback;
  printPausedPlayback = undefined;
  if (pausedForPrint && scene === pausedForPrint.scene && playbackGeneration === pausedForPrint.generation
    && playback.active && playback.paused && !reducedMotion()) {
    scene.setPaused(false);
    find('announcement').textContent = 'Animation resumed after printing.';
  }
});

window.addEventListener('pagehide', (event) => {
  audio.stop();
  if (!event.persisted) scene?.dispose?.();
});
