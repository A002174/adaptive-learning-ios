/* Concrete source-backed depth additions identified by independent QA. */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const source = (sourceId, locator) => [{ sourceId, locator }];
const dimensions = { acquisition: 'recognition', comprehension: 'comprehension', consolidation: 'recall', application: 'application', creation: 'synthesis' };
const concepts = [
  ['sentinel-built-in-roles', 'Microsoft Sentinel Reader is for viewing Sentinel data; Microsoft Sentinel Responder adds incident management; Microsoft Sentinel Contributor can create and manage Sentinel content but should not be used as a substitute for least-privilege role assignment.', 'B-QA-ROLES', 'roles#built-in-azure-roles-for-microsoft-sentinel'],
  ['kql-leftouter-join', 'A KQL leftouter join returns every row from the left input and matching rows from the right input; unmatched right-side columns are null. Use it when sign-ins must remain visible even when no endpoint match exists.', 'B-QA-KQL-JOIN', 'join-leftouter'],
  ['xdr-deviceprocessevents-time-scope', 'DeviceProcessEvents is an Advanced Hunting table for process-creation events. Use its Timestamp column for an explicit time filter such as Timestamp > ago(7d) before narrowing process or device evidence.', 'B-QA-XDR-SCHEMA', 'advanced-hunting-deviceprocessevents-table'],
];
const act = (concept, architecture) => {
  const [id, statement, sourceId, locator] = concept;
  const nonObjective = {
    method: 'rubric_self_review', targets: [{ conceptId: id, dimension: dimensions[architecture], weight: 1 }], correctOptionIds: [], acceptedAnswers: [], correctOrder: [],
    criteria: [{ id: 'source-aligned', description: 'States the exact role, query behavior, or table/time-scope boundary.', weight: 1, expected: statement }]
  };
  const base = { id: `qa-depth-${architecture}-${id}`, conceptIds: [id], architecture, sourceRefs: source(sourceId, locator), provenance: 'source_grounded', options: [], feedback: statement };
  if (architecture === 'acquisition') return { ...base, format: 'glance', prompt: `Name the operational boundary for ${id.replaceAll('-', ' ')}.`, content: [statement], estimatedSeconds: 12, effort: 1, assessment: null };
  if (architecture === 'comprehension') return { ...base, format: 'explanation', prompt: statement, content: ['Explain why this distinction prevents an over-privileged configuration or misleading investigation result.'], estimatedSeconds: 75, effort: 2, assessment: nonObjective };
  if (architecture === 'consolidation') return [
    { ...base, id: `${base.id}-scaffold`, format: 'open_response', prompt: id === 'kql-leftouter-join' ? 'From memory, explain when leftouter is safer than inner for a sign-in-to-endpoint correlation.' : id === 'sentinel-built-in-roles' ? 'From memory, distinguish Reader, Responder, and Contributor by the work each role permits.' : 'From memory, state the table and timestamp column needed to scope process-creation hunting.', content: ['Use the cited distinction; reveal criteria only after you respond or choose to review them.'], estimatedSeconds: 30, effort: 1, assessment: nonObjective },
    { ...base, id: `${base.id}-check`, format: 'fill_blank', prompt: id === 'kql-leftouter-join' ? 'Which KQL join retains all sign-ins even if no endpoint row matches?' : id === 'sentinel-built-in-roles' ? 'Which Sentinel role can manage incidents without granting Contributor-level content changes?' : 'Which Advanced Hunting table contains process-creation events?', content: ['Optional deterministic recall check.'], options: [], estimatedSeconds: 45, effort: 2, assessment: { method: 'objective', targets: [{ conceptId: id, dimension: 'recall', weight: 1 }], correctOptionIds: [], acceptedAnswers: [id === 'kql-leftouter-join' ? 'leftouter' : id === 'sentinel-built-in-roles' ? 'Microsoft Sentinel Responder' : 'DeviceProcessEvents'], correctOrder: [], criteria: [] } }
  ];
  if (architecture === 'application') return { ...base, format: 'scenario_choice', prompt: id === 'kql-leftouter-join' ? 'A hunt must preserve every sign-in while showing endpoint data when available. Choose the join behavior.' : id === 'sentinel-built-in-roles' ? 'An analyst only needs to view Sentinel data. Choose the least-privilege built-in role.' : 'You need process-creation evidence from the last seven days. Name the table and time-boundary.', content: ['State the choice and its evidence boundary.'], estimatedSeconds: 110, effort: 2, assessment: nonObjective };
  return { ...base, format: 'design_challenge', prompt: `Draft a peer-reviewable query or access-design note using ${id.replaceAll('-', ' ')}.`, content: ['Include the exact selection, why it is needed, and a least-privilege or evidence-limit note.'], estimatedSeconds: 180, effort: 3, assessment: nonObjective };
};
const pkg = {
  schemaVersion: '1.0', packageId: 'sc200-2027-qa-depth', revision: '0.1.0', title: 'SC-200 QA depth additions', description: 'Concrete role and KQL/schema depth required by source review.', syntheticDemo: false,
  sources: [
    { id: 'A01', title: 'SC-200 study guide', reference: 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/sc-200', origin: 'public', revision: '2027-01-19', rightsNote: 'Objective locator only.' },
    { id: 'B-QA-ROLES', title: 'Microsoft Sentinel roles', reference: 'https://learn.microsoft.com/en-us/azure/sentinel/roles', origin: 'public', revision: 'current', rightsNote: 'Original paraphrase with official locator.' },
    { id: 'B-QA-KQL-JOIN', title: 'KQL leftouter join', reference: 'https://learn.microsoft.com/en-us/kusto/query/join-leftouter', origin: 'public', revision: 'current', rightsNote: 'Original paraphrase with official locator.' },
    { id: 'B-QA-XDR-SCHEMA', title: 'DeviceProcessEvents table', reference: 'https://learn.microsoft.com/en-us/defender-xdr/advanced-hunting-deviceprocessevents-table', origin: 'public', revision: 'current', rightsNote: 'Original paraphrase with official locator.' }
  ],
  topics: [{ id: 'sc200-qa-depth', title: 'SC-200 concrete product and query depth', parentId: null, weight: 1 }],
  concepts: concepts.map(([id, statement, sourceId, locator]) => ({ id, revision: '0.1.0', statement, type: 'procedure', topicIds: ['sc200-qa-depth'], weight: 1, applicableModes: Object.keys(dimensions), sourceRefs: source(sourceId, locator), provenance: 'source_grounded', aliases: [] })),
  relationships: [], activities: concepts.flatMap((concept) => Object.keys(dimensions).flatMap((architecture) => act(concept, architecture))),
  coverage: [
    { id: 'OPS-PLATFORM-01', objective: 'Select Microsoft Sentinel roles and scope', status: 'partial', conceptIds: ['sentinel-built-in-roles'], sourceRef: { sourceId: 'A01', locator: 'OPS-PLATFORM-01' }, notes: 'Adds concrete built-in role distinctions; broader configuration coverage remains partial.' },
    { id: 'HUNT-SENTINEL-02', objective: 'Use KQL to hunt in Microsoft Sentinel', status: 'partial', conceptIds: ['kql-leftouter-join'], sourceRef: { sourceId: 'A01', locator: 'HUNT-SENTINEL-02' }, notes: 'Adds exact leftouter join behavior; broader query coverage remains partial.' },
    { id: 'HUNT-XDR-01', objective: 'Hunt in Microsoft Defender XDR', status: 'partial', conceptIds: ['xdr-deviceprocessevents-time-scope'], sourceRef: { sourceId: 'A01', locator: 'HUNT-XDR-01' }, notes: 'Adds concrete table and time-scope example; broader schema coverage remains partial.' }
  ]
};
const out = path.join(root, 'curriculum', 'batches', 'sc200-2027-qa-concrete-depth.v0.1.0.json');
fs.writeFileSync(out, `${JSON.stringify(pkg, null, 2)}\n`);
console.log(`Wrote ${out}`);
