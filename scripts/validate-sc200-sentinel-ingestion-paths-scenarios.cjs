const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-sentinel-ingestion-paths-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique Sentinel ingestion-path scenarios.');
const wef = byId.get('sentinel-wef-forwarding-path');
if (wef?.expected?.accepted !== false || wef?.path?.subscriptionEnabled || wef?.path?.workspaceEvidence) errors.push('WEF forwarding decision is inconsistent.');
const cef = byId.get('sentinel-syslog-cef-normalization');
const missing = cef?.requiredFields?.filter((field) => !cef?.candidate?.normalizedFields?.includes(field));
if (cef?.expected?.accepted !== false || JSON.stringify(missing) !== JSON.stringify(cef.expected.missingFields)) errors.push('Syslog/CEF normalization decision is inconsistent.');
const activity = byId.get('sentinel-activity-log-single-path');
const enabledPaths = activity?.paths?.filter((item) => item.enabled).length;
if (activity?.expected?.accepted !== false || enabledPaths !== 2) errors.push('Activity-log duplication decision is inconsistent.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic Sentinel ingestion-path scenarios.`);
