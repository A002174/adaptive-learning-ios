export type Architecture = 'acquisition' | 'comprehension' | 'consolidation' | 'application' | 'creation';
export type Dimension = 'recognition' | 'comprehension' | 'recall' | 'application' | 'synthesis';
export type LearningEventType = 'exposure' | 'declared' | 'demonstrated' | 'retained' | 'skipped';

export interface SourceRef { sourceId: string; locator: string }
export interface Topic { id: string; title: string; parentId: string | null; weight: number }
export interface Concept { id: string; revision: string; statement: string; type: string; topicIds: string[]; weight: number; applicableModes: Architecture[]; sourceRefs: SourceRef[]; provenance: string; aliases: string[] }
export interface Relationship { from: string; to: string; kind: string; strength: number; explanation: string }
export interface AssessmentTarget { conceptId: string; dimension: Dimension; weight: number }
export interface Assessment { method: string; targets: AssessmentTarget[]; correctOptionIds: string[]; acceptedAnswers: string[]; correctOrder: string[]; criteria: unknown[] }
export type ActivityFormat = 'glance' | 'explanation' | 'multiple_choice' | 'fill_blank' | 'ordering' | 'scenario_choice' | 'open_response' | 'design_challenge';
export interface Activity { id: string; conceptIds: string[]; architecture: Architecture; format: ActivityFormat; prompt: string; content: string[]; options: { id: string; text: string }[]; estimatedSeconds: number; effort: number; sourceRefs: SourceRef[]; provenance: string; assessment: Assessment | null; feedback: string }
export interface CoverageItem { id: string; objective: string; status: 'mapped' | 'partial' | 'gap'; conceptIds: string[]; sourceRef: SourceRef; notes: string }
export interface LearningPackage { schemaVersion: '1.0'; packageId: string; revision: string; title: string; description: string; syntheticDemo: boolean; sources: unknown[]; topics: Topic[]; concepts: Concept[]; relationships: Relationship[]; activities: Activity[]; coverage: CoverageItem[] }
/** Evidence is append-only.  An upgrade may retire its scoring value, but never
 * deletes the historical attempt that produced it. */
export interface LearningEvent { id: string; activityId: string; conceptIds: string[]; type: LearningEventType; timestamp: string; architecture?: Architecture; credit?: number; dimension?: Dimension; declaredLevel?: number; answer?: string; activityFingerprint?: string; validForCurrentRevision?: boolean }
export interface LearnerState { events: LearningEvent[]; declarations: Record<string, number>; recentActivityIds: string[]; settings: { seconds: number; effort: number; architecture: Architecture; validation: 'self_directed' | 'adaptive' | 'verified' }; currentActivityId?: string }
export const ARCHITECTURES: Architecture[] = ['acquisition', 'comprehension', 'consolidation', 'application', 'creation'];
export const DIMENSION_FOR_ARCHITECTURE: Record<Architecture, Dimension> = { acquisition: 'recognition', comprehension: 'comprehension', consolidation: 'recall', application: 'application', creation: 'synthesis' };
