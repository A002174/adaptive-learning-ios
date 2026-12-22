const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-kql-hunting-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const ids = new Set();
for (const scenario of bundle.scenarios || []) {
  if (!scenario.id || ids.has(scenario.id)) errors.push('Scenario IDs must be unique and non-empty.');
  ids.add(scenario.id);
  if (!/^HUNT-XDR-0[1-3]$/.test(scenario.objectiveId || '')) errors.push(`${scenario.id} has an unexpected objective.`);
  if (!scenario.expected || !scenario.validation) errors.push(`${scenario.id} lacks deterministic expected evidence.`);
}
const tableFit = bundle.scenarios.find((scenario) => scenario.id === 'kql-table-fit-process-execution');
if (!tableFit?.availableTables.find((table) => table.name === tableFit.expected.table && tableFit.expected.requiredFields.every((field) => table.fields.includes(field)))) errors.push('Table-fit scenario does not prove required fields.');
const burst = bundle.scenarios.find((scenario) => scenario.id === 'kql-authentication-burst');
const failures = (burst?.events || []).filter((event) => event.ActionType === 'LogonFailed' && event.AccountUpn === 'alex@contoso.example').length;
if (failures !== burst?.expected?.result?.[0]?.failedCount) errors.push('Authentication-burst expected count does not match synthetic records.');
const pivot = bundle.scenarios.find((scenario) => scenario.id === 'kql-signin-to-endpoint-pivot');
const alex = pivot?.signIns?.find((event) => event.SignInId === pivot?.expected?.correlatedSignInId);
const processEvent = pivot?.processes?.find((event) => event.AccountUpn === alex?.AccountUpn);
const pat = pivot?.signIns?.find((event) => event.SignInId === pivot?.expected?.unmatchedSignInId);
if (!alex || !processEvent || !pat || processEvent.DeviceId !== 'd-01') errors.push('Sign-in-to-endpoint pivot expected relationships do not match synthetic records.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic KQL scenarios.`);
