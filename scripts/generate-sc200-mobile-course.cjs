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

const dimensions = {
  acquisition: 'recognition',
  comprehension: 'comprehension',
  consolidation: 'recall',
  application: 'application',
  creation: 'synthesis',
};
const baseActivities = uniqueById(batches.flatMap((item) => item.activities || []));
const concepts = uniqueById(batches.flatMap((item) => item.concepts || []));
// A Glance route is not a duplicate paragraph route. Source-grounded concept
// statements are split into short, ordered reading units. The source-linked
// statement remains intact across the sequence; no clause is discarded merely
// to fit an arbitrary card count.
const glanceUnitsFor = (concept) => {
  const clauses = concept.statement
    .replace(/;\s*/g, '. ')
    .replace(/\s+(but|rather than|before|after|while)\s+/gi, '. $1 ')
    .split(/(?<=[.!?])\s+/)
    .flatMap((sentence) => {
      const words = sentence.trim().split(/\s+/).filter(Boolean);
      const chunks = [];
      while (words.length) chunks.push(words.splice(0, 10).join(' '));
      return chunks;
    })
    .filter(Boolean);
  return clauses.map((content, index) => ({
    id: `glance-${concept.id}-${index + 1}`,
    conceptIds: [concept.id],
    architecture: 'acquisition',
    format: 'glance',
    prompt: `${concept.id.replace(/[-_]/g, ' ')} · ${index + 1}/${clauses.length}`,
    content: [content],
    options: [],
    estimatedSeconds: 2,
    effort: 1,
    sourceRefs: concept.sourceRefs,
    provenance: 'source_grounded',
    assessment: null,
    feedback: ''
  }));
};
const microGlances = concepts.flatMap(glanceUnitsFor);
// Objective checks are optional evidence opportunities. They never replace
// exposure, self-report, or the longer route-specific instructional work.
const checks = concepts.flatMap((concept, conceptIndex) => Object.keys(dimensions).map((architecture) => {
  const distractors = concepts
    .filter((candidate) => candidate.id !== concept.id)
    .slice(conceptIndex % Math.max(1, concepts.length - 1), (conceptIndex % Math.max(1, concepts.length - 1)) + 3)
    .map((candidate, index) => ({ id: `d${index + 1}`, text: candidate.statement }));
  const options = [{ id: 'correct', text: concept.statement }, ...distractors];
  return {
    id: `check-${architecture}-${concept.id}`,
    conceptIds: [concept.id],
    architecture,
    format: 'multiple_choice',
    prompt: `Which statement best matches this SC-200 concept?`,
    content: ['Use this optional check to verify recognition of the source-grounded concept after studying the route item.'],
    options,
    estimatedSeconds: architecture === 'acquisition' ? 8 : 45,
    effort: architecture === 'acquisition' ? 1 : 2,
    sourceRefs: concept.sourceRefs,
    provenance: 'generated_supplement',
    assessment: {
      method: 'objective',
      targets: [{ conceptId: concept.id, dimension: dimensions[architecture], weight: 1 }],
      correctOptionIds: ['correct'],
      acceptedAnswers: [],
      correctOrder: [],
      criteria: []
    },
    feedback: 'This check verifies only this concept statement. It does not prove hands-on operational skill or retention over time.'
  };
}));

const mobileCourse = {
  schemaVersion: '1.0',
  packageId: 'sc200-2027-mobile-course',
  revision: '0.2.0',
  title: 'SC-200 Security Operations Analyst — Mobile Course',
  description: 'Original, source-grounded mobile course covering the current SC-200 objectives through five independent learning routes. Optional external practice is not required for in-app curriculum completion.',
  syntheticDemo: false,
  sources: uniqueById(batches.flatMap((item) => item.sources || [])),
  topics: uniqueById(batches.flatMap((item) => item.topics || [])),
  concepts,
  relationships: uniqueRelationships(batches.flatMap((item) => item.relationships || [])),
  activities: uniqueById([...baseActivities.filter((activity) => activity.architecture !== 'acquisition'), ...microGlances, ...checks]),
  coverage
};

fs.writeFileSync(packagePath, `${JSON.stringify(mobileCourse, null, 2)}\n`);
console.log(`Wrote mobile course: ${mobileCourse.concepts.length} concepts, ${mobileCourse.activities.length} activities, ${coverage.length} objectives.`);
