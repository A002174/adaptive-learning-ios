const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const plan = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'sc200-2027-authorized-validation-plan.json'), 'utf8'));
const objectives = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'sc200-2027-objectives.json'), 'utf8'));
const expected = [];
for (const domain of objectives.domains || []) for (const group of domain.groups || []) for (const [id] of group.objectives || []) expected.push(id);
const entries = new Map((plan.entries || []).map((entry) => [entry.objectiveId, entry]));
const errors = [];
for (const id of expected) {
  const entry = entries.get(id);
  if (!entry) { errors.push(`Missing validation plan entry: ${id}`); continue; }
  if (entry.status !== 'planned_authorized_validation' || entry.authorizationRequired !== true) errors.push(`Invalid authorization status: ${id}`);
  if (!entry.executionBoundary || !entry.evidenceToCapture?.length || !entry.objectiveSpecificChecks?.length) errors.push(`Incomplete validation plan entry: ${id}`);
  if (!/cannot promote/i.test(entry.completionPolicy || '')) errors.push(`Missing non-promotion policy: ${id}`);
}
for (const id of entries.keys()) if (!expected.includes(id)) errors.push(`Unknown validation plan entry: ${id}`);
const report = { generatedAt: '2026-12-22', curriculumRevision: 'SC200-2027-01', plannedObjectives: entries.size, errors, completionEligible: 0, rule: 'Planned validation entries are not execution evidence and never authorize production actions.' };
fs.writeFileSync(path.join(root, 'curriculum', 'sc200-2027-authorized-validation-plan-audit.json'), `${JSON.stringify(report, null, 2)}\n`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(JSON.stringify(report, null, 2));
