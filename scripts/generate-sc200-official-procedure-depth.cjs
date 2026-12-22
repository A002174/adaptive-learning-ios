/* First authored procedure-depth slice.  These are original explanations
 * grounded in the cited Microsoft docs; they intentionally remain partial
 * until every procedure in each objective is independently reviewed. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const modes = ['acquisition', 'comprehension', 'consolidation', 'application', 'creation'];
const ref = (sourceId, locator) => [{ sourceId, locator }];
const rows = [
  {
    id: 'sentinel-connector-acceptance', objective: 'OPS-INGEST-01', sourceId: 'B-PROC-CONNECTORS', locator: 'connect-data-sources#validate-data-collection',
    statement: 'Treat a Sentinel connector as accepted only after its expected table contains recent, queryable events from the intended source; a connector page showing enabled status alone does not prove usable telemetry.',
    glances: ['Sentinel connector status is not evidence that events are queryable.', 'Validate ingestion by querying the expected table for recent source events.', 'Record the table, time window, source identity, and observed result as acceptance evidence.'],
    understand: 'A connector can authenticate or report enabled while the source, permissions, table mapping, or ingestion path still prevents useful events from arriving.',
    recall: 'What evidence turns a connector configuration into an accepted telemetry source?',
    scenario: 'A connector reports Connected, but the expected table has no events in the agreed validation window. What conclusion and next troubleshooting boundary should the analyst document?',
    create: 'Draft a connector acceptance record with expected table, source identity, time window, sample query, result, owner, and a follow-up if no events are found.'
  },
  {
    id: 'sentinel-scheduled-rule-window', objective: 'OPS-DETECT-03', sourceId: 'B-PROC-ANALYTICS', locator: 'detect-threats-built-in#configure-scheduled-analytics-rules',
    statement: 'A scheduled Sentinel analytics rule evaluates a query on its configured frequency over a configured lookup period; query time bounds, evaluation frequency, suppression, and incident grouping must be reviewed together to avoid blind spots or duplicate incidents.',
    glances: ['A scheduled analytics rule has both an evaluation frequency and a lookup period.', 'The query time range must be compatible with the rule lookup period.', 'Suppression and incident grouping change alert volume; they do not prove that detection logic is correct.'],
    understand: 'Changing frequency without considering lookup period can miss late-arriving records or repeatedly evaluate overlapping data; grouping can reduce duplicate incidents but can also hide distinct investigation context.',
    recall: 'Which four scheduled-rule settings must be reviewed with the query before declaring a detection operational?',
    scenario: 'A rule runs every five minutes, looks back one hour, and creates many similar incidents. What should be examined before raising a threshold or suppressing the rule?',
    create: 'Write a peer-reviewable scheduled-rule design note: data table, query time window, frequency, lookup period, grouping/suppression choice, test evidence, and rollback owner.'
  },
  {
    id: 'sentinel-automation-authority', objective: 'OPS-AUTO-10', sourceId: 'B-PROC-AUTOMATION', locator: 'automate-responses-with-playbooks#automation-rules-and-playbooks',
    statement: 'In Microsoft Sentinel, automation rules can add tags, change status, assign owners, or trigger playbooks when incident conditions match; playbook actions that change systems require approved permissions, scope, and a safe failure path.',
    glances: ['Automation rules act on matching incidents; playbooks run response workflows.', 'Tagging, assignment, and status changes are different from containment actions.', 'A playbook that changes a system needs approved permissions, scope, and failure handling.'],
    understand: 'Routing and enrichment can often be automated safely, while disruptive actions require explicit authority because a false positive can affect a user, device, or workload.',
    recall: 'What is the operational difference between an automation rule and a playbook, and what boundary applies to containment?',
    scenario: 'A phishing incident should be tagged and assigned automatically, but account disablement needs approval. Which steps can be automated and what control should gate the disruptive action?',
    create: 'Design an automation flow with incident condition, low-risk enrichment/routing, approval gate, action audit trail, failure behavior, and review date.'
  },
  {
    id: 'kql-filter-project-summarize', objective: 'HUNT-SENTINEL-02', sourceId: 'B-PROC-KQL', locator: 'write-queries#where-project-and-summarize',
    statement: 'In KQL, where narrows rows, project selects or renames output columns, and summarize aggregates rows by specified expressions; apply time and high-selectivity filters before aggregation, then project only the fields needed to interpret results.',
    glances: ['KQL where filters rows before later operators.', 'KQL project controls the columns returned to the analyst.', 'KQL summarize aggregates rows and must name the grouping expressions that preserve investigation context.'],
    understand: 'Filtering early reduces irrelevant data; projecting late enough to retain investigation keys prevents an aggregate from becoming an untraceable number.',
    recall: 'For a sign-in hunt, what do where, project, and summarize each contribute?',
    scenario: 'You need failed sign-ins by account and country for the last day, with a count and enough fields to pivot. What operator order and grouping keys preserve the evidence trail?',
    create: 'Draft a KQL hunt skeleton with an explicit time filter, relevant status filter, summarize grouping keys, projected pivot fields, and one stated limitation.'
  },
  {
    id: 'xdr-incident-scope-entities', objective: 'IR-XDR-01', sourceId: 'B-PROC-XDR-INCIDENTS', locator: 'm365d-incidents-overview#investigate-an-incident',
    statement: 'A Defender XDR incident can group related alerts and entities across products, but grouping is an investigation starting point: analysts must inspect alert evidence, affected identities/devices/mailboxes, timeline, and scope before concluding one causal story or taking response action.',
    glances: ['A Defender XDR incident groups related alerts and entities for investigation.', 'Grouped alerts are leads, not automatic proof of one causal chain.', 'Scope the affected identities, devices, mailboxes, and timeline before response.'],
    understand: 'Cross-product grouping accelerates pivots, but different alerts can reflect separate activity; entity and timeline review tests whether the proposed story fits the evidence.',
    recall: 'What must be examined before a grouped XDR incident is treated as one confirmed attack path?',
    scenario: 'An incident contains an email alert and a device alert for the same user but different times. How do you determine whether to contain one account, one device, both, or neither?',
    create: 'Create a concise incident-scope record listing alerts, entities, timeline evidence, competing explanations, authorized actions, and unresolved evidence.'
  },
];
const dimensions = { acquisition: 'recognition', comprehension: 'comprehension', consolidation: 'recall', application: 'application', creation: 'synthesis' };
const activity = (row, architecture, index) => {
  const base = { id: `procedure-${architecture}-${row.id}-${index}`, conceptIds: [row.id], architecture, sourceRefs: ref(row.sourceId, row.locator), provenance: 'source_grounded', options: [], feedback: '' };
  const rubric = { method: 'rubric_self_review', targets: [{ conceptId: row.id, dimension: dimensions[architecture], weight: 1 }], correctOptionIds: [], acceptedAnswers: [], correctOrder: [], criteria: [{ id: 'evidence-and-boundary', description: 'Uses the cited procedure, names evidence or configuration details, and preserves the authority/limitation boundary.', weight: 1, expected: row.statement }] };
  if (architecture === 'acquisition') return { ...base, format: 'glance', prompt: `Procedure micro-fact ${index + 1}/${row.glances.length}`, content: [row.glances[index]], estimatedSeconds: 8, effort: 1, assessment: null };
  if (architecture === 'comprehension') return { ...base, format: 'explanation', prompt: row.understand, content: ['Explain the cause-and-effect relationship, then compare with the source-linked procedure.'], estimatedSeconds: 90, effort: 2, assessment: rubric };
  if (architecture === 'consolidation') return { ...base, format: 'open_response', prompt: row.recall, content: ['Answer from memory. Expected criteria remain hidden until you answer or reveal them.'], estimatedSeconds: 60, effort: 2, assessment: rubric };
  if (architecture === 'application') return { ...base, format: 'open_response', prompt: row.scenario, content: ['Use only synthetic evidence. State the decision, supporting evidence, and one boundary.'], estimatedSeconds: 150, effort: 3, assessment: rubric };
  return { ...base, format: 'design_challenge', prompt: row.create, content: ['Build a synthetic artifact; include evidence, authority, owner, and review boundary.'], estimatedSeconds: 240, effort: 4, assessment: rubric };
};
const concepts = rows.map((row) => ({ id: row.id, revision: '0.1.0', statement: row.statement, type: 'procedure', topicIds: ['sc200-official-procedure-depth'], weight: 1, applicableModes: modes, sourceRefs: ref(row.sourceId, row.locator), provenance: 'source_grounded', aliases: [] }));
const pkg = {
  schemaVersion: '1.0', packageId: 'sc200-2027-official-procedure-depth', revision: '0.1.0', title: 'SC-200 official procedure depth', description: 'Original source-grounded procedure units. Objective coverage remains partial until independently reviewed.', syntheticDemo: false,
  sources: [
    { id: 'A01', title: 'SC-200 study guide', reference: 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/sc-200', origin: 'public', revision: '2027-01-19', rightsNote: 'Objective locator only.' },
    { id: 'B-PROC-CONNECTORS', title: 'Connect data sources to Microsoft Sentinel', reference: 'https://learn.microsoft.com/en-us/azure/sentinel/connect-data-sources', origin: 'public', revision: 'current', rightsNote: 'Original paraphrase with official locator.' },
    { id: 'B-PROC-ANALYTICS', title: 'Detect threats with analytics rules', reference: 'https://learn.microsoft.com/en-us/azure/sentinel/detect-threats-built-in', origin: 'public', revision: 'current', rightsNote: 'Original paraphrase with official locator.' },
    { id: 'B-PROC-AUTOMATION', title: 'Automate threat responses with playbooks', reference: 'https://learn.microsoft.com/en-us/azure/sentinel/automate-responses-with-playbooks', origin: 'public', revision: 'current', rightsNote: 'Original paraphrase with official locator.' },
    { id: 'B-PROC-KQL', title: 'Write KQL queries in Microsoft Sentinel', reference: 'https://learn.microsoft.com/en-us/azure/sentinel/write-queries', origin: 'public', revision: 'current', rightsNote: 'Original paraphrase with official locator.' },
    { id: 'B-PROC-XDR-INCIDENTS', title: 'Investigate incidents in Microsoft Defender XDR', reference: 'https://learn.microsoft.com/en-us/defender-xdr/m365d-incidents-overview', origin: 'public', revision: 'current', rightsNote: 'Original paraphrase with official locator.' }
  ],
  topics: [{ id: 'sc200-official-procedure-depth', title: 'Official-source procedure depth', parentId: null, weight: 1 }], concepts,
  relationships: concepts.slice(1).map((concept, index) => ({ from: concepts[index].id, to: concept.id, kind: 'related', strength: 0.5, explanation: 'Each procedure relies on evidence, scope, and documented operational boundaries.' })),
  activities: rows.flatMap((row) => modes.flatMap((architecture) => architecture === 'acquisition' ? row.glances.map((_, index) => activity(row, architecture, index)) : [activity(row, architecture, 0)])),
  coverage: rows.map((row) => ({ id: row.objective, objective: `Procedure-depth expansion for ${row.objective}`, status: 'partial', conceptIds: [row.id], sourceRef: { sourceId: 'A01', locator: row.objective }, notes: 'Adds official-source procedures, configuration details, scenarios, and bounded practice. Full objective review remains partial.' }))
};
fs.writeFileSync(path.join(root, 'curriculum', 'batches', 'sc200-2027-official-procedure-depth.v0.1.0.json'), `${JSON.stringify(pkg, null, 2)}\n`);
console.log(`Wrote ${pkg.concepts.length} procedure concepts and ${pkg.activities.length} activities.`);
