function animateFeedback(element) {
  const preference = document.documentElement.dataset.reducedMotion;
  if (preference ? preference === 'true' : matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  element.animate([{ opacity: 0.45, transform: 'translateY(3px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 180, easing: 'ease-out' });
}

const variableRoles = ['Independent', 'Dependent', 'Controlled'];

const mystery = [
  ['Two batches, two changes', 'A firmer batch was both kneaded more and baked in a hotter oven. Why is the cause uncertain?',
    ['Kneading and oven temperature both changed.', 'A firmer crumb proves kneading caused it.'], 0,
    'Either change could contribute. A fair test varies only the factor under investigation.'],
  ['Choose the factor', 'Which variable should the retest deliberately change?',
    ['Baked height', 'Knead count', 'Oven temperature'], 1,
    'Knead count is the independent variable. Height is an outcome and oven temperature is a control.'],
  ['Check the measurements', 'Several scones were measured from the first batch, but only one from the second. What does that affect?',
    ['How representative the comparison is', 'The cutter diameter'], 0,
    'A single scone cannot show how variable the second batch was.'],
  ['Read the evidence', 'The one sampled scone was 4 mm shorter than the first batch mean. What can you conclude?',
    ['Every scone in that batch was shorter.', 'The measured sample was 4 mm shorter. The other scones and the cause are uncertain.'], 1,
    'The comparison describes the measured sample. Neither a batch-wide difference nor a cause follows from it.'],
  ['Plan a controlled retest', 'Which design gives the best evidence?',
    ['Bake once at a different temperature for each treatment.', 'Compare 3, 10 and 20 kneads with consistent conditions and several measurements per treatment.'], 1,
    'Hold other conditions constant and measure several scones consistently in each group.'],
  ['Interpret a fictional retest', 'In this example, mean height fell slightly and crumb became firmer as kneading increased under controlled conditions. What does this show?',
    ['An association under these conditions', 'An exact change we can expect in every kitchen'], 0,
    'This illustrative example suggests a pattern. Variation across kitchens still matters.'],
  ['Report to the kitchen', 'Which report is best supported?',
    ['The first test proved the effect.', 'The first test was inconclusive. The retest suggests extra kneading can contribute to a firmer crumb.'], 1,
    'Report both the limitations of the first comparison and the evidence from the controlled retest.'],
];

// New fictional teaching data, independent of the authored 3D model. These
// values practise interpreting means and uncertainty; they are not outputs
// predicted by the simulation or copied from private lesson data.
const caseEvidence = {
  0: { title: 'The kitchen record', columns: ['Batch', 'Kneads', 'Oven', 'Time'], rows: [
    ['A', '3', '200 °C fan-forced', '15 minutes'],
    ['B', '20', '210 °C fan-forced', '15 minutes'],
  ], note: 'In this fictional case, batch B was darker and firmer. Two conditions changed.' },
  2: { title: 'How much was measured?', columns: ['Condition', 'Batch A', 'Batch B'], rows: [
    ['Shaping thickness', '2.5 cm', '2.5 cm'], ['Cutter', '6 cm', '6 cm'],
    ['Number of measured scones', '3', '1'],
  ], note: 'The oven difference remains. The single measurement from B cannot describe its variation.' },
  3: { title: 'Read the height measurements', columns: ['Batch', 'Fictional heights (mm)', 'Mean or single reading'], rows: [
    ['A', '42, 44, 43', '43 mm mean'], ['B', '39', '39 mm single reading'],
  ], note: 'Worked mean: (42 + 44 + 43) ÷ 3 = 43 mm. The recorded B scone is 4 mm below that mean. One reading cannot establish the whole batch average or isolate a cause.' },
  5: { title: 'A fictional controlled retest', columns: ['Kneads', 'Heights (mm)', 'Mean (mm)', 'Crumb observation'], rows: [
    ['3', '42, 44, 43', '43', 'Mostly tender'],
    ['10', '41, 43, 42', '42', 'A little firmer'],
    ['20', '39, 41, 40', '40', 'Firmer'],
  ], note: 'All retest groups use the same recipe, portion mass, thickness, cutter, 200 °C oven and 15-minute bake. These invented observations are evidence for this case only; actual practical results may differ.' },
};

function addEvidence(host, stage) {
  const evidence = caseEvidence[stage];
  if (!evidence) return;
  const wrapper = document.createElement('div');
  wrapper.className = 'case-evidence';
  wrapper.dataset.evidenceStage = stage;
  const table = document.createElement('table');
  const caption = table.createCaption();
  caption.textContent = evidence.title;
  const heading = table.createTHead().insertRow();
  for (const title of evidence.columns) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = title;
    heading.append(cell);
  }
  const body = table.createTBody();
  for (const values of evidence.rows) {
    const row = body.insertRow();
    values.forEach((value) => { row.insertCell().textContent = value; });
  }
  const note = document.createElement('p');
  note.textContent = evidence.note;
  wrapper.append(table, note);
  host.append(wrapper);
}

function addChoice(host, prompt, options, correct, explanation, onCorrect, hint = '') {
  const group = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = prompt;
  const feedback = document.createElement('p');
  feedback.setAttribute('role', 'status');
  group.append(legend);
  options.forEach((option, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = option;
    button.addEventListener('click', () => {
      group.querySelectorAll('button').forEach((choice) => {
        choice.setAttribute('aria-pressed', String(choice === button));
      });
      if (index !== correct) {
        feedback.textContent = 'Try again.' + (hint ? ' ' + hint : '');
        animateFeedback(feedback);
        return;
      }
      feedback.textContent = explanation;
      animateFeedback(feedback);
      onCorrect?.(group);
    });
    button.setAttribute('aria-pressed', 'false');
    group.append(button);
  });
  group.append(feedback);
  host.append(group);
  return legend;
}

export function setupLearningActivities() {
  addChoice(document.querySelector('#quick-check'), 'Which statement is correct?',
    ['Starch forms gluten.', 'Hydration and working can develop gluten.', 'Kneading creates the raising gas.'], 1,
    'Correct. Hydrated wheat proteins form gluten, which can develop further with working.', undefined,
    'Separate the roles of starch, hydrated wheat proteins and the chemical raising agent.');

  const variables = document.querySelector('#variable-checks');
  for (const [name, role] of [
    ['Number of kneads', 0], ['Baked height', 1], ['Crumb tenderness', 1],
    ['Dough thickness', 2], ['Oven temperature', 2],
  ]) {
    addChoice(variables, name, variableRoles, role, 'Correct. ' + variableRoles[role] + ' variable.', undefined,
      'Ask whether this factor is deliberately changed, observed, or held constant.');
  }

  document.querySelector('#control-check').addEventListener('submit', (event) => {
    event.preventDefault();
    const choices = [...event.currentTarget.querySelectorAll('input:checked')];
    const suitable = choices.filter((choice) => !choice.value.startsWith('different-')).length;
    document.querySelector('#control-feedback').textContent = suitable >= 5 && suitable === choices.length
      ? 'These controls support a fair comparison.'
      : 'Select at least five suitable conditions and leave out the settings that vary between batches.';
  });

  const observations = document.querySelector('#observations tbody');
  for (const kneads of [3, 10, 20]) {
    const row = observations.insertRow();
    row.insertCell().textContent = kneads;
    for (let index = 0; index < 5; index++) row.insertCell();
  }
  document.querySelector('#print-guide').addEventListener('click', () => window.print());

  const host = document.querySelector('#case-stage');
  const progress = document.querySelector('#case-progress');

  function showStage(index, moveFocus) {
    if (index === mystery.length) {
      progress.textContent = 'Case complete. 7 of 7.';
      const report = document.createElement('p');
      report.textContent = 'Write a short report distinguishing observations, test limitations and the retest conclusion. If your real results differ, consider tray position, handling, ingredient differences and measurement variation.';
      host.append(report);
      report.tabIndex = -1;
      report.focus();
      return;
    }
    const [title, question, choices, correct, explanation] = mystery[index];
    addEvidence(host, index);
    progress.textContent = 'Case stage ' + (index + 1) + ' of ' + mystery.length;
    const legend = addChoice(host, title + '. ' + question, choices, correct, explanation, (group) => {
      group.disabled = true;
      showStage(index + 1, true);
    }, [
      'An observed difference can have several explanations when two conditions change.',
      'The independent variable is the factor you choose to change.',
      'Compare how many scones represent each batch.',
      'A single measurement describes one scone; it cannot establish a whole batch pattern.',
      'A fair comparison changes one factor and takes several comparable measurements.',
      'The case data describe these groups under these conditions, not every future batch.',
      'Distinguish the original confounded comparison from the better controlled retest.',
    ][index]);
    if (moveFocus) {
      legend.tabIndex = -1;
      legend.focus();
    }
  }

  document.querySelector('#restart-case').addEventListener('click', () => {
    host.replaceChildren();
    showStage(0, true);
  });
  showStage(0, false);
}

export function showNetwork(kneads, outcome) {
  const levels = { 3: ['Lower', 8], 10: ['Moderate', 17], 20: ['Higher', 29] };
  const [level, strands] = levels[kneads];
  const group = document.querySelector('#network');
  group.replaceChildren();
  for (let index = 0; index < strands; index++) {
    const strand = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const startY = 8 + (index * 43) % 103;
    const endY = 8 + (index * 71 + 31) % 103;
    const middleY = 10 + (index * 47 + 62) % 100;
    strand.setAttribute('d', `M ${9 + (index * 13) % 49} ${startY} C 118 ${middleY}, 237 ${112 - middleY}, ${350 - (index * 17) % 47} ${endY}`);
    group.append(strand);
  }
  document.querySelector('#model-result').textContent = level + ' relative network development. ' + outcome;
  document.querySelector('#model').hidden = false;
  animateFeedback(group.parentElement);
}

export function updateScienceVision(trial) {
  const description = document.querySelector('#science-description');
  const network = document.querySelector('#science-network');
  if (!description || !network) return;
  const stage = trial.step;
  const kneads = stage < 5 ? 0 : stage === 5 ? trial.kneaded : trial.target;
  const hydrated = stage >= 2;
  const working = stage >= 4;
  const development = !hydrated ? 0 : !working ? 0.12 : Math.min(1, 0.25 + kneads / 27);
  const statements = [
    'Before mixing, the wheat proteins are dispersed in dry flour. Water and working help them form a gluten network.',
    'The flour contains starch and wheat proteins. Starch does not turn into gluten.',
    'Water in thickened cream starts to hydrate the wheat proteins. Some flour is still dry.',
    'The added liquid hydrates more flour. The bubbles illustrate carbonation; kneading does not create the raising gas.',
    'Gentle mixing brings hydrated proteins together as the ingredients form a rough dough.',
    'Pressing and folding can develop the gluten network. The counter records the kneads you have completed.',
    'The selected kneading treatment is complete. Extra working can develop more gluten and contribute to a firmer crumb.',
    'Keeping the dough thickness and cutter the same helps make the kneading comparison fair.',
    'The rounds have the same illustrative size. This model does not predict measured baked heights.',
    'During baking, expanding gas and steam help the scone rise while heat sets its structure. Kneading and raising have different roles.',
    'Compare the qualitative model with real observations. The network and crumb are conceptual illustrations, not microscopy or measurements.',
  ];
  description.textContent = statements[stage];
  network.replaceChildren();
  const svg = (name, attributes) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  };
  // Two stylised protein colours and a pale hydration field. The number of
  // marks is a visual convention, never a measured molecule or bond count.
  if (hydrated) network.append(svg('rect', { x: 4, y: 4, width: 352, height: 112, rx: 16, fill: '#def0ed', opacity: 0.8 }));
  const strands = hydrated ? 7 + Math.round(18 * development) : 12;
  for (let index = 0; index < strands; index++) {
    const x = 14 + (index * 37) % 250;
    const y = 15 + (index * 43) % 82;
    const span = hydrated ? 44 + 172 * development : 28;
    network.append(svg('path', {
      d: `M ${x} ${y} C ${x + span * 0.32} ${y - 17}, ${Math.min(335, x + span * 0.66)} ${y + 19}, ${Math.min(344, x + span)} ${y + (index % 2 ? 8 : -6)}`,
      fill: 'none', stroke: index % 2 ? '#be7947' : '#438678', 'stroke-width': 3,
      'stroke-linecap': 'round', opacity: 0.8,
    }));
  }
  for (const [x, y, radius] of [[65, 55, 12], [165, 80, 15], [270, 45, 13]]) {
    network.append(svg('circle', { cx: x, cy: y, r: radius, fill: '#f2dfb5', stroke: '#a8834c', 'stroke-width': 1.5 }));
  }
  const key = svg('text', { x: 12, y: 113, fill: '#243e3b', 'font-size': 9 });
  key.textContent = 'Curves: wheat proteins · Pale circles: starch granules · Not to scale';
  network.append(key);
  network.parentElement.setAttribute('viewBox', '0 0 360 120');
}
