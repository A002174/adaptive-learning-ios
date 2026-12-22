const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-defender-operations-controls-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique Defender operations-control scenarios.');
const notification = byId.get('defender-notification-recipient-scope');
const unexpected = notification?.proposedRecipients?.filter((recipient) => !notification.policy.approvedRecipients.includes(recipient));
if (notification?.expected?.accepted !== false || JSON.stringify(unexpected) !== JSON.stringify(notification.expected.unexpectedRecipients)) errors.push('Notification recipient scope decision is inconsistent.');
const suppression = byId.get('defender-alert-suppression-expiry');
if (suppression?.expected?.accepted !== false || suppression?.proposal?.suppressionDays !== null) errors.push('Alert suppression expiry decision is inconsistent.');
const feature = byId.get('defender-advanced-feature-change');
const missing = [feature?.proposal?.pilotEvidence ? null : 'pilot evidence', feature?.proposal?.rollbackPlan ? null : 'rollback plan'].filter(Boolean);
if (feature?.expected?.accepted !== false || JSON.stringify(missing) !== JSON.stringify(feature.expected.missing)) errors.push('Advanced feature change decision is inconsistent.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic Defender operations-control scenarios.`);
