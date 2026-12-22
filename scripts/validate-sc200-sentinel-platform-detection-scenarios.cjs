const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-sentinel-platform-detection-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique Sentinel platform/detection scenarios.');
const workbook = byId.get('sentinel-workbook-query-parameter');
if (workbook?.expected?.accepted !== false || workbook?.workbook?.queryHasTimeFilter || workbook?.workbook?.timeParameterBound) errors.push('Workbook time-boundary decision is inconsistent.');
const optimization = byId.get('sentinel-optimization-recommendation-evidence');
const selected = optimization?.recommendations?.find((item) => item.name === optimization?.expected?.name);
if (!selected?.evidence?.requiredTelemetry || selected?.evidence?.connectorHealth !== 'disconnected') errors.push('Optimization recommendation selection is inconsistent.');
const anomaly = byId.get('sentinel-anomaly-baseline-boundary');
if (anomaly?.expected?.incidentConfirmed || anomaly?.anomaly?.baselineDaysAvailable >= 7 || anomaly?.anomaly?.corroboratingSignals !== 0) errors.push('Anomaly baseline boundary is inconsistent.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic Sentinel platform and detection scenarios.`);
