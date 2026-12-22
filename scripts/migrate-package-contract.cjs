/*
 * One-time, lossless contract migration for early generated curriculum
 * batches. Renderer aliases and early dimension labels are normalized to the
 * v1 portable package schema before an app is allowed to import them.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const formatMap = {
  glance_check: 'glance',
  explanation_check: 'explanation',
  scenario: 'open_response',
  synthetic_scenario: 'open_response',
};
const dimensionMap = { 'glance-check': 'recognition', understanding: 'comprehension' };

const files = [
  ...fs.readdirSync(path.join(root, 'curriculum', 'batches')).filter((file) => file.endsWith('.json')).map((file) => path.join(root, 'curriculum', 'batches', file)),
  path.join(root, 'curriculum', 'packages', 'sc200-2027-mobile-course.v0.1.0.json'),
];

for (const file of files) {
  const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const activity of pkg.activities) {
    activity.format = formatMap[activity.format] || activity.format;
    if (activity.assessment?.targets) {
      for (const target of activity.assessment.targets) target.dimension = dimensionMap[target.dimension] || target.dimension;
    }
  }
  fs.writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
}

console.log(`Migrated ${files.length} curriculum packages to the v1 portable contract.`);
