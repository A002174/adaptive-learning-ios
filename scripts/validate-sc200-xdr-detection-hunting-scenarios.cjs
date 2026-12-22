const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-xdr-detection-hunting-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique XDR detection and hunting scenarios.');
const detection = byId.get('xdr-custom-detection-contract');
const missing = [detection?.ruleContract?.requiredEntity, detection?.ruleContract?.requiredTime].filter((field) => !detection?.queryOutput?.includes(field));
if (detection?.expected?.accepted !== false || JSON.stringify(missing) !== JSON.stringify(detection.expected.missing)) errors.push('Custom-detection contract decision is inconsistent.');
const coverage = byId.get('xdr-mitre-coverage-boundary');
if (coverage?.expected?.claimAccepted !== false || !coverage?.evidence?.telemetryPresent || coverage?.evidence?.detectionRuleMapped || coverage?.evidence?.validatedAlert) errors.push('MITRE coverage claim is inconsistent with evidence.');
const intel = byId.get('xdr-threat-intel-corroboration');
if (intel?.expected?.attributionAllowed || intel?.indicator?.confidence !== 'medium' || intel?.indicator?.expired || !(intel?.tenantEvidence || []).length) errors.push('Threat-intelligence corroboration boundary is inconsistent.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic XDR detection and hunting scenarios.`);
