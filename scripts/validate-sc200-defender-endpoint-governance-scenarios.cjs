const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-defender-endpoint-governance-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique Defender Endpoint governance scenarios.');
const rule = byId.get('mde-rule-setting-staged-scope');
if (rule?.expected?.accepted !== false || rule?.proposal?.target !== 'all devices' || rule?.proposal?.pilotResultsAttached) errors.push('Rule-setting scope decision is inconsistent.');
const collection = byId.get('mde-custom-collection-minimization');
const unapproved = collection?.proposedArtifacts?.filter((artifact) => !collection.request.approvedArtifacts.includes(artifact));
if (collection?.expected?.accepted !== false || JSON.stringify(unapproved) !== JSON.stringify(collection.expected.unapprovedArtifacts)) errors.push('Custom collection minimization decision is inconsistent.');
const group = byId.get('mde-device-group-boundary');
const selected = group?.candidates?.find((candidate) => candidate.group === group?.expected?.group);
if (!selected?.containsTarget || selected.group !== group?.operator?.assignedGroup || group?.operator?.canManageOtherGroups) errors.push('Device-group boundary decision is inconsistent.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic Defender Endpoint governance scenarios.`);
