import Ajv2020 from 'ajv/dist/2020';
import schema from '../../docs/learning-package.schema.json';
import { ARCHITECTURES, LearningPackage } from './types';

export type ValidationReport = { valid: boolean; errors: string[]; warnings: string[] };

// Structural validation is deliberately separate from semantic/source review.
// A package cannot reach semantic checks until it satisfies the portable v1
// contract without renderer aliases or undocumented properties.
const ajv = new Ajv2020({ allErrors: true, strict: true });
const validateSchema = ajv.compile(schema);

const ids = (items: { id: string }[], label: string, errors: string[]) => {
  const seen = new Set<string>();
  items.forEach((item) => {
    if (!item?.id || seen.has(item.id)) errors.push(`${label} IDs must be unique and non-empty.`);
    seen.add(item?.id);
  });
  return seen;
};

export function validatePackage(value: unknown): ValidationReport {
  const warnings: string[] = [];
  if (!validateSchema(value)) {
    return {
      valid: false,
      errors: (validateSchema.errors || []).map((error) => `${error.instancePath || '/'} ${error.message || 'does not satisfy the portable package schema.'}`),
      warnings,
    };
  }

  const errors: string[] = [];
  const p = value as unknown as LearningPackage;
  const topicIds = ids(p.topics, 'Topic', errors);
  const conceptIds = ids(p.concepts, 'Concept', errors);
  const activityIds = ids(p.activities, 'Activity', errors);
  const sourceIds = ids(p.sources as { id: string }[], 'Source', errors);

  p.concepts.forEach((concept) => {
    if (!concept.topicIds.every((id) => topicIds.has(id))) errors.push(`Concept ${concept.id} references an unknown topic.`);
    if (!concept.sourceRefs.every((ref) => sourceIds.has(ref.sourceId) && Boolean(ref.locator))) errors.push(`Concept ${concept.id} has an invalid source reference.`);
  });
  p.relationships.forEach((relationship) => {
    if (!conceptIds.has(relationship.from) || !conceptIds.has(relationship.to)) errors.push('Relationship references an unknown concept.');
  });
  p.activities.forEach((activity) => {
    if (!activity.conceptIds.every((id) => conceptIds.has(id))) errors.push(`Activity ${activity.id} references an unknown concept.`);
    if (!activity.sourceRefs.every((ref) => sourceIds.has(ref.sourceId) && Boolean(ref.locator))) errors.push(`Activity ${activity.id} has an invalid source reference.`);
    if (!activityIds.has(activity.id) || !ARCHITECTURES.includes(activity.architecture)) errors.push(`Activity ${activity.id} has invalid route metadata.`);
    const assessment = activity.assessment;
    if (!assessment) return;
    if (!assessment.targets.every((target) => conceptIds.has(target.conceptId) && activity.conceptIds.includes(target.conceptId))) errors.push(`Activity ${activity.id} has an assessment target outside its concepts.`);
    if (!assessment.correctOptionIds.every((id) => activity.options.some((option) => option.id === id))) errors.push(`Activity ${activity.id} has an invalid answer key.`);
    if (assessment.method === 'objective' && !assessment.correctOptionIds.length && !assessment.acceptedAnswers.length && !assessment.correctOrder.length) errors.push(`Objective activity ${activity.id} needs a deterministic answer key.`);
    if (assessment.method !== 'objective' && !assessment.criteria.length) errors.push(`Self/external review activity ${activity.id} needs visible criteria.`);
  });
  p.coverage.forEach((item) => {
    if (!item.conceptIds.every((id) => conceptIds.has(id))) errors.push(`Coverage item ${item.id} references an unknown concept.`);
    if (!sourceIds.has(item.sourceRef.sourceId) || !item.sourceRef.locator) errors.push(`Coverage item ${item.id} has an invalid source reference.`);
    if (item.status !== 'mapped') warnings.push(`Source-semantic coverage remains ${item.status}: ${item.objective}`);
  });
  ARCHITECTURES.forEach((architecture) => {
    const required = p.concepts.filter((concept) => concept.applicableModes.includes(architecture)).map((concept) => concept.id);
    const delivered = new Set(p.activities.filter((activity) => activity.architecture === architecture).flatMap((activity) => activity.conceptIds));
    const missing = required.filter((id) => !delivered.has(id));
    if (missing.length) warnings.push(`${architecture} does not yet cover: ${missing.join(', ')}.`);
  });
  const graph = new Map<string, string[]>();
  p.relationships.filter((relationship) => relationship.kind === 'prerequisite').forEach((relationship) => graph.set(relationship.from, [...(graph.get(relationship.from) || []), relationship.to]));
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    const found = (graph.get(id) || []).some(visit);
    visiting.delete(id);
    visited.add(id);
    return found;
  };
  if ([...conceptIds].some(visit)) errors.push('Prerequisite relationships contain a cycle.');
  return { valid: errors.length === 0, errors, warnings };
}
