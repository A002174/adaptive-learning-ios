import { Activity, Architecture, DIMENSION_FOR_ARCHITECTURE, LearningEvent, LearnerState, LearningPackage } from './types';

export const freshState = (): LearnerState => ({ events: [], declarations: {}, recentActivityIds: [], settings: { seconds: 30, effort: 1, architecture: 'acquisition', validation: 'adaptive' } });

const current = (event: LearningEvent) => event.validForCurrentRevision !== false;
const learningEvent = (event: LearningEvent) => current(event) && (event.type === 'exposure' || event.type === 'declared' || event.type === 'demonstrated' || event.type === 'retained');
const activityEncountered = (state: LearnerState, activityId: string) => state.events.some((event) => event.activityId === activityId && learningEvent(event));
const hasConceptExposure = (state: LearnerState, conceptId: string) => state.events.some((event) => event.conceptIds.includes(conceptId) && learningEvent(event));
const lastLearningEvent = (state: LearnerState) => [...state.events].reverse().find(learningEvent);

/** Stable identity for grading evidence.  A changed prompt/key/criteria retires
 * old verified evidence while preserving its event in the learner ledger. */
export function activityFingerprint(activity: Activity): string {
  const assessment = activity.assessment;
  return JSON.stringify({
    id: activity.id, format: activity.format, prompt: activity.prompt,
    content: activity.content, options: activity.options,
    assessment: assessment && { method: assessment.method, correctOptionIds: assessment.correctOptionIds, acceptedAnswers: assessment.acceptedAnswers, correctOrder: assessment.correctOrder, criteria: assessment.criteria },
  });
}

/** Upgrade an existing local history without erasing it.  Only scored evidence
 * tied to retired/materially changed activities stops contributing to the new
 * revision's mastery metrics. */
export function upgradeLearnerHistory(previous: LearningPackage, next: LearningPackage, state: LearnerState): LearnerState {
  if (previous.revision === next.revision) return state;
  const nextById = new Map(next.activities.map((activity) => [activity.id, activity]));
  return {
    ...state,
    currentActivityId: undefined,
    events: state.events.map((event) => {
      if (event.type !== 'demonstrated' && event.type !== 'retained') return event;
      const replacement = nextById.get(event.activityId);
      // Older app versions did not save a grading fingerprint. Treat their
      // verified evidence conservatively on a revision change: retain it as
      // historical evidence, but require a fresh check before it counts.
      const wasChanged = !replacement || !event.activityFingerprint || event.activityFingerprint !== activityFingerprint(replacement);
      return wasChanged ? { ...event, validForCurrentRevision: false } : event;
    }),
  };
}

const reviewIntervalMs = (successfulAttempts: number) => {
  if (successfulAttempts <= 1) return 24 * 60 * 60 * 1000;
  if (successfulAttempts === 2) return 3 * 24 * 60 * 60 * 1000;
  return 7 * 24 * 60 * 60 * 1000;
};

export function dueReviewActivityIds(pkg: LearningPackage, state: LearnerState, now = new Date()): Set<string> {
  const due = new Set<string>();
  for (const activity of pkg.activities) {
    if (activity.assessment?.method !== 'objective') continue;
    const successes = state.events.filter((event) => current(event) && event.activityId === activity.id && event.credit === 1 && (event.type === 'demonstrated' || event.type === 'retained'));
    const latest = successes.at(-1);
    if (latest && now.getTime() - new Date(latest.timestamp).getTime() >= reviewIntervalMs(successes.length)) due.add(activity.id);
  }
  return due;
}

/**
 * Select a route unit, not merely an unexposed concept. A prior route can
 * establish context, but it never satisfies another architecture's unit
 * coverage. Time and effort are preferences: they rank a candidate and never
 * silently change a learner's settings or remove required route scope.
 */
export function chooseNext(pkg: LearningPackage, state: LearnerState): { activityId?: string; reason: string } {
  const { architecture, seconds, effort, validation } = state.settings;
  const route = pkg.activities.filter((activity) => activity.architecture === architecture);
  if (!route.length) return { reason: 'This package has no items for the selected architecture.', activityId: undefined };

  const selfDirected = validation === 'self_directed'
    ? route.filter((activity) => activity.assessment?.method !== 'objective')
    : route;
  const eligible = selfDirected.length ? selfDirected : route;
  const unseen = eligible.filter((activity) => !activityEncountered(state, activity.id));
  const fitsPreference = (activity: typeof eligible[number]) => activity.estimatedSeconds <= seconds && activity.effort <= effort;
  // Time and effort are hard preferences while a compatible unit exists. A
  // longer unit is only surfaced when no remaining route unit fits, and the
  // learner keeps control of whether to proceed, skip, or change a setting.
  const unseenCompatible = unseen.filter(fitsPreference);
  const due = validation === 'self_directed' ? new Set<string>() : dueReviewActivityIds(pkg, state);
  const dueCompatible = eligible.filter((activity) => due.has(activity.id) && fitsPreference(activity));
  const verificationCandidates = unseenCompatible.filter((activity) => activity.assessment?.method === 'objective');
  const candidates = dueCompatible.length ? dueCompatible : validation === 'verified' && verificationCandidates.length
    ? verificationCandidates
    : unseenCompatible.length
      ? unseenCompatible
      : (unseen.length ? unseen : eligible.filter(fitsPreference).length ? eligible.filter(fitsPreference) : eligible);
  const priorConcept = lastLearningEvent(state)?.conceptIds[0];
  const incomingPrerequisites = new Map<string, string[]>();
  pkg.relationships.filter((edge) => edge.kind === 'prerequisite').forEach((edge) => {
    incomingPrerequisites.set(edge.to, [...(incomingPrerequisites.get(edge.to) || []), edge.from]);
  });
  const relatedToPrior = (activity: typeof eligible[number]) => priorConcept
    ? pkg.relationships.some((edge) => edge.from === priorConcept && activity.conceptIds.includes(edge.to))
    : false;
  const score = (activity: typeof eligible[number], index: number) => {
    const prerequisiteCount = activity.conceptIds.flatMap((id) => incomingPrerequisites.get(id) || []).filter((id) => !hasConceptExposure(state, id)).length;
    const lowDeclaration = activity.conceptIds.filter((id) => (state.declarations[id] || 0) < 3).length;
    const fits = fitsPreference(activity);
    const recentPenalty = state.recentActivityIds.includes(activity.id) ? -50 : 0;
    return (fits ? 30 : 0) + (relatedToPrior(activity) ? 40 : 0) + (lowDeclaration * 5) - (prerequisiteCount * 12) + recentPenalty - (index / 10000);
  };
  const ranked = candidates
    .map((activity, index) => ({ activity, index, score: score(activity, index) }))
    .sort((left, right) => right.score - left.score || left.index - right.index);
  const candidate = ranked[0]?.activity;
  if (!candidate) return { reason: 'This route is exhausted. Review, change route, or import another package.', activityId: undefined };

  const fit = fitsPreference(candidate);
  const reason = due.has(candidate.id)
    ? 'A retention review is due for this previously verified item.'
    : !fit
    ? `Next required ${architecture} unit is about ${candidate.estimatedSeconds}s / effort ${candidate.effort}; your controls stay unchanged.`
    : relatedToPrior(candidate)
      ? 'Builds on the concept you just encountered through the knowledge graph.'
      : unseen.length
        ? 'Covers an unencountered unit in your selected architecture.'
        : 'All route units were encountered; this is a deliberate review item.';
  return { activityId: candidate.id, reason };
}

export function recordEvent(state: LearnerState, event: LearningEvent): LearnerState {
  if (state.events.some((item) => item.id === event.id)) return state;
  const next = { ...state, events: [...state.events, event], recentActivityIds: [...state.recentActivityIds, event.activityId].slice(-8) };
  if (event.type === 'declared' && event.declaredLevel) event.conceptIds.forEach((id) => { next.declarations[id] = event.declaredLevel!; });
  return next;
}

/** A correct objective response becomes retained evidence only after a day. */
export function isRetainedAttempt(state: LearnerState, activityId: string, now = new Date()): boolean {
  const prior = [...state.events].reverse().find((event) => current(event) && event.activityId === activityId && (event.type === 'demonstrated' || event.type === 'retained') && event.credit === 1);
  return Boolean(prior && now.getTime() - new Date(prior.timestamp).getTime() >= 24 * 60 * 60 * 1000);
}

export function radar(pkg: LearningPackage, state: LearnerState) {
  return (Object.entries(DIMENSION_FOR_ARCHITECTURE) as [Architecture, string][]).map(([architecture, dimension]) => {
    const applicable = pkg.concepts.filter((concept) => concept.applicableModes.includes(architecture));
    const scoredFor = (conceptId: string) => [...state.events].reverse().find((event) => current(event) && (event.type === 'demonstrated' || event.type === 'retained') && event.dimension === dimension && event.conceptIds.includes(conceptId));
    const assessed = applicable.filter((concept) => Boolean(scoredFor(concept.id)));
    const weightedCredit = applicable.reduce((sum, concept) => sum + concept.weight * (scoredFor(concept.id)?.credit || 0), 0);
    const total = applicable.reduce((sum, concept) => sum + concept.weight, 0);
    return { architecture, dimension, verifiedCoverage: total ? Math.round(100 * weightedCredit / total) : null, assessedCoverage: total ? Math.round(100 * assessed.reduce((sum, concept) => sum + concept.weight, 0) / total) : null, assessedCount: assessed.length, totalCount: applicable.length };
  });
}

export function personalRouteProgress(pkg: LearningPackage, state: LearnerState) {
  return (Object.keys(DIMENSION_FOR_ARCHITECTURE) as Architecture[]).map((architecture) => {
    const required = pkg.concepts.filter((concept) => concept.applicableModes.includes(architecture));
    const conceptEvents = (conceptId: string, predicate: (event: LearningEvent) => boolean) => state.events.some((event) => current(event) && event.architecture === architecture && event.conceptIds.includes(conceptId) && predicate(event));
    const pct = (predicate: (event: LearningEvent) => boolean) => required.length ? Math.round(required.filter((concept) => conceptEvents(concept.id, predicate)).length * 100 / required.length) : 0;
    return { architecture, total: required.length,
      exposure: pct((event) => event.type === 'exposure' || event.type === 'declared' || event.type === 'demonstrated' || event.type === 'retained'),
      confidence: pct((event) => event.type === 'declared' && (event.declaredLevel || 0) >= 3),
      verified: pct((event) => (event.type === 'demonstrated' || event.type === 'retained') && event.credit === 1),
      retained: pct((event) => event.type === 'retained' && event.credit === 1),
    };
  });
}

export function coverageMatrix(pkg: LearningPackage) {
  return (Object.keys(DIMENSION_FOR_ARCHITECTURE) as Architecture[]).map((architecture) => {
    const required = pkg.concepts.filter((concept) => concept.applicableModes.includes(architecture)).map((concept) => concept.id);
    const delivered = new Set(pkg.activities.filter((activity) => activity.architecture === architecture).flatMap((activity) => activity.conceptIds));
    return { architecture, covered: required.filter((id) => delivered.has(id)), missing: required.filter((id) => !delivered.has(id)), total: required.length };
  });
}
