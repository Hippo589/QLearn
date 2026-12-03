import './style.css';
import { advanceTrial, outcomes, startTrial, steps } from './investigation.js';

const find = (id) => document.getElementById(id);
const form = find('trial');
const advance = find('advance');
const results = find('results');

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
  advance.disabled = busy;
  find('reset').disabled = busy;
  const showBench = trial.step <= 1;
  find('scene').hidden = !showBench || graphicsUnavailable;
  find('visual-pending').hidden = showBench;
  find('visual-status').hidden = !showBench || !graphicsUnavailable;
  form.querySelector('fieldset').disabled = trial.step !== 0;
  find('prediction').readOnly = trial.step !== 0;
}

function recordTrial() {
  const item = document.createElement('li');
  item.textContent = trial.target + ' kneads. ' + outcomes[trial.target]
    + (trial.prediction ? ' Prediction: ' + trial.prediction : '');
  results.append(item);
}

function reset(clearResults) {
  trial = startTrial();
  form.reset();
  if (clearResults) results.replaceChildren();
  scene?.reset();
  render();
}

function showFallback() {
  graphicsUnavailable = true;
  scene = undefined;
  render();
}

advance.addEventListener('click', async () => {
  if (busy) return;
  if (trial.step === 10) {
    reset(false);
    find('announcement').textContent = 'Ready for the next trial.';
    return;
  }
  const previous = trial;
  const selected = new FormData(form);
  trial = advanceTrial(trial, {
    target: Number(selected.get('kneads')),
    prediction: find('prediction').value.trim(),
  });
  if (trial.step === 10) recordTrial();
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
render();

import('./bench.js')
  .then(({ createBench }) => createBench(find('scene'), trial))
  .then((bench) => { scene = bench; })
  .catch((error) => { console.warn(error); showFallback(); });
