import './style.css';
import { advanceTrial, outcomes, startTrial, steps } from './investigation.js';
import { setupLearningActivities, showNetwork, updateScienceVision } from './learning.js';
import { createKitchenAudio } from './audio.js';

const find = (id) => document.getElementById(id);
const form = find('trial');
const advance = find('advance');
const results = find('results');
const prediction = find('prediction');
const treatments = form.querySelector('fieldset');
const motionToggle = find('motion-toggle');
const soundToggle = find('sound-toggle');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const records = new Map();
const audio = createKitchenAudio();

let trial = startTrial();
let scene;
let busy = false;
let loading = true;
let graphicsUnavailable = false;
let motionOverridden = false;
let actionProgress = 0;

if (motionToggle) motionToggle.checked = motionPreference.matches;
const reducedMotion = () => motionToggle?.checked ?? motionPreference.matches;

function applyMotionPreference() {
  document.documentElement.dataset.reducedMotion = String(reducedMotion());
  scene?.setReducedMotion?.(reducedMotion());
}
applyMotionPreference();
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
  const progress = find('action-progress');
  if (progress) {
    progress.value = actionProgress;
    progress.hidden = !busy;
  }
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
  advance.disabled = busy || loading || (trial.step === 0 && !prediction.value);
  find('reveal').disabled = busy || (trial.step === 0 && !prediction.value);
  find('reveal').hidden = trial.step !== 0;
  find('retry-model').hidden = trial.step !== 0 || find('model').hidden;
  find('reset').disabled = busy;
  find('scene').hidden = graphicsUnavailable;
  find('scene').dataset.state = graphicsUnavailable ? 'unavailable' : loading ? 'loading' : 'ready';
  find('scene').setAttribute('aria-busy', String(busy || loading));
  find('visual-status').hidden = !graphicsUnavailable;
  if (find('scene-loading')) find('scene-loading').hidden = !loading;
  treatments.disabled = busy || trial.step !== 0;
  prediction.disabled = busy || trial.step !== 0;
  if (find('stage-progress')) find('stage-progress').value = trial.step;
  if (find('scene-caption')) find('scene-caption').textContent = title + ' · ' + (trial.step === 0 ? 'Choose a prediction to begin.' : detail);
  if (find('action-status')) find('action-status').textContent = loading ? 'Preparing the kitchen…' : busy ? 'Action in progress…' : 'Ready';
  const group = trial.step <= 3 ? 0 : trial.step === 4 ? 1 : trial.step === 5 ? 2 : trial.step <= 7 ? 3 : trial.step === 8 ? 4 : 5;
  document.querySelectorAll('#stage-list [data-stage]').forEach((item) => {
    const active = Number(item.dataset.stage) === group;
    if (active) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
    item.dataset.complete = String(Number(item.dataset.stage) < group);
  });
  updateScienceVision(trial);
}

function renderRecords() {
  results.replaceChildren();
  for (const [count, guess] of [...records].sort(([first], [second]) => first - second)) {
    const row = results.insertRow();
    for (const value of [count + ' kneads', guess, outcomes[count]]) row.insertCell().textContent = value;
  }
  const empty = find('comparison-empty');
  if (empty) empty.hidden = records.size > 0;
}

function recordOutcome(count, guess) {
  records.set(count, guess);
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
  if (clearResults) {
    records.clear();
    renderRecords();
  }
  find('model').hidden = true;
  try { scene?.reset(); } catch { showFallback(); }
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
  // Lock synchronously before any asynchronous audio/render work. Repeated input
  // cannot add extra kneads or skip an action while the previous clip is running.
  if (busy || loading || advance.disabled) return;
  if (trial.step === 10) {
    reset(false);
    find('announcement').textContent = 'Ready for the next trial.';
    return;
  }
  busy = true;
  const previous = trial;
  const selected = new FormData(form);
  trial = advanceTrial(trial, {
    target: Number(selected.get('kneads')),
    prediction: prediction.value,
  });
  advance.disabled = true;
  find('reset').disabled = true;
  find('reveal').disabled = true;
  treatments.disabled = true;
  prediction.disabled = true;
  find('scene').setAttribute('aria-busy', 'true');
  const action = previous.step === 4 ? 'Moving the dough onto the bench…' : actionDescriptions[trial.step];
  if (find('action-status')) find('action-status').textContent = action;
  find('announcement').textContent = action;
  setProgress(0);
  audio.play(previous, trial);
  try {
    if (scene) await scene.transition(previous, trial);
  } catch {
    showFallback();
  } finally {
    busy = false;
    audio.stop();
    setProgress(1);
  }
  if (trial.step === 9) showNetwork(trial.target, outcomes[trial.target]);
  if (trial.step === 10) recordOutcome(trial.target, trial.prediction);
  render();
  advance.focus({ preventScroll: true });
  find('announcement').textContent = trial.step === 5
    ? trial.kneaded + ' of ' + trial.target + ' kneads completed.'
    : steps[trial.step][0];
});

find('reset').addEventListener('click', () => {
  if (busy) return;
  reset(true);
  find('announcement').textContent = 'Investigation reset.';
});
form.addEventListener('submit', (event) => event.preventDefault());

find('reveal').addEventListener('click', () => {
  if (busy || !prediction.value || trial.step !== 0) return;
  const count = Number(new FormData(form).get('kneads'));
  showNetwork(count, outcomes[count]);
  recordOutcome(count, prediction.value);
  render();
  find('announcement').textContent = 'Model outcome revealed for ' + count + ' kneads.';
});

function clearPrediction() {
  prediction.value = '';
  find('model').hidden = true;
  find('announcement').textContent = '';
  render();
}
find('retry-model').addEventListener('click', () => {
  clearPrediction();
  prediction.focus();
});
treatments.addEventListener('change', clearPrediction);
prediction.addEventListener('change', render);

find('science-toggle')?.addEventListener('click', () => {
  const panel = find('science-panel');
  if (!panel) return;
  panel.hidden = !panel.hidden;
  find('science-toggle').setAttribute('aria-expanded', String(!panel.hidden));
  find('science-toggle').textContent = panel.hidden ? 'Open Science Vision' : 'Close Science Vision';
  if (!panel.hidden) updateScienceVision(trial);
});

setupLearningActivities();
renderRecords();
render();

// Learning remains available if assets fail or graphics are lost. A late asset
// response must never replace a deliberately selected fallback or stale state.
const loadingTimeout = setTimeout(showFallback, 15000);
import('./bench.js')
  .then(({ createBench }) => createBench(find('scene'), () => trial, {
    reducedMotion, onProgress: setProgress, onUnavailable: showFallback,
  }))
  .then((bench) => {
    clearTimeout(loadingTimeout);
    if (graphicsUnavailable) {
      bench.dispose?.();
      return;
    }
    scene = bench;
    loading = false;
    applyMotionPreference();
    render();
  })
  .catch(() => { clearTimeout(loadingTimeout); showFallback(); });

window.addEventListener('pagehide', (event) => {
  audio.stop();
  // A page restored from the back-forward cache keeps this live scene.
  if (!event.persisted) scene?.dispose?.();
});
