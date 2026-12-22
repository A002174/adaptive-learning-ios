const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-xdr-automation-governance-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique XDR automation-governance scenarios.');
const air = byId.get('xdr-air-action-review');
if (air?.expected?.accepted !== false || air?.action?.evidenceAttached || air?.action?.reviewerRecorded) errors.push('AIR review decision is inconsistent.');
const disruption = byId.get('xdr-attack-disruption-recovery');
if (disruption?.expected?.closureAllowed || !disruption?.event?.disruptionApplied || disruption?.event?.affectedIdentityRestored) errors.push('Attack-disruption recovery decision is inconsistent.');
const detection = byId.get('xdr-custom-detection-change-control');
const missing = [detection?.change?.owner ? null : 'owner', detection?.change?.testEvidence ? null : 'test evidence'].filter(Boolean);
if (detection?.expected?.accepted !== false || JSON.stringify(missing) !== JSON.stringify(detection.expected.missing)) errors.push('Custom-detection change-control decision is inconsistent.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic XDR automation-governance scenarios.`);
