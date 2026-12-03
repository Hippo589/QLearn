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
  ['Read the evidence', 'The one sampled scone was shorter than the first batch average. What can you conclude?',
    ['Every scone in that batch was shorter.', 'The sample was shorter. The other scones and the cause are uncertain.'], 1,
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

function addChoice(host, prompt, options, correct, explanation, onCorrect) {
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
        feedback.textContent = 'Try again.';
        return;
      }
      feedback.textContent = explanation;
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
    'Correct. Hydrated wheat proteins form gluten, which can develop further with working.');

  const variables = document.querySelector('#variable-checks');
  for (const [name, role] of [
    ['Number of kneads', 0], ['Baked height', 1], ['Crumb tenderness', 1],
    ['Dough thickness', 2], ['Oven temperature', 2],
  ]) {
    addChoice(variables, name, variableRoles, role, 'Correct. ' + variableRoles[role] + ' variable.');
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
      report.textContent = 'Write a short report distinguishing observations, test limitations and the retest conclusion.';
      host.append(report);
      report.tabIndex = -1;
      report.focus();
      return;
    }
    const [title, question, choices, correct, explanation] = mystery[index];
    progress.textContent = 'Case stage ' + (index + 1) + ' of ' + mystery.length;
    const legend = addChoice(host, title + '. ' + question, choices, correct, explanation, (group) => {
      group.disabled = true;
      showStage(index + 1, true);
    });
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
}
