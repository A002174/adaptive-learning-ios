/* Consolidates original, source-grounded SC-200 learning batches into one
 * mobile course package. It intentionally separates in-app curriculum
 * completion from optional external lab verification. */
const fs = require('fs');
const path = require('path');
const { contentDigest, assertRevisionIntegrity } = require('./lib/course-revision-integrity.cjs');

const root = path.resolve(__dirname, '..');
const batchesDir = path.join(root, 'curriculum', 'batches');
const packagePath = path.join(root, 'curriculum', 'packages', 'sc200-2027-mobile-course.v0.1.0.json');
const integrityPath = path.join(root, 'curriculum', 'packages', 'sc200-2027-mobile-course.integrity.json');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'sc200-2027-coverage-manifest.json'), 'utf8'));
const batches = fs.readdirSync(batchesDir)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => JSON.parse(fs.readFileSync(path.join(batchesDir, name), 'utf8')));

const uniqueById = (items) => {
  const result = [];
  const seen = new Set();
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      result.push(item);
    }
  }
  return result;
};
const uniqueRelationships = (items) => {
  const seen = new Set();
  return items.filter((item) => {
    const key = `${item.from}|${item.to}|${item.kind}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const routeByObjective = new Map(manifest.objectives.map((objective) => [objective.objectiveId, objective]));
const coverage = manifest.objectives.map((objective) => {
  const route = routeByObjective.get(objective.objectiveId);
  const conceptIds = [...new Set(route.requiredRoutes.flatMap((item) => item.conceptIds))];
  const sourceRef = route.requiredRoutes.flatMap((item) => item.sourceRefs)[0];
  const sourceStates = route.requiredRoutes.map((item) => item.state);
  const semanticStatus = sourceStates.every((state) => state === 'complete') ? 'mapped' : sourceStates.some((state) => state.includes('partial')) ? 'partial' : 'gap';
  return {
    id: objective.objectiveId,
    objective: objective.objective,
    status: semanticStatus,
    conceptIds,
    sourceRef,
    notes: semanticStatus === 'mapped'
      ? 'Source-semantic coverage review passed for the in-app routes. External lab or tenant practice remains optional.'
      : 'In-app route activity is present, but source-semantic review remains partial. External lab or tenant practice is optional and tracked separately.'
  };
});

const baseActivities = uniqueById(batches.flatMap((item) => item.activities || []));
const concepts = uniqueById(batches.flatMap((item) => item.concepts || []));
const topicsById = new Map(uniqueById(batches.flatMap((item) => item.topics || [])).map((topic) => [topic.id, topic.title]));
// A Glance is an independently understandable, source-linked micro-fact.  We
// only split at complete-sentence/semicolon boundaries—not word count or
// commas—and attach enough subject context to prevent pronoun fragments.
const glanceUnitsFor = (concept) => {
  const clauses = concept.statement
    .split(/;\s*|(?<=[.!?])\s+/)
    .map((clause) => clause.trim())
    .filter(Boolean);
  const context = topicsById.get(concept.topicIds[0]) || concept.id.replace(/[-_]/g, ' ');
  const subject = concept.statement.match(/^(.{3,90}?)(?:\s+(?:is|are|can|must|should|uses?|provides?|supports?|helps?|returns?|contains?)\b)/i)?.[1] || context;
  const standalone = (clause) => /^(it|they|this|these|those|use|choose|do not)\b/i.test(clause)
    ? `${subject}: ${clause.charAt(0).toLowerCase()}${clause.slice(1)}`
    : clause;
  return clauses.map((clause, index) => {
    const content = standalone(clause);
    const words = content.split(/\s+/).length;
    return ({
    id: `glance-${concept.id}-${index + 1}`,
    conceptIds: [concept.id],
    architecture: 'acquisition',
    format: 'glance',
    prompt: `${context} · ${index + 1}/${clauses.length}`,
    content: [content],
    options: [],
    estimatedSeconds: words <= 20 ? 2 : words <= 36 ? 5 : 8,
    effort: 1,
    sourceRefs: concept.sourceRefs,
    provenance: 'source_grounded',
    assessment: null,
    feedback: ''
    });
  });
};
const rawMicroGlances = concepts.flatMap(glanceUnitsFor);
// A repeated sentence does not represent a second independent fact. Preserve
// it only when its concept-specific context makes the distinction explicit.
const glanceConcepts = new Map(concepts.map((concept) => [concept.id, concept]));
const usedGlancePayloads = new Set();
const microGlances = rawMicroGlances.map((activity) => {
  const payload = activity.content.join('\n');
  if (!usedGlancePayloads.has(payload)) {
    usedGlancePayloads.add(payload);
    return activity;
  }
  const concept = glanceConcepts.get(activity.conceptIds[0]);
  const contextualized = `${concept?.id.replaceAll('-', ' ') || 'SC-200 context'}: ${payload.charAt(0).toLowerCase()}${payload.slice(1)}`;
  usedGlancePayloads.add(contextualized);
  return { ...activity, content: [contextualized] };
});
// Each architecture gets a concise, low-effort entry point.  These are not
// auto-scored shortcuts: they teach the same source-linked concept with an
// appropriate scaffold, while the fuller activity remains available for
// learners who choose more time/effort.
const shortVariants = concepts.flatMap((concept) => ['comprehension', 'consolidation', 'application', 'creation'].map((architecture) => {
  const sourceRefs = concept.sourceRefs;
  const spec = {
    comprehension: { format: 'explanation', prompt: `In one sentence, explain this distinction: ${concept.statement}`, content: ['Name the capability, its purpose, and one limit.'], effort: 1, seconds: 30, dimension: 'comprehension' },
    consolidation: { format: 'open_response', prompt: `From memory, state the key fact about ${concept.id.replaceAll('-', ' ')}.`, content: ['Then reveal the cited criteria to self-review.'], effort: 1, seconds: 30, dimension: 'recall' },
    application: { format: 'open_response', prompt: `Synthetic alert: which source-grounded fact about ${concept.id.replaceAll('-', ' ')} should constrain your next decision?`, content: ['State one evidence check before an authorized action.'], effort: 1, seconds: 30, dimension: 'application' },
    creation: { format: 'design_challenge', prompt: `Draft one reviewable line for a runbook that uses ${concept.id.replaceAll('-', ' ')}.`, content: ['Include the fact, an evidence source, and a boundary.'], effort: 1, seconds: 30, dimension: 'synthesis' },
  }[architecture];
  return {
    id: `quick-${architecture}-${concept.id}`, conceptIds: [concept.id], architecture,
    format: spec.format, prompt: spec.prompt, content: spec.content, options: [], estimatedSeconds: spec.seconds, effort: spec.effort,
    sourceRefs, provenance: 'generated_supplement',
    assessment: { method: 'rubric_self_review', targets: [{ conceptId: concept.id, dimension: spec.dimension, weight: 1 }], correctOptionIds: [], acceptedAnswers: [], correctOrder: [], criteria: [{ id: 'source-grounded-brief', description: 'Names the source-grounded fact and preserves its decision or evidence boundary.', weight: 1, expected: concept.statement }] },
    feedback: 'This is a concise scaffold. Reveal the source-linked criteria to compare your response; self-review is not verified mastery.'
  };
}));
// Objective evidence is deliberately sparse until a concept has a genuine,
// architecture-appropriate deterministic check. Do not turn a statement
// recognition card into application or creation mastery.
const specialChecks = [
  {
    id: 'check-application-sentinel-responder', conceptIds: ['sentinel-built-in-roles'], architecture: 'application', format: 'scenario_choice',
    prompt: 'An analyst must update an existing Sentinel incident but must not create or modify analytics content. Which built-in role is the least-privilege fit?',
    content: ['Apply the role boundary to this incident-management task.'],
    options: [
      { id: 'reader', text: 'Microsoft Sentinel Reader' },
      { id: 'contributor', text: 'Microsoft Sentinel Contributor' },
      { id: 'responder', text: 'Microsoft Sentinel Responder' },
      { id: 'owner', text: 'Owner' }
    ],
    estimatedSeconds: 75, effort: 2, sourceRefs: [{ sourceId: 'B-QA-ROLES', locator: 'roles#built-in-azure-roles-for-microsoft-sentinel' }], provenance: 'generated_supplement',
    assessment: { method: 'objective', targets: [{ conceptId: 'sentinel-built-in-roles', dimension: 'application', weight: 1 }], correctOptionIds: ['responder'], acceptedAnswers: [], correctOrder: [], criteria: [] },
    feedback: 'Responder is the least-privilege incident-management role in this scenario. Validate workspace/resource scope separately.'
  },
  {
    id: 'check-application-leftouter', conceptIds: ['kql-leftouter-join'], architecture: 'application', format: 'scenario_choice',
    prompt: 'A hunt must retain every SigninLogs row and append endpoint context when present. Which join kind meets that requirement?',
    content: ['Interpret the output requirement before choosing query syntax.'],
    options: [
      { id: 'leftouter', text: 'leftouter' },
      { id: 'inner', text: 'inner' },
      { id: 'rightouter', text: 'rightouter' },
      { id: 'fullouter', text: 'fullouter' }
    ],
    estimatedSeconds: 75, effort: 2, sourceRefs: [{ sourceId: 'B-QA-KQL-JOIN', locator: 'join-leftouter' }], provenance: 'generated_supplement',
    assessment: { method: 'objective', targets: [{ conceptId: 'kql-leftouter-join', dimension: 'application', weight: 1 }], correctOptionIds: ['leftouter'], acceptedAnswers: [], correctOrder: [], criteria: [] },
    feedback: 'leftouter preserves left-side sign-ins and sets right-side fields to null when no endpoint match exists.'
  },
  {
    id: 'check-application-deviceprocess', conceptIds: ['xdr-deviceprocessevents-time-scope'], architecture: 'application', format: 'scenario_choice',
    prompt: 'Which query start correctly scopes Defender Advanced Hunting process events to the previous seven days?',
    content: ['Choose the table and timestamp column used by the Advanced Hunting schema.'],
    options: [
      { id: 'wrong-loganalytics', text: 'DeviceProcessEvents | where TimeGenerated > ago(7d)' },
      { id: 'wrong-table', text: 'SigninLogs | where Timestamp > ago(7d)' },
      { id: 'wrong-window', text: 'DeviceProcessEvents | where Timestamp < ago(7d)' },
      { id: 'correct', text: 'DeviceProcessEvents | where Timestamp > ago(7d)' }
    ],
    estimatedSeconds: 75, effort: 2, sourceRefs: [{ sourceId: 'B-QA-XDR-SCHEMA', locator: 'advanced-hunting-deviceprocessevents-table' }], provenance: 'generated_supplement',
    assessment: { method: 'objective', targets: [{ conceptId: 'xdr-deviceprocessevents-time-scope', dimension: 'application', weight: 1 }], correctOptionIds: ['correct'], acceptedAnswers: [], correctOrder: [], criteria: [] },
    feedback: 'Advanced Hunting tables use Timestamp. TimeGenerated is common in Log Analytics/Sentinel tables, but it is not the DeviceProcessEvents timestamp column.'
  },
  {
    id: 'check-application-connector-acceptance', conceptIds: ['sentinel-connector-acceptance'], architecture: 'application', format: 'scenario_choice',
    prompt: 'A Sentinel connector shows Connected. Which additional result is required before accepting it as usable telemetry?',
    content: ['Choose the evidence that validates collection, not merely configuration state.'],
    options: [
      { id: 'dashboard', text: 'The connector dashboard remains open without errors.' },
      { id: 'table-query', text: 'The expected table returns recent events from the intended source.' },
      { id: 'tag', text: 'The connector is tagged as production.' },
      { id: 'template', text: 'An analytics template references the source category.' }
    ], estimatedSeconds: 75, effort: 2, sourceRefs: [{ sourceId: 'B-PROC-CONNECTORS', locator: 'connect-data-sources#validate-data-collection' }], provenance: 'generated_supplement',
    assessment: { method: 'objective', targets: [{ conceptId: 'sentinel-connector-acceptance', dimension: 'application', weight: 1 }], correctOptionIds: ['table-query'], acceptedAnswers: [], correctOrder: [], criteria: [] },
    feedback: 'Connector state alone is insufficient. Validate recent, queryable source events in the expected table.'
  },
  {
    id: 'check-application-rule-window', conceptIds: ['sentinel-scheduled-rule-window'], architecture: 'application', format: 'scenario_choice',
    prompt: 'A scheduled rule runs every five minutes but produces repeated incidents from overlapping data. What should be reviewed before changing the detection threshold?',
    content: ['Choose the configuration relationship that explains duplicate evaluation.'],
    options: [
      { id: 'severity', text: 'Only the severity label.' },
      { id: 'frequency-window-grouping', text: 'Query time range, lookup period, evaluation frequency, and grouping or suppression.' },
      { id: 'workspace-region', text: 'Only the workspace region.' },
      { id: 'alert-title', text: 'Only the alert title.' }
    ], estimatedSeconds: 90, effort: 2, sourceRefs: [{ sourceId: 'B-PROC-ANALYTICS', locator: 'detect-threats-built-in#configure-scheduled-analytics-rules' }], provenance: 'generated_supplement',
    assessment: { method: 'objective', targets: [{ conceptId: 'sentinel-scheduled-rule-window', dimension: 'application', weight: 1 }], correctOptionIds: ['frequency-window-grouping'], acceptedAnswers: [], correctOrder: [], criteria: [] },
    feedback: 'Overlapping evaluation and grouping/suppression behavior should be understood before tuning a threshold.'
  },
  {
    id: 'check-application-automation-boundary', conceptIds: ['sentinel-automation-authority'], architecture: 'application', format: 'scenario_choice',
    prompt: 'A phishing incident should be tagged and assigned automatically, while account disablement requires approval. Which design preserves that boundary?',
    content: ['Separate low-risk workflow actions from disruptive containment.'],
    options: [
      { id: 'all-manual', text: 'Disable every automation rule and require manual tagging.' },
      { id: 'all-auto', text: 'Use one playbook to tag, assign, and disable any account without review.' },
      { id: 'route-gate', text: 'Use automation for tagging/assignment and an approval gate before account disablement.' },
      { id: 'close', text: 'Automatically close the incident after the tag is applied.' }
    ], estimatedSeconds: 90, effort: 2, sourceRefs: [{ sourceId: 'B-PROC-AUTOMATION', locator: 'automate-responses-with-playbooks#automation-rules-and-playbooks' }], provenance: 'generated_supplement',
    assessment: { method: 'objective', targets: [{ conceptId: 'sentinel-automation-authority', dimension: 'application', weight: 1 }], correctOptionIds: ['route-gate'], acceptedAnswers: [], correctOrder: [], criteria: [] },
    feedback: 'Routing/enrichment can be automated while an approval boundary protects disruptive response actions.'
  },
  {
    id: 'check-application-kql-order', conceptIds: ['kql-filter-project-summarize'], architecture: 'application', format: 'scenario_choice',
    prompt: 'A sign-in hunt needs one-day failed sign-ins grouped by account and country, with a count and fields for pivots. Which workflow is sound?',
    content: ['Select the operator sequence that preserves scope and investigation keys.'],
    options: [
      { id: 'project-first', text: 'Project away account/country, then summarize all rows.' },
      { id: 'filter-group-project', text: 'Filter time and failure status, summarize FailureCount=count() by AccountUpn, Country, then project the result fields.' },
      { id: 'summarize-first', text: 'Summarize the entire table, then filter individual event times.' },
      { id: 'no-time', text: 'Search all available data with no time boundary.' }
    ], estimatedSeconds: 90, effort: 2, sourceRefs: [{ sourceId: 'B-PROC-KQL', locator: 'write-queries#where-project-and-summarize' }], provenance: 'generated_supplement',
    assessment: { method: 'objective', targets: [{ conceptId: 'kql-filter-project-summarize', dimension: 'application', weight: 1 }], correctOptionIds: ['filter-group-project'], acceptedAnswers: [], correctOrder: [], criteria: [] },
    feedback: 'Constrain data first, group with investigation keys, then return the fields needed to interpret and pivot the result.'
  },
  {
    id: 'check-application-xdr-scope', conceptIds: ['xdr-incident-scope-entities'], architecture: 'application', format: 'scenario_choice',
    prompt: 'A Defender XDR incident groups an email alert and a device alert for one user at different times. What is the correct next step?',
    content: ['Treat incident grouping as a lead, not a conclusion.'],
    options: [
      { id: 'scope-first', text: 'Inspect alert evidence, affected entities, and timeline before deciding whether the signals share a causal story.' },
      { id: 'assume-chain', text: 'Assume the grouped alerts prove one attack chain and contain every related asset.' },
      { id: 'ignore-email', text: 'Ignore the email alert because the incident also contains a device alert.' },
      { id: 'close', text: 'Close the incident because the alerts occurred at different times.' }
    ], estimatedSeconds: 90, effort: 2, sourceRefs: [{ sourceId: 'B-PROC-XDR-INCIDENTS', locator: 'm365d-incidents-overview#investigate-an-incident' }], provenance: 'generated_supplement',
    assessment: { method: 'objective', targets: [{ conceptId: 'xdr-incident-scope-entities', dimension: 'application', weight: 1 }], correctOptionIds: ['scope-first'], acceptedAnswers: [], correctOrder: [], criteria: [] },
    feedback: 'Grouping accelerates investigation; entity and timeline evidence determine whether alerts belong to one confirmed story.'
  }
];

const mobileCourse = {
  schemaVersion: '1.0',
  packageId: 'sc200-2027-mobile-course',
  revision: '0.10.0',
  title: 'SC-200 Security Operations Analyst — Mobile Course',
  description: 'Original, source-grounded mobile course covering the current SC-200 objectives through five independent learning routes. Optional external practice is not required for in-app curriculum completion.',
  syntheticDemo: false,
  sources: uniqueById(batches.flatMap((item) => item.sources || [])),
  topics: uniqueById(batches.flatMap((item) => item.topics || [])),
  concepts,
  relationships: uniqueRelationships(batches.flatMap((item) => item.relationships || [])),
  // Keep deliberately authored micro-facts from the procedure-depth batches.
  // Older broad batch acquisition cards are replaced by the canonical Glance
  // corpus above, but authored procedure cards carry details that an automatic
  // statement splitter cannot safely reconstruct.
  activities: uniqueById([...baseActivities.filter((activity) => activity.architecture !== 'acquisition' || activity.id.startsWith('procedure-acquisition-') || activity.id.startsWith('ops-auto-')), ...microGlances, ...shortVariants, ...specialChecks]),
  coverage
};

const priorIntegrity = fs.existsSync(integrityPath) ? JSON.parse(fs.readFileSync(integrityPath, 'utf8')) : null;
const digest = contentDigest(mobileCourse);
assertRevisionIntegrity(priorIntegrity, mobileCourse.revision, digest);
fs.writeFileSync(packagePath, `${JSON.stringify(mobileCourse, null, 2)}\n`);
fs.writeFileSync(integrityPath, `${JSON.stringify({ packageId: mobileCourse.packageId, revision: mobileCourse.revision, contentDigest: digest, generatedAt: '2026-12-22', releaseCommitted: false, purpose: 'Reject learner-visible or scoring-relevant content changes released under an unchanged curriculum revision.' }, null, 2)}\n`);
console.log(`Wrote mobile course: ${mobileCourse.concepts.length} concepts, ${mobileCourse.activities.length} activities, ${coverage.length} objectives.`);
