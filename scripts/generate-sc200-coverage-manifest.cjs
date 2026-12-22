const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const objectives = require(path.join(root, 'curriculum/sc200-2027-objectives.json'));
const batchesDirectory = path.join(root, 'curriculum/batches');

// This is deliberately a coverage *ledger*, not generated learning content.
// It guarantees every published objective has a separate, auditable slot in
// every learning architecture before source-grounded concepts/activities are
// allowed to claim completion.
const architectures = [
  'acquisition',
  'comprehension',
  'consolidation',
  'application',
  'creation',
];

const rows = objectives.domains.flatMap((domain) => domain.groups.flatMap((group) =>
  group.objectives.map(([objectiveId, objective]) => ({
    objectiveId,
    objective,
    domainId: domain.id,
    groupId: group.id,
    requiredRoutes: architectures.map((architecture) => ({
      architecture,
      state: 'pending_source_grounded_decomposition',
      conceptIds: [],
      activityIds: [],
      assessmentTargetIds: [],
      sourceRefs: [{ sourceId: 'A01', locator: objectiveId }],
      gap: 'No route can be marked covered until it has independently source-grounded concepts and activity-specific evidence.',
    })),
  }))
));

// A partial route is evidence that a source-grounded batch addresses part of
// an objective. It is deliberately never a completion claim: all five routes
// retain the source gap from the batch and summary coverage remains zero.
const batchFiles = fs.readdirSync(batchesDirectory).filter((file) => file.endsWith('.json'));
const partialByObjective = new Map();
for (const file of batchFiles) {
  const batch = JSON.parse(fs.readFileSync(path.join(batchesDirectory, file), 'utf8'));
  for (const item of batch.coverage || []) {
    if (item.status !== 'partial') continue;
    const record = partialByObjective.get(item.id) || { conceptIds: new Set(), activitiesByMode: new Map(), assessmentIdsByMode: new Map(), sourceRefs: [], gaps: [] };
    item.conceptIds.forEach((id) => record.conceptIds.add(id));
    for (const activity of batch.activities.filter((candidate) => item.conceptIds.some((id) => candidate.conceptIds.includes(id)))) {
      const activityIds = record.activitiesByMode.get(activity.architecture) || new Set();
      activityIds.add(activity.id); record.activitiesByMode.set(activity.architecture, activityIds);
      if (activity.assessment) {
        const assessmentIds = record.assessmentIdsByMode.get(activity.architecture) || new Set();
        assessmentIds.add(activity.id); record.assessmentIdsByMode.set(activity.architecture, assessmentIds);
      }
      for (const sourceRef of activity.sourceRefs) if (!record.sourceRefs.some((ref) => ref.sourceId === sourceRef.sourceId && ref.locator === sourceRef.locator)) record.sourceRefs.push(sourceRef);
    }
    record.gaps.push(item.notes);
    partialByObjective.set(item.id, record);
  }
}

for (const row of rows) {
  const partial = partialByObjective.get(row.objectiveId);
  if (!partial) continue;
  for (const route of row.requiredRoutes) {
    route.state = 'partial_source_grounded_decomposition';
    route.conceptIds = [...partial.conceptIds];
    route.activityIds = [...(partial.activitiesByMode.get(route.architecture) || [])];
    route.assessmentTargetIds = [...(partial.assessmentIdsByMode.get(route.architecture) || [])];
    route.sourceRefs = [{ sourceId: 'A01', locator: row.objectiveId }, ...partial.sourceRefs];
    route.gap = `Partial only: ${partial.gaps.join(' ')}`;
  }
}

const partialRouteMappings = rows.reduce((count, row) => count + row.requiredRoutes.filter((route) => route.state === 'partial_source_grounded_decomposition').length, 0);

const manifest = {
  manifestVersion: '1.0',
  curriculumRevision: objectives.curriculumRevision,
  generatedAt: '2026-12-22',
  purpose: 'Semantic coverage ledger for SC-200 curriculum generation; it is not a completion claim.',
  architectureIds: architectures,
  objectives: rows,
  summary: {
    objectiveCount: rows.length,
    requiredRouteMappings: rows.length * architectures.length,
    coveredRouteMappings: 0,
    partialRouteMappings,
    pendingRouteMappings: rows.length * architectures.length - partialRouteMappings,
  },
  completionRule: objectives.completionRule,
};

fs.writeFileSync(
  path.join(root, 'curriculum/sc200-2027-coverage-manifest.json'),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(`Wrote ${manifest.summary.objectiveCount} objectives and ${manifest.summary.requiredRouteMappings} required route mappings.`);
