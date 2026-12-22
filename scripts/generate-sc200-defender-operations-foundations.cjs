/* Generates a deliberately partial, source-grounded Defender XDR/Endpoint operations batch.
 * It records only foundation coverage; it does not claim complete product or lab mastery.
 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const modes = ['acquisition', 'comprehension', 'consolidation', 'application', 'creation'];
const ref = (sourceId, locator) => ({ sourceId, locator });
const sources = [
  { id: 'A01', title: 'SC-200 study guide', reference: 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/sc-200', origin: 'public', revision: 'Skills measured as of January 19, 2027', rightsNote: 'Objective locator only; package uses original paraphrases.' },
  { id: 'B02-NOTIFY', title: 'Configure email alert notifications in Microsoft Defender XDR', reference: 'https://learn.microsoft.com/en-us/defender-xdr/configure-email-notifications', origin: 'public', revision: 'retrieved 2026-12-22', rightsNote: 'Original paraphrases with official locators; no source-text mirror.' },
  { id: 'B02-ALERTS', title: 'Investigate alerts in Microsoft Defender XDR', reference: 'https://learn.microsoft.com/en-us/defender-xdr/investigate-alerts', origin: 'public', revision: 'retrieved 2026-12-22', rightsNote: 'Original paraphrases with official locators; no source-text mirror.' },
  { id: 'B03-ADVANCED', title: 'Configure advanced features in Defender for Endpoint', reference: 'https://learn.microsoft.com/en-us/defender-endpoint/advanced-features', origin: 'public', revision: 'retrieved 2026-12-22', rightsNote: 'Original paraphrases with official locators; no source-text mirror.' },
  { id: 'B03-ASR', title: 'Configure attack surface reduction rules and exclusions', reference: 'https://learn.microsoft.com/en-us/defender-endpoint/attack-surface-reduction-rules-configure', origin: 'public', revision: 'retrieved 2026-12-22', rightsNote: 'Original paraphrases with official locators; no source-text mirror.' },
  { id: 'B03-AIR', title: 'Configure automated investigations and remediation', reference: 'https://learn.microsoft.com/en-us/defender-endpoint/configure-automated-investigations-remediation', origin: 'public', revision: 'retrieved 2026-12-22', rightsNote: 'Original paraphrases with official locators; no source-text mirror.' },
  { id: 'B02-AAD', title: 'Configure automatic attack disruption', reference: 'https://learn.microsoft.com/en-us/defender-xdr/configure-attack-disruption', origin: 'public', revision: 'retrieved 2026-12-22', rightsNote: 'Original paraphrases with official locators; no source-text mirror.' },
  { id: 'B03-GROUPS', title: 'Create and manage device groups in Defender for Endpoint', reference: 'https://learn.microsoft.com/en-us/defender-endpoint/machine-groups', origin: 'public', revision: 'retrieved 2026-12-22', rightsNote: 'Original paraphrases with official locators; no source-text mirror.' }
];
const rows = [
  ['defender-notification-scope', 'Defender XDR notification design must define recipients, event categories, and device-group scope so that a useful operational signal reaches an accountable audience without creating uncontrolled alert noise.', 'OPS-AUTO-01', 'B02-NOTIFY', 'configure-email-notifications'],
  ['defender-alert-tuning-boundary', 'Alert tuning and suppression require a documented benign condition, a narrow scope, an owner, and a review point; hiding or suppressing an alert does not make the underlying behavior benign.', 'OPS-AUTO-02', 'B02-ALERTS', 'investigate-alerts#tune-alerts'],
  ['mde-advanced-feature-boundary', 'Defender for Endpoint advanced features alter available telemetry or workflow behavior, so enablement should be selected for a stated operational use case and validated against role, privacy, and data-volume constraints.', 'OPS-AUTO-03', 'B03-ADVANCED', 'advanced-features'],
  ['mde-rule-deployment-boundary', 'Endpoint rule configuration should begin with the intended protection outcome, supported platforms, deployment scope, exclusions, and a validation plan rather than enabling controls broadly without impact review.', 'OPS-AUTO-04', 'B03-ASR', 'attack-surface-reduction-rules-configure'],
  ['mde-custom-collection-boundary', 'Custom collection should specify what evidence is needed, which devices are in scope, how collection affects privacy and resource use, and how the resulting data will support a bounded investigation.', 'OPS-AUTO-05', 'B03-ADVANCED', 'advanced-features'],
  ['mde-asr-policy-validation', 'ASR and endpoint security-policy changes require staged scope, exclusions only when justified, validation against intended behavior, and monitoring for business impact before wider enforcement.', 'OPS-AUTO-06', 'B03-ASR', 'attack-surface-reduction-rules-configure'],
  ['mde-air-remediation-authority', 'Automated investigation and remediation settings determine whether suggested remediation awaits approval or can proceed automatically; the selected level must match device-group risk, authority, and recovery expectations.', 'OPS-AUTO-07', 'B03-AIR', 'configure-automated-investigations-remediation'],
  ['xdr-attack-disruption-governance', 'Automatic attack disruption uses correlated high-confidence signals for containment, but operations teams must understand prerequisites, device-group automation settings, protected scope, and how to review actions taken.', 'OPS-AUTO-08', 'B02-AAD', 'configure-attack-disruption'],
  ['mde-device-group-governance', 'Device groups connect device membership, role visibility, and automation levels; changes should use stable grouping criteria and least privilege so response authority matches the correct device population.', 'OPS-AUTO-09', 'B03-GROUPS', 'machine-groups']
];
function activity(row, architecture, number) {
  const [id, statement,, sourceId, locator] = row;
  const spec = {
    acquisition: [number === 1 ? 'Read the operational claim and retain the decision boundary.' : 'Read the companion qualifier; identify what must be validated before a configuration change.', [statement, 'This is original training content. Do not treat it as authorization to change a production tenant.'], 22, 1, 'glance'],
    comprehension: ['Explain how this control changes detection, evidence, authority, or operational risk.', ['Separate the desired security outcome from the deployment scope and validation evidence.'], 100, 1, 'explanation'],
    consolidation: ['From memory, state the claim and the specific constraint that prevents unsafe or overly broad operation.', ['Compare your response with the source-grounded paraphrase.'], 90, 1, 'open_response'],
    application: ['In a synthetic tenant case, identify the evidence, scope, safe next action, and approval or rollback boundary.', ['This activity is not a production configuration procedure.'], 140, 2, 'scenario'],
    creation: ['Design a concise synthetic change record with objective, scope, owner, validation, monitoring, exception, and rollback plan.', ['Use authorized change management for real systems.'], 240, 3, 'design_challenge']
  }[architecture];
  const dimension = architecture === 'acquisition' ? 'glance-check' : architecture === 'comprehension' ? 'understanding' : architecture === 'consolidation' ? 'recall' : architecture === 'application' ? 'application' : 'synthesis';
  const assessment = { method: 'rubric_self_review', targets: [{ conceptId: id, dimension, weight: 1 }], correctOptionIds: [], acceptedAnswers: [], correctOrder: [], criteria: [{ id: 'change-control-reasoning', description: 'Explains the cited operational boundary with a stated scope, validation method, authority, and review/rollback constraint.', weight: 1, expected: statement }] };
  return { id: `${architecture}-${id}-${number}`, conceptIds: [id], architecture, prompt: spec[0], content: spec[1], estimatedSeconds: spec[2], effort: spec[3], sourceRefs: [ref(sourceId, locator)], provenance: 'source_grounded', format: spec[4], options: [], assessment, feedback: architecture === 'application' || architecture === 'creation' ? 'Keep response authority, change scope, and validation evidence explicit.' : statement };
}
const concepts = rows.map(([id, statement,, sourceId, locator]) => ({ id, revision: '0.1.0', statement, type: 'procedure', topicIds: ['sc200-defender-operations-foundations'], weight: 1, applicableModes: modes, sourceRefs: [ref(sourceId, locator)], provenance: 'source_grounded', aliases: [] }));
const activities = rows.flatMap(row => [activity(row, 'acquisition', 1), activity(row, 'acquisition', 2), ...modes.slice(1).map(mode => activity(row, mode, 1))]);
const pkg = { schemaVersion: '1.0', packageId: 'sc200-2027-defender-operations-foundations', revision: '0.1.0', title: 'SC-200 Defender XDR and Endpoint operations foundations — partial batch', description: 'Original source-grounded operations foundations. It does not claim complete coverage of mapped objectives.', syntheticDemo: false, sources, topics: [{ id: 'sc200-defender-operations-foundations', title: 'Defender XDR and Endpoint operations', parentId: null, weight: 1 }], concepts, relationships: concepts.slice(1).map((c, i) => ({ from: concepts[i].id, to: c.id, kind: 'prerequisite', strength: 0.7, explanation: 'The preceding control boundary informs the next operational decision.' })), activities, coverage: rows.map(([id,, objectiveId]) => ({ id: objectiveId, objective: `Foundation route for ${objectiveId}`, status: 'partial', conceptIds: [id], sourceRef: ref('A01', objectiveId), notes: 'Partial source-grounded foundations only. Detailed product prerequisites, portal workflow, platform-specific constraints, and authorized hands-on validation remain.' })) };
fs.writeFileSync(path.join(root, 'curriculum', 'batches', 'sc200-2027-defender-operations-foundations.v0.1.0.json'), `${JSON.stringify(pkg, null, 2)}\n`);
const ledgerPath = path.join(root, 'curriculum', 'sc200-2027-coverage-manifest.json');
const ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
for (const [conceptId,, objectiveId, sourceId] of rows) {
  const objective = ledger.objectives.find(item => item.objectiveId === objectiveId);
  if (!objective) throw new Error(`Missing objective ${objectiveId}`);
  for (const route of objective.requiredRoutes) {
    route.state = 'partial_source_grounded_batch';
    route.conceptIds = [conceptId];
    route.activityIds = route.architecture === 'acquisition' ? [`acquisition-${conceptId}-1`, `acquisition-${conceptId}-2`] : [`${route.architecture}-${conceptId}-1`];
    route.assessmentTargetIds = [];
    route.sourceRefs = [ref('A01', objectiveId), ref(sourceId, 'partial-foundations')];
    route.gap = 'Partial source-grounded batch only; complete semantic scope, product-specific constraints, and authorized hands-on validation remain.';
  }
}
fs.writeFileSync(ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
console.log(`Wrote ${pkg.packageId}: ${concepts.length} concepts, ${activities.length} activities.`);
