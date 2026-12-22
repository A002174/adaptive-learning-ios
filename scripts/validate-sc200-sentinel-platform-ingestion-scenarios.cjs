const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-sentinel-platform-ingestion-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique Sentinel platform and ingestion scenarios.');
const retention = byId.get('sentinel-retention-scope');
const plan = retention?.candidates?.find((candidate) => candidate.name === retention?.expected?.plan);
if (!plan || plan.interactiveDays < retention.requirement.interactiveDays || plan.archiveDays < retention.requirement.searchableArchiveDays) errors.push('Retention scenario expected plan does not meet the investigation window.');
const ama = byId.get('sentinel-ama-dcr-evidence-path');
const collector = ama?.candidates?.find((candidate) => candidate.name === ama?.expected?.collector);
if (!collector || collector.agent !== ama.requirements.agent || !collector.dcrAssociated || !collector.hostHealth || !ama.requirements.events.every((eventId) => collector.events.includes(eventId))) errors.push('AMA/DCR scenario expected collector does not meet collection requirements.');
const custom = byId.get('sentinel-custom-table-schema-contract');
const missing = custom?.requiredOutputs?.filter((field) => !custom.transformationOutputs.includes(field));
if (custom?.expected?.accepted !== false || JSON.stringify(missing) !== JSON.stringify(custom.expected.missingFields)) errors.push('Custom-table scenario expected rejection does not match the transformation output.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic Sentinel platform and ingestion scenarios.`);
