import './style.css';
import { advanceTrial, outcomes, startTrial, steps } from './investigation.js';
import { setupLearningActivities, showNetwork } from './learning.js';

const find = (id) => document.getElementById(id);
const form = find('trial');
const advance = find('advance');
const results = find('results');
const prediction = find('prediction');
const treatments = form.querySelector('fieldset');
const records = new Map();

let trial = startTrial();
let scene;
let busy = false;
let graphicsUnavailable = false;

function render() {
  const [title, detail, action] = steps[trial.step];
  find('step-number').textContent = trial.step < 10 ? 'Step ' + (trial.step + 1) + ' of 10' : '';
  find('step-title').textContent = title;
  find('step-detail').textContent = trial.step === 5
    ? detail + ' ' + trial.kneaded + ' of ' + trial.target + ' kneads completed.'
    : detail;
  advance.textContent = action;
  advance.disabled = busy || (trial.step === 0 && !prediction.value);
  find('reveal').disabled = advance.disabled;
  find('reveal').hidden = trial.step !== 0;
  find('retry-model').hidden = trial.step !== 0 || find('model').hidden;
  find('reset').disabled = busy;
  const showBench = trial.step <= 1;
  find('scene').hidden = !showBench || graphicsUnavailable;
  find('visual-pending').hidden = showBench;
  find('visual-status').hidden = !showBench || !graphicsUnavailable;
  treatments.disabled = trial.step !== 0;
  prediction.disabled = trial.step !== 0;
}

function renderRecords() {
  results.replaceChildren();
  for (const [count, guess] of [...records].sort(([first], [second]) => first - second)) {
    const row = results.insertRow();
    for (const value of [count + ' kneads', guess, outcomes[count]]) {
      row.insertCell().textContent = value;
    }
  }
}

function recordOutcome(count, guess) {
  records.set(count, guess);
  renderRecords();
}

function reset(clearResults) {
  trial = startTrial();
  form.reset();
  if (clearResults) {
    records.clear();
    renderRecords();
  }
  find('model').hidden = true;
  scene?.reset();
  render();
}

function showFallback() {
  graphicsUnavailable = true;
  scene = undefined;
  render();
}

advance.addEventListener('click', async () => {
  if (advance.disabled) return;
  if (trial.step === 10) {
    reset(false);
    find('announcement').textContent = 'Ready for the next trial.';
    return;
  }
  const previous = trial;
  const selected = new FormData(form);
  trial = advanceTrial(trial, {
    target: Number(selected.get('kneads')),
    prediction: prediction.value,
  });
  if (trial.step === 9) showNetwork(trial.target, outcomes[trial.target]);
  if (trial.step === 10) recordOutcome(trial.target, trial.prediction);
  if (scene) {
    busy = true;
    advance.disabled = true;
    find('reset').disabled = true;
    try {
      await scene.transition(previous, trial);
    } catch {
      showFallback();
    } finally {
      busy = false;
    }
  }
  render();
  advance.focus();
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

treatments.addEventListener('change', () => {
  clearPrediction();
});
prediction.addEventListener('change', render);
setupLearningActivities();
render();

import('./bench.js')
  .then(({ createBench }) => createBench(find('scene'), trial))
  .then((bench) => { scene = bench; })
  .catch((error) => { console.warn(error); showFallback(); });
