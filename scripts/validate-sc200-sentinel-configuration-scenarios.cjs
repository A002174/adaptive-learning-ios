const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-sentinel-configuration-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const expectedObjectives = new Set(['OPS-PLATFORM-01', 'OPS-INGEST-01', 'OPS-DETECT-03']);
if ((bundle.scenarios || []).length !== expectedObjectives.size) errors.push('Expected one scenario for each configuration objective.');
for (const scenario of bundle.scenarios || []) if (!expectedObjectives.delete(scenario.objectiveId) || !scenario.expected || !scenario.validation) errors.push(`Invalid scenario evidence: ${scenario.id}.`);
const role = bundle.scenarios.find((scenario) => scenario.id === 'sentinel-role-task-scope');
const selectedRole = role?.candidates?.find((candidate) => candidate.role === role?.expected?.role);
if (!selectedRole?.canCreateAnalyticsRules || selectedRole.scope !== 'workspace') errors.push('Role scenario expected role does not meet the narrow task scope.');
const connector = bundle.scenarios.find((scenario) => scenario.id === 'sentinel-connector-acceptance');
const selectedConnector = connector?.candidates?.find((candidate) => candidate.name === connector?.expected?.connector);
if (selectedConnector?.telemetry !== connector?.sourceRequirements?.telemetry || !selectedConnector?.requiresDcr || !selectedConnector?.reportsConnectedHost) errors.push('Connector scenario expected connector does not meet source requirements.');
const rule = bundle.scenarios.find((scenario) => scenario.id === 'sentinel-scheduled-rule-contract');
const missing = rule?.ruleContract?.requiredOutput?.filter((field) => !rule.queryOutputs.includes(field));
if (rule?.expected?.accepted !== false || JSON.stringify(missing) !== JSON.stringify(rule.expected.missingFields)) errors.push('Rule-contract scenario expected rejection does not match outputs.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic Sentinel configuration scenarios.`);
