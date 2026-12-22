const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-sentinel-response-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique Sentinel response scenarios.');
const automation = byId.get('sentinel-automation-rule-boundary');
if (automation?.expected?.choice !== 'automation rule' || automation?.proposal?.requiresExternalApi || automation?.proposal?.requiresMultiStepEnrichment) errors.push('Automation-rule decision is inconsistent.');
const playbook = byId.get('sentinel-playbook-authority');
if (playbook?.expected?.accepted !== false || playbook?.proposal?.connectorPermission !== 'read-only' || !playbook?.expected?.missing?.includes('write permission')) errors.push('Playbook authority decision is inconsistent.');
const closure = byId.get('sentinel-case-closure-boundary');
if (closure?.expected?.closureAllowed !== false || closure?.incident?.containmentRecorded || closure?.incident?.closureRationale) errors.push('Incident closure boundary is inconsistent.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic Sentinel response scenarios.`);
