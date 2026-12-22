const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-threat-hunting-graph-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique intelligence, hunt, and graph scenarios.');
const indicator = byId.get('sentinel-threat-indicator-expiry');
const active = indicator?.indicators?.find((item) => item.value === indicator?.expected?.activeValue);
if (!active || active.expiresOn <= active.now) errors.push('Threat-indicator expiry choice is inconsistent.');
const hunt = byId.get('sentinel-hunt-query-evidence');
if (!hunt?.expected?.accepted || !hunt?.hunt?.hypothesis || !hunt?.hunt?.queryHasTimeFilter || hunt?.hunt?.outputFields?.length < 3) errors.push('Hunting-query evidence contract is inconsistent.');
const graph = byId.get('xdr-hunting-graph-blast-radius');
const unsupportedTargets = graph?.relationships?.filter((edge) => !edge.supported).map((edge) => edge.to);
if (!unsupportedTargets?.every((node) => graph.expected.excludedNodes.includes(node)) || !graph.expected.includedNodes.includes('file:aa11')) errors.push('Hunting-graph blast-radius decision is inconsistent.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic intelligence, hunt, and graph scenarios.`);
