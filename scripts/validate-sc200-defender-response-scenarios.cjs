const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-defender-response-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique Defender response scenarios.');
const cloud = byId.get('defender-cloud-alert-prioritization');
const selectedAlert = cloud?.alerts?.find((alert) => alert.resource === cloud?.expected?.resource);
if (!selectedAlert?.internetExposed || !selectedAlert?.production || !selectedAlert?.evidenceComplete) errors.push('Cloud alert priority choice does not meet the stated evidence criteria.');
const timeline = byId.get('defender-endpoint-timeline-evidence-boundary');
const selectedConclusion = timeline?.candidateConclusions?.find((candidate) => candidate.statement === timeline?.expected?.statement);
if (!selectedConclusion?.supported || selectedConclusion.supported !== timeline.expected.supported) errors.push('Timeline conclusion exceeds or conflicts with observable evidence.');
const entity = byId.get('defender-endpoint-entity-pivot');
const selectedPivot = entity?.candidates?.find((candidate) => candidate.pivot === entity?.expected?.pivot);
if (!selectedPivot || !entity?.evidence?.fileHash || selectedPivot.linksTo.length < entity.expected.minimumLinks) errors.push('Entity pivot does not meet the evidence-link requirement.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic Defender response scenarios.`);
