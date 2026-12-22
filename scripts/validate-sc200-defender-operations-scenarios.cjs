const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-defender-operations-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique Defender operations scenarios.');
const detection = byId.get('xdr-custom-detection-change');
if (detection?.expected?.accepted !== false || detection?.proposal?.owner !== null || !detection?.expected?.missing?.includes('owner')) errors.push('Custom-detection governance scenario is inconsistent.');
const asr = byId.get('mde-asr-staged-enforcement');
if (asr?.expected?.accepted !== false || asr?.policy?.pilotEvidence !== false || !/pilot|audit/.test(asr?.expected?.firstStep || '')) errors.push('ASR rollout scenario is inconsistent.');
const disruption = byId.get('xdr-attack-disruption-review');
if (disruption?.expected?.closureAllowed !== false || disruption?.incident?.evidenceReviewed || disruption?.incident?.recoveryAuthorized || disruption?.expected?.requiredChecks?.length !== 5) errors.push('Attack-disruption review scenario is inconsistent.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic Defender operations scenarios.`);
