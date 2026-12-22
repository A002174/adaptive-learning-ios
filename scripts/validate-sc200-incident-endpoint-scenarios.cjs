const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-incident-endpoint-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique incident/endpoint scenarios.');
const triage = byId.get('incident-alert-case-scope');
if (!triage?.incident?.alertIds?.every((id) => triage.alerts.some((alert) => alert.id === id))) errors.push('Incident does not retain all referenced alerts.');
const action = byId.get('endpoint-action-authority');
if (action?.authority?.canApproveIsolation || !action?.authority?.canCollectInvestigationPackage || action?.expected?.immediateAction !== 'collect investigation package') errors.push('Endpoint authority decision is inconsistent.');
const evidence = byId.get('endpoint-evidence-package-boundary');
const expectedRecord = evidence?.expected?.requiredRecord || [];
if (!evidence?.handoff?.hashRecorded || !expectedRecord.includes('integrity record') || !expectedRecord.includes('case ID')) errors.push('Evidence-package handoff lacks required integrity context.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic incident and endpoint scenarios.`);
