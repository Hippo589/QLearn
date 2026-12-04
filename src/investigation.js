export const steps = [
  ['Prepare the bowl', 'Choose how much to knead this batch. Make a prediction before adding the flour.', 'Add flour'],
  ['Flour', 'The self-raising flour is in the bowl. Add thickened cream.', 'Add cream'],
  ['Cream', 'The thickened cream wets some of the flour. Add the lemonade.', 'Add lemonade'],
  ['Lemonade', 'Liquid hydrates the flour. Mix until the ingredients come together.', 'Mix'],
  ['Mix', 'The mixture has formed a rough dough. Transfer it to the bench.', 'Transfer dough'],
  ['Knead', 'Gently press and fold the dough.', 'Knead once'],
  ['Shape', 'Pat the dough to a consistent thickness of 2.5 cm.', 'Shape dough'],
  ['Cut', 'Cut rounds with a 6 cm cutter.', 'Cut rounds'],
  ['Bake', 'Bake at 200 °C fan-forced for 15 minutes. The animation compresses baking time.', 'Bake batch'],
  ['Inspect', 'Once cooled, look at the illustrative cut face, then record the qualitative outcome for this kneading treatment.', 'Record trial'],
  ['Trial recorded', 'Try a different knead count and compare the model outcomes.', 'Start next trial'],
];

export const outcomes = {
  3: 'Less gluten development. The scone may be tender and crumbly.',
  10: 'Moderate gluten development. The crumb may become firmer as the dough is worked.',
  20: 'More gluten development. The scone may feel firmer or tougher.',
};

export function startTrial() {
  return { step: 0, kneaded: 0, target: 3, prediction: '', reason: '' };
}

export function advanceTrial(trial, selection) {
  if (trial.step === 10) return startTrial();
  if (trial.step === 0) return { ...trial, ...selection, step: 1 };
  if (trial.step !== 5) return { ...trial, step: trial.step + 1 };
  const kneaded = trial.kneaded + 1;
  return { ...trial, kneaded, step: kneaded >= trial.target ? 6 : 5 };
}
