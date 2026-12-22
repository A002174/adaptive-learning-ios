/* Counts deterministic synthetic scenario evidence without conflating it
 * with curriculum or hands-on completion. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const objectives = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'sc200-2027-objectives.json'), 'utf8'));
const expected = [];
for (const domain of objectives.domains || []) for (const group of domain.groups || []) for (const [objectiveId, objective] of group.objectives || []) expected.push({ objectiveId, objective });
const scenariosDir = path.join(root, 'curriculum', 'scenarios');
const byObjective = new Map();
const errors = [];
for (const filename of fs.readdirSync(scenariosDir).filter((name) => name.endsWith('.json')).sort()) {
  const bundle = JSON.parse(fs.readFileSync(path.join(scenariosDir, filename), 'utf8'));
  for (const scenario of bundle.scenarios || []) {
    if (!scenario.id || !scenario.objectiveId || !scenario.expected || !scenario.validation) errors.push(`${filename} contains incomplete scenario evidence.`);
    byObjective.set(scenario.objectiveId, [...(byObjective.get(scenario.objectiveId) || []), { filename, scenarioId: scenario.id }]);
  }
}
const audit = expected.map((objective) => ({ ...objective, scenarioEvidence: byObjective.get(objective.objectiveId) || [] }));
const report = {
  summary: {
    generatedAt: '2026-12-22', curriculumRevision: 'SC200-2027-01', totalObjectives: expected.length,
    objectivesWithSyntheticScenarioEvidence: audit.filter((item) => item.scenarioEvidence.length).length,
    scenarioCount: audit.reduce((count, item) => count + item.scenarioEvidence.length, 0),
    errors, completionEligible: 0,
    rule: 'Synthetic scenarios are original learning validation artifacts. They neither replace source review nor authorize hands-on validation.'
  },
  objectives: audit
};
fs.writeFileSync(path.join(root, 'curriculum', 'sc200-2027-synthetic-scenario-audit.json'), `${JSON.stringify(report, null, 2)}\n`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(JSON.stringify(report.summary, null, 2));
