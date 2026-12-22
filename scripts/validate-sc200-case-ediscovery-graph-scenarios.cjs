const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'scenarios', 'sc200-2027-case-ediscovery-graph-synthetic.v0.1.0.json'), 'utf8'));
const errors = [];
const byId = new Map((bundle.scenarios || []).map((scenario) => [scenario.id, scenario]));
if (byId.size !== 3) errors.push('Expected three unique case/eDiscovery/graph scenarios.');
const caseItem = byId.get('xdr-case-closure-evidence');
const caseMissing = [caseItem?.case?.owner ? null : 'owner', caseItem?.case?.closureRationale ? null : 'closure rationale'].filter(Boolean);
if (caseItem?.expected?.closureAllowed || JSON.stringify(caseMissing) !== JSON.stringify(caseItem.expected.missing)) errors.push('Case-closure evidence decision is inconsistent.');
const search = byId.get('purview-content-search-scope');
const searchMissing = search?.search?.locations?.length ? [] : ['locations'];
if (search?.expected?.accepted !== false || JSON.stringify(searchMissing) !== JSON.stringify(search.expected.missing)) errors.push('Content Search scope decision is inconsistent.');
const graph = byId.get('sentinel-graph-relationship-corroboration');
if (graph?.expected?.attributionAllowed || graph?.graphEdge?.rawEventCount !== 0) errors.push('Graph-corroboration boundary is inconsistent.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${bundle.scenarios.length} deterministic case, eDiscovery, and graph scenarios.`);
