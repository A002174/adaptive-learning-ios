const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-m365-identity-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique M365/identity scenarios.');
const entra = byId.get('entra-risk-corroboration');
if (entra?.expected?.decision !== 'investigate before remediation' || !entra?.expected?.requiredContext?.includes('authorized remediation path')) errors.push('Entra risk scenario does not retain authority boundary.');
const audit = byId.get('purview-audit-scope');
if (audit?.expected?.accepted !== false || !audit?.expected?.missing?.includes('mailbox-related audit record scope')) errors.push('Purview audit scenario does not reject the incorrect record scope.');
const graph = byId.get('ediscovery-graph-evidence-boundary');
if (!graph?.records?.some((record) => record.source === 'Graph activity log') || graph?.expected?.activityLogUse !== 'timeline and actor/context lead') errors.push('Graph/eDiscovery scenario does not retain metadata boundary.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic M365 and identity scenarios.`);
