/* Consolidates original, source-grounded SC-200 learning batches into one
 * mobile course package. It intentionally separates in-app curriculum
 * completion from optional external lab verification. */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const batchesDir = path.join(root, 'curriculum', 'batches');
const packagePath = path.join(root, 'curriculum', 'packages', 'sc200-2027-mobile-course.v0.1.0.json');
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
const microGlances = concepts.flatMap(glanceUnitsFor);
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
  }
];

const mobileCourse = {
  schemaVersion: '1.0',
  packageId: 'sc200-2027-mobile-course',
  revision: '0.5.0',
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
  activities: uniqueById([...baseActivities.filter((activity) => activity.architecture !== 'acquisition' || activity.id.startsWith('procedure-acquisition-')), ...microGlances, ...shortVariants, ...specialChecks]),
  coverage
};

fs.writeFileSync(packagePath, `${JSON.stringify(mobileCourse, null, 2)}\n`);
console.log(`Wrote mobile course: ${mobileCourse.concepts.length} concepts, ${mobileCourse.activities.length} activities, ${coverage.length} objectives.`);
