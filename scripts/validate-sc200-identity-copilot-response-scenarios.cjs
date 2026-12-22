const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-identity-copilot-response-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique identity/Copilot response scenarios.');
const purview = byId.get('purview-compromised-entity-scope');
const unapproved = purview?.proposal?.custodians?.filter((item) => !purview.case.approvedCustodians.includes(item));
if (purview?.expected?.accepted !== false || JSON.stringify(unapproved) !== JSON.stringify(purview.expected.unapprovedCustodians)) errors.push('Purview case-scope decision is inconsistent.');
const mdi = byId.get('mdi-alert-remediation-boundary');
if (mdi?.expected?.disableIdentity || mdi?.alert?.corroboratingEvidence || mdi?.alert?.operatorCanDisableIdentity) errors.push('Defender for Identity remediation boundary is inconsistent.');
const copilot = byId.get('security-copilot-analyst-review');
if (copilot?.expected?.actionAllowed || copilot?.copilotOutput?.analystVerified || !copilot?.copilotOutput?.citedEvidence?.length) errors.push('Security Copilot analyst-review boundary is inconsistent.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic identity and Copilot response scenarios.`);
