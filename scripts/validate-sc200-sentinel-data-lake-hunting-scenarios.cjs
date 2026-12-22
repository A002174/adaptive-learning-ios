const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-sentinel-data-lake-hunting-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique Sentinel Data Lake and notebook scenarios.');
const job = byId.get('sentinel-search-job-scope');
const selectedJob = job?.candidates?.find((candidate) => candidate.approach === job?.expected?.approach);
if (!selectedJob || selectedJob.maxHistoricalDays < job.requirement.dataAgeDays || job.requirement.dataAgeDays <= job.requirement.interactiveRetentionDays) errors.push('Search Job choice does not match the historical-range requirement.');
const summary = byId.get('sentinel-summary-rule-schema');
const required = [summary?.plannedQuery?.groupBy, summary?.plannedQuery?.timeField, summary?.plannedQuery?.metric];
const missing = required.filter((field) => !summary?.summaryOutput?.includes(field));
if (summary?.expected?.accepted !== false || JSON.stringify(missing) !== JSON.stringify(summary.expected.missingFields)) errors.push('Summary-rule schema decision is inconsistent.');
const notebook = byId.get('sentinel-notebook-data-boundary');
const selectedNotebook = notebook?.candidates?.find((candidate) => candidate.action === notebook?.expected?.action);
if (!selectedNotebook || selectedNotebook.writesData || !selectedNotebook.usesDeclaredDataset || notebook?.notebook?.connectorScope !== 'read-only') errors.push('Notebook action violates the declared data boundary.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic Sentinel Data Lake and notebook scenarios.`);
