import { outcomes } from './investigation.js';

const treatments = [3, 10, 20];
const networkLevels = { 3: ['Lower', 8], 10: ['Moderate', 17], 20: ['Higher', 29] };
const find = (id) => document.getElementById(id);

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function textField(parent, id, label, hint, disabled) {
  const fieldLabel = element('label', '', label);
  fieldLabel.htmlFor = id;
  const help = element('p', 'small-note', hint);
  help.id = id + '-help';
  const input = element('textarea');
  input.id = id;
  input.rows = 3;
  input.maxLength = 1600;
  input.disabled = disabled;
  input.setAttribute('aria-describedby', help.id);
  parent.append(fieldLabel, help, input);
  return input;
}

function drawNetwork(group, count, revealed) {
  group.replaceChildren();
  if (!revealed) return;
  const [, strands] = networkLevels[count];
  for (let index = 0; index < strands; index++) {
    const strand = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const y = 12 + (index * 19) % 84;
    strand.setAttribute('d', `M ${10 + index % 4 * 7} ${y} C 75 ${18 + index * 13 % 71}, 145 ${92 - index * 11 % 73}, ${229 - index % 5 * 6} ${15 + index * 29 % 80}`);
    group.append(strand);
  }
}

export function createComparison({ records, onChoose }) {
  const host = find('comparison-cards');
  const cards = new Map();
  for (const count of treatments) {
    const card = element('article', 'comparison-card');
    card.dataset.kneads = String(count);
    card.dataset.recorded = 'false';
    const heading = element('div', 'treatment-heading');
    const title = element('h3', '', count + ' kneads');
    title.id = 'comparison-title-' + count;
    card.setAttribute('aria-labelledby', title.id);
    const status = element('span', 'treatment-status', 'Not explored yet');
    heading.append(title, status);
    const choose = element('button', 'choose-treatment', 'Explore ' + count + ' kneads');
    choose.type = 'button';
    choose.addEventListener('click', () => onChoose(count));
    const prediction = element('p', 'card-prediction', 'Make a prediction to begin.');
    prediction.id = 'comparison-prediction-' + count;
    const reason = element('p', 'card-reason');
    reason.id = 'comparison-reason-' + count;
    reason.hidden = true;
    const visual = element('div', 'comparison-network');
    const pending = element('p', 'network-pending', 'Predict, then reveal the model');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 240 110');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('hidden', '');
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.id = 'comparison-network-' + count;
    svg.append(group);
    visual.append(pending, svg);
    const level = element('p', 'network-level');
    level.hidden = true;
    const outcome = element('p', 'comparison-outcome');
    outcome.id = 'comparison-outcome-' + count;
    outcome.hidden = true;
    card.append(heading, prediction, reason, visual, level, outcome, choose);
    const modelNotes = element('div', 'model-notes');
    const observation = textField(modelNotes, 'model-observation-' + count, 'Model observation · ' + count + ' kneads',
      'Describe what the illustration shows. This is not a practical measurement.', true);
    card.append(modelNotes);
    const practical = element('details', 'practical-record');
    practical.append(element('summary', '', 'Add evidence from your practical'));
    const practicalInput = textField(practical, 'practical-evidence-' + count, 'Actual practical evidence · ' + count + ' kneads',
      'Enter your own measurements and observations after the kitchen practical. Leave blank until then.', false);
    card.append(practical);
    host.append(card);
    cards.set(count, { card, status, prediction, reason, pending, svg, group, level, outcome, choose, observation, practicalInput, practical, revealed: false });
  }

  function update(canChoose = false) {
    for (const [count, card] of cards) {
      const record = records.get(count);
      card.card.dataset.recorded = String(Boolean(record));
      card.status.textContent = record ? 'Model recorded' : 'Not explored yet';
      card.prediction.textContent = record ? 'Prediction: ' + record.prediction : 'Make a prediction to begin.';
      card.reason.textContent = record?.reason ? 'My reason: ' + record.reason : '';
      card.reason.hidden = !record?.reason;
      card.pending.hidden = Boolean(record);
      card.svg.toggleAttribute('hidden', !record);
      card.level.hidden = !record;
      card.outcome.hidden = !record;
      card.level.textContent = record ? networkLevels[count][0] + ' relative network development' : '';
      card.outcome.textContent = record ? outcomes[count] : '';
      card.choose.disabled = !canChoose;
      card.observation.disabled = !record;
      if (card.revealed !== Boolean(record)) drawNetwork(card.group, count, Boolean(record));
      card.revealed = Boolean(record);
    }
    find('comparison-progress').textContent = records.size + ' of 3 treatments explored';
  }

  function clearNotes() {
    for (const card of cards.values()) {
      card.observation.value = '';
      card.practicalInput.value = '';
      card.practical.open = false;
    }
    find('investigation-explanation').value = '';
    find('notebook-print').replaceChildren();
    delete document.body.dataset.printView;
  }

  function printNotebook() {
    const output = find('notebook-print');
    output.replaceChildren();
    output.append(element('p', 'eyebrow', 'CULINARY SCIENCE LAB · EXPERIMENT 02'),
      element('h2', '', 'My kneading investigation'),
      element('p', '', 'How does kneading affect lemonade scone dough and crumb?'),
      element('p', 'small-note', 'Model expectations and observations of illustrations are separate from real practical evidence. Empty evidence spaces are intentionally left blank.'));
    for (const [count, card] of cards) {
      const record = records.get(count);
      const section = element('section', 'printed-treatment');
      section.dataset.kneads = String(count);
      section.append(element('h3', '', count + ' kneads'));
      for (const [label, value, evidence] of [
        ['Prediction', record?.prediction || 'Not yet recorded', false],
        ['My reason', record?.reason || '', false],
        ['Model expectation', record ? outcomes[count] : 'Not yet revealed', false],
        ['Model observation', card.observation.value, false],
        ['Actual practical evidence', card.practicalInput.value, true],
      ]) {
        const entry = element('div', evidence ? 'printed-entry actual-evidence' : 'printed-entry');
        entry.append(element('h4', '', label), element('p', value ? '' : 'blank-note', value || '\u00a0'));
        section.append(entry);
      }
      output.append(section);
    }
    const conclusion = element('section', 'printed-conclusion');
    conclusion.append(element('h3', '', 'My explanation'),
      element('p', find('investigation-explanation').value ? '' : 'blank-note', find('investigation-explanation').value || '\u00a0'));
    output.append(conclusion);
    document.body.dataset.printView = 'notebook';
    window.print();
  }

  find('print-notebook').addEventListener('click', printNotebook);
  // Set the intended print view before the existing preparation-print handler.
  find('print-guide').addEventListener('click', () => { document.body.dataset.printView = 'preparation'; }, true);
  window.addEventListener('afterprint', () => { delete document.body.dataset.printView; });
  return { update, clearNotes };
}
