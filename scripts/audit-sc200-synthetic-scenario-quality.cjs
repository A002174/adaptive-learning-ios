/* Applies conservative structural quality gates to original deterministic
 * learning scenarios. It never treats a scenario as tenant or hands-on proof. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const scenariosDir = path.join(root, 'curriculum', 'scenarios');
const objectives = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'sc200-2027-objectives.json'), 'utf8'));
const objectiveIds = new Set();
for (const domain of objectives.domains || []) for (const group of domain.groups || []) for (const [id] of group.objectives || []) objectiveIds.add(id);
const errors = [];
const bundles = [];
const byObjective = new Map();
for (const filename of fs.readdirSync(scenariosDir).filter((name) => name.endsWith('.json')).sort()) {
  const bundle = JSON.parse(fs.readFileSync(path.join(scenariosDir, filename), 'utf8'));
  const problems = [];
  if (bundle.curriculumRevision !== 'SC200-2027-01') problems.push('wrong curriculum revision');
  if (bundle.status !== 'partial_synthetic_validation_bundle') problems.push('missing partial synthetic status');
  if (bundle.completionEligible !== false) problems.push('must not be completion eligible');
  if (!bundle.purpose || !/original deterministic/i.test(bundle.purpose)) problems.push('missing original deterministic purpose');
  if (!Array.isArray(bundle.sources) || !bundle.sources.length) problems.push('missing source metadata');
  if (!Array.isArray(bundle.remainingGates) || !bundle.remainingGates.length) problems.push('missing remaining gates');
  const ids = new Set();
  for (const scenario of bundle.scenarios || []) {
    if (!scenario.id || ids.has(scenario.id)) problems.push(`invalid or duplicate scenario id: ${scenario.id}`);
    ids.add(scenario.id);
    if (!objectiveIds.has(scenario.objectiveId)) problems.push(`unknown objective: ${scenario.objectiveId}`);
    if (!scenario.title || !scenario.expected || !scenario.validation) problems.push(`incomplete decision evidence: ${scenario.id}`);
    if (typeof scenario.validation !== 'string' || scenario.validation.trim().length < 45) problems.push(`weak validation statement: ${scenario.id}`);
    byObjective.set(scenario.objectiveId, [...(byObjective.get(scenario.objectiveId) || []), { filename, scenarioId: scenario.id }]);
  }
  if (!(bundle.scenarios || []).length) problems.push('contains no scenarios');
  if (problems.length) errors.push(`${filename}: ${problems.join('; ')}`);
  bundles.push({ filename, scenarioCount: (bundle.scenarios || []).length, problems });
}
for (const id of objectiveIds) if (!byObjective.has(id)) errors.push(`No deterministic scenario for ${id}.`);
const report = {
  summary: {
    generatedAt: '2026-12-22', curriculumRevision: 'SC200-2027-01',
    bundleCount: bundles.length, scenarioCount: [...byObjective.values()].reduce((count, entries) => count + entries.length, 0),
    objectivesWithScenarioEvidence: byObjective.size, errors,
    completionEligible: 0,
    rule: 'Scenario quality checks only validate original deterministic learning artifacts; they never authorize production work or prove hands-on competence.'
  },
  bundles,
  objectiveEvidence: [...byObjective.entries()].map(([objectiveId, scenarios]) => ({ objectiveId, scenarios })).sort((a, b) => a.objectiveId.localeCompare(b.objectiveId))
};
fs.writeFileSync(path.join(root, 'curriculum', 'sc200-2027-synthetic-scenario-quality-audit.json'), `${JSON.stringify(report, null, 2)}\n`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(JSON.stringify(report.summary, null, 2));
