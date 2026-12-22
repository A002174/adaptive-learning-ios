import { ARCHITECTURES, LearningPackage } from './types';

export type ValidationReport = { valid: boolean; errors: string[]; warnings: string[] };
const ids = (items: { id: string }[], label: string, errors: string[]) => {
  const seen = new Set<string>();
  items.forEach((item) => { if (!item?.id || seen.has(item.id)) errors.push(`${label} IDs must be unique and non-empty.`); seen.add(item?.id); });
  return seen;
};
export function validatePackage(value: unknown): ValidationReport {
  const errors: string[] = []; const warnings: string[] = [];
  const p = value as LearningPackage;
  if (!p || typeof p !== 'object' || p.schemaVersion !== '1.0') errors.push('Only learning package schema version 1.0 is supported.');
  if (!p?.packageId || !p?.revision || !p?.title) errors.push('Package ID, revision, and title are required.');
  if (!Array.isArray(p?.topics) || !Array.isArray(p?.concepts) || !Array.isArray(p?.activities) || !Array.isArray(p?.coverage)) errors.push('Package is missing required collections.');
  if (errors.length) return { valid: false, errors, warnings };
  const topicIds = ids(p.topics, 'Topic', errors); const conceptIds = ids(p.concepts, 'Concept', errors); const activityIds = ids(p.activities, 'Activity', errors);
  const sourceIds = ids((p.sources || []) as { id: string }[], 'Source', errors);
  p.concepts.forEach((c) => { if (!c.statement || !c.topicIds.every((id) => topicIds.has(id))) errors.push(`Concept ${c.id} references an unknown topic.`); if (!c.sourceRefs?.every((ref) => sourceIds.has(ref.sourceId) && ref.locator)) errors.push(`Concept ${c.id} has an invalid source reference.`); });
  p.relationships.forEach((r) => { if (!conceptIds.has(r.from) || !conceptIds.has(r.to)) errors.push('Relationship references an unknown concept.'); });
  p.activities.forEach((a) => { if (!a.conceptIds.every((id) => conceptIds.has(id))) errors.push(`Activity ${a.id} references an unknown concept.`); if (!a.sourceRefs?.every((ref) => sourceIds.has(ref.sourceId) && ref.locator)) errors.push(`Activity ${a.id} has an invalid source reference.`); if (!ARCHITECTURES.includes(a.architecture) || !a.prompt || a.estimatedSeconds < 1 || a.effort < 1 || a.effort > 5) errors.push(`Activity ${a.id} has invalid format metadata.`); if (a.assessment?.correctOptionIds.some((id) => !a.options.some((option) => option.id === id))) errors.push(`Activity ${a.id} has an invalid answer key.`); });
  p.coverage.forEach((item) => { if (!item.conceptIds.every((id) => conceptIds.has(id))) errors.push(`Coverage item ${item.id} references an unknown concept.`); if (item.status !== 'mapped') warnings.push(`Coverage gap: ${item.objective}`); });
  ARCHITECTURES.forEach((architecture) => {
    const required = p.concepts.filter((concept) => concept.applicableModes.includes(architecture)).map((concept) => concept.id);
    const delivered = new Set(p.activities.filter((activity) => activity.architecture === architecture).flatMap((activity) => activity.conceptIds));
    const missing = required.filter((id) => !delivered.has(id));
    if (missing.length) warnings.push(`${architecture} does not yet cover: ${missing.join(', ')}.`);
  });
  const graph = new Map<string, string[]>(); p.relationships.filter((r) => r.kind === 'prerequisite').forEach((r) => graph.set(r.from, [...(graph.get(r.from) || []), r.to]));
  const visiting = new Set<string>(); const visited = new Set<string>();
  const visit = (id: string): boolean => { if (visiting.has(id)) return true; if (visited.has(id)) return false; visiting.add(id); const found = (graph.get(id) || []).some(visit); visiting.delete(id); visited.add(id); return found; };
  if ([...conceptIds].some(visit)) errors.push('Prerequisite relationships contain a cycle.');
  return { valid: errors.length === 0, errors, warnings };
}
