/* Generates source-grounded, deliberately partial SC-200 M2 intake packages.
 * Run with: node scripts/generate-m2-partial-batches.cjs
 * This generator is retained so package content and coverage-ledger updates remain auditable.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const allModes = ['acquisition', 'comprehension', 'consolidation', 'application', 'creation'];
const source = (id, title, reference) => ({ id, title, reference, origin: 'public', revision: 'retrieved 2026-12-22', rightsNote: 'Original paraphrases with official locators; no source-text mirror.' });
const ref = (sourceId, locator) => ({ sourceId, locator });

const batches = [
  {
    slug: 'defender-cloud-response-foundations', title: 'Defender for Cloud response foundations', topic: 'Microsoft Defender for Cloud response',
    source: source('B04-CLOUD', 'Respond to Defender for Cloud security alerts', 'https://learn.microsoft.com/en-us/azure/defender-for-cloud/managing-and-responding-alerts'),
    concepts: [
      ['cloud-alert-context', 'A workload-protection alert should be investigated with its affected resource, alert evidence, related alerts, and applicable cloud workload context before a remediation decision is made.', 'managing-and-responding-alerts#investigate-security-alerts'],
      ['cloud-remediation-boundary', 'Defender for Cloud recommendations and alert response actions inform prioritization, but remediation must respect the resource owner, change authority, blast radius, and evidence-preservation needs.', 'managing-and-responding-alerts#respond-to-security-alerts']
    ], coverage: [['IR-XDR-03', 'Investigate and remediate Defender for Cloud workload-protection alerts', ['cloud-alert-context', 'cloud-remediation-boundary']]]
  },
  {
    slug: 'defender-identity-cloud-apps-response-foundations', title: 'Defender for Identity and Cloud Apps response foundations', topic: 'Identity and SaaS security response',
    source: source('B05-06-IDENTITY-SAAS', 'Defender for Identity alerts and Defender for Cloud Apps SaaS security', 'https://learn.microsoft.com/en-us/defender-for-identity/alerts-overview'),
    extraSources: [source('B06-CLOUDAPPS', 'SaaS security in Microsoft Defender', 'https://learn.microsoft.com/en-us/defender-cloud-apps/what-is-defender-for-cloud-apps')],
    concepts: [
      ['identity-alert-evidence', 'Defender for Identity alerts expose suspicious activity with involved users and computers; analysts use the linked evidence to scope an identity investigation rather than treating the alert as a complete audit trail.', 'alerts-overview#what-are-microsoft-defender-for-identity-security-alerts'],
      ['identity-tuning-boundary', 'Identity alert classification and tuning depend on the alert format and detection source, so a tuning decision must record the observed evidence and avoid suppressing unverified attack behavior.', 'alerts-overview#what-are-microsoft-defender-for-identity-security-alerts'],
      ['saas-risk-context', 'Defender for Cloud Apps provides SaaS visibility across discovered applications, risk indicators, posture findings, and app-to-app access; the relevant signal must be connected to the user, app, data, and policy context.', 'what-is-defender-for-cloud-apps#discover-saas-applications', 'B06-CLOUDAPPS'],
      ['saas-response-boundary', 'A Cloud Apps security risk can require investigation, policy adjustment, or escalation, but a response should distinguish observed risk from confirmed compromise and preserve business and data-owner constraints.', 'what-is-defender-for-cloud-apps#saas-security-posture-management-sspm', 'B06-CLOUDAPPS']
    ], coverage: [
      ['IR-XDR-04', 'Investigate and remediate Defender for Cloud Apps security risks', ['saas-risk-context', 'saas-response-boundary']],
      ['IR-XDR-06', 'Investigate and remediate Defender for Identity alerts', ['identity-alert-evidence', 'identity-tuning-boundary']]
    ]
  },
  {
    slug: 'purview-ediscovery-graph-activity-foundations', title: 'Purview eDiscovery and Graph activity foundations', topic: 'Microsoft 365 investigative evidence',
    source: source('B10-EDISCOVERY', 'Get started with Content search', 'https://learn.microsoft.com/en-us/purview/ediscovery-content-search'),
    extraSources: [source('B11-GRAPH-ACTIVITY', 'Access Microsoft Graph activity logs for tenant monitoring', 'https://learn.microsoft.com/en-us/graph/microsoft-graph-activity-logs-overview')],
    concepts: [
      ['ediscovery-scope', 'A Content search investigation begins by selecting the justified cloud locations and query scope; search statistics and previews inform follow-up while avoiding claims that unsearched locations were examined.', 'ediscovery-content-search#before-you-run-a-search'],
      ['ediscovery-authority', 'Purview Content search access depends on an appropriate eDiscovery role assignment; investigators must treat permissions and hybrid-location limits as evidence constraints.', 'ediscovery-content-search#before-you-run-a-search'],
      ['graph-activity-routing', 'Microsoft Graph activity logs can be routed through Azure Monitor for tenant monitoring and analyzed in Log Analytics; collection destination and retention affect what evidence is available to an investigation.', 'microsoft-graph-activity-logs-overview', 'B11-GRAPH-ACTIVITY'],
      ['graph-activity-interpretation', 'Graph activity records support investigation of tenant API activity, but an analyst must correlate actor, operation, time range, and related evidence before drawing a compromise conclusion.', 'microsoft-graph-activity-logs-overview', 'B11-GRAPH-ACTIVITY']
    ], coverage: [
      ['IR-XDR-02', 'Investigate and remediate compromised entities identified by Microsoft Purview', ['ediscovery-scope', 'ediscovery-authority']],
      ['IR-M365-02', 'Investigate threats with Purview eDiscovery Content Search', ['ediscovery-scope', 'ediscovery-authority']],
      ['IR-M365-03', 'Investigate threats with Microsoft Graph activity logs', ['graph-activity-routing', 'graph-activity-interpretation']]
    ]
  },
  {
    slug: 'sentinel-platform-foundations', title: 'Microsoft Sentinel platform foundations', topic: 'Microsoft Sentinel platform governance',
    source: source('B01-PLATFORM', 'Roles and permissions in the Microsoft Sentinel platform', 'https://learn.microsoft.com/en-us/azure/sentinel/roles'),
    extraSources: [source('B01-RETENTION', 'Manage tables, tiers, and retention in Sentinel', 'https://learn.microsoft.com/en-us/azure/sentinel/manage-table-tiers-retention'), source('B01-OPTIMIZATION', 'SOC optimization reference', 'https://learn.microsoft.com/en-us/azure/sentinel/soc-optimization/soc-optimization-reference')],
    concepts: [
      ['sentinel-least-privilege', 'Microsoft Sentinel uses Azure and Entra role-based access control; role selection should grant the smallest scope that supports the analyst or service task.', 'roles#roles-and-permissions-in-the-microsoft-sentinel-platform'],
      ['sentinel-retention-purpose', 'Table-tier and retention choices determine which Sentinel capabilities can use data, so retention design must link investigative, detection, cost, and regulatory requirements.', 'manage-table-tiers-retention', 'B01-RETENTION'],
      ['sentinel-workbook-evidence', 'A Sentinel workbook is an operational visualization artifact whose usefulness depends on an explicit audience, data scope, query assumptions, and validation against current telemetry.', 'manage-table-tiers-retention', 'B01-RETENTION'],
      ['sentinel-optimization-review', 'SOC optimization recommendations are inputs to a prioritized improvement review; an analyst validates impact, dependencies, and rollback before changing platform configuration.', 'soc-optimization/soc-optimization-reference', 'B01-OPTIMIZATION']
    ], coverage: [
      ['OPS-PLATFORM-01', 'Specify Microsoft Sentinel roles', ['sentinel-least-privilege']],
      ['OPS-PLATFORM-02', 'Manage retention for XDR and Sentinel table tiers', ['sentinel-retention-purpose']],
      ['OPS-PLATFORM-03', 'Create and configure Sentinel workbooks', ['sentinel-workbook-evidence']],
      ['OPS-PLATFORM-04', 'Optimize the Sentinel platform, including SOC optimization recommendations', ['sentinel-optimization-review']]
    ]
  },
  {
    slug: 'sentinel-hunting-platform-foundations', title: 'Microsoft Sentinel hunting platform foundations', topic: 'Microsoft Sentinel proactive hunting',
    source: source('B01-HUNTING', 'Hunting capabilities in Microsoft Sentinel', 'https://learn.microsoft.com/en-us/azure/sentinel/hunting'),
    extraSources: [source('B01-DATALAKE', 'KQL jobs, summary rules, and search jobs', 'https://learn.microsoft.com/en-us/azure/sentinel/datalake/kql-jobs-summary-rules-search-jobs')],
    concepts: [
      ['sentinel-hunt-hypothesis', 'A Sentinel hunt begins with a testable hypothesis, runs relevant queries against available data, and records whether the evidence validates or weakens the hypothesis.', 'hunting#hunts-in-microsoft-sentinel-preview'],
      ['sentinel-hunt-bookmarks', 'Hunt results should be preserved with bookmarks, extracted entity identifiers, annotations, and query context so that findings can be reviewed and correlated.', 'hunting#hunts-in-microsoft-sentinel-preview'],
      ['sentinel-hunt-outcome', 'A validated hunt can justify an analytic rule, threat indicator, or incident, but uncommon or suspicious results alone do not prove malicious activity.', 'hunting#hunting-queries'],
      ['sentinel-kql-job-purpose', 'KQL jobs are asynchronous one-time or scheduled queries on data-lake data; job design requires an explicit purpose, query scope, schedule, output use, and monitoring plan.', 'datalake/kql-jobs-summary-rules-search-jobs', 'B01-DATALAKE'],
      ['sentinel-summary-rule-purpose', 'Summary rules create queryable summarized data for defined analytical needs; they require data-scope, cadence, output, and downstream-consumer validation.', 'datalake/kql-jobs-summary-rules-search-jobs', 'B01-DATALAKE']
    ], coverage: [
      ['HUNT-SENTINEL-01', 'Create and monitor hunting queries', ['sentinel-hunt-hypothesis', 'sentinel-hunt-bookmarks', 'sentinel-hunt-outcome']],
      ['HUNT-SENTINEL-02', 'Create and manage Data Lake KQL jobs', ['sentinel-kql-job-purpose']],
      ['HUNT-SENTINEL-03', 'Create and manage summary-rule tables for querying', ['sentinel-summary-rule-purpose']]
    ]
  }
];

function activity(concept, mode, index, sourceId) {
  const [id, statement, locator] = concept;
  const spec = {
    acquisition: [index === 1 ? 'Read the core claim, then identify its operational boundary.' : 'Read the evidence-focused companion claim, then retain the qualifier.', [statement, 'Source-grounded partial intake: do not infer unverified product behavior beyond the cited scope.'], 18, 1, 'glance'],
    comprehension: ['Explain how this claim changes an investigation or platform decision.', ['Use the cited relationship between evidence, scope, authority, and outcome.'], 90, 1, 'explanation'],
    consolidation: ['From memory, state the claim and one constraint that prevents overreach.', ['Compare your answer with the cited original paraphrase.'], 90, 1, 'open_response'],
    application: ['In a synthetic case, state the evidence needed, the next safe action, and the decision boundary.', ['Do not treat this exercise as a production instruction or an authorization to change a tenant.'], 120, 2, 'scenario'],
    creation: ['Design a concise synthetic analyst artifact that applies this claim with evidence, owner, authority, and review boundaries.', ['The result is a learning artifact, not a deployment or remediation plan.'], 210, 3, 'design_challenge']
  }[mode];
  const dimension = mode === 'acquisition' ? 'glance-check' : mode === 'comprehension' ? 'understanding' : mode === 'consolidation' ? 'recall' : mode === 'application' ? 'application' : 'synthesis';
  const assessment = { method: 'rubric_self_review', targets: [{ conceptId: id, dimension, weight: 1 }], correctOptionIds: [], acceptedAnswers: [], correctOrder: [], criteria: [{ id: 'scope-and-evidence', description: 'Explains the cited concept with explicit evidence, scope, authority, and review limitations.', weight: 1, expected: statement }] };
  return { id: `${mode}-${id}-${index}`, conceptIds: [id], architecture: mode, prompt: spec[0], content: spec[1], estimatedSeconds: spec[2], effort: spec[3], sourceRefs: [ref(sourceId, locator)], provenance: 'source_grounded', format: spec[4], options: [], assessment, feedback: mode === 'application' || mode === 'creation' ? 'Use only authorized actions; preserve uncertainty and review boundaries.' : statement };
}

// Defender for Cloud has its own prior, validated generator. Do not overwrite it.
const newBatches = batches.filter((batch) => batch.slug !== 'defender-cloud-response-foundations');
for (const batch of newBatches) {
  const sources = [source('A01', 'SC-200 study guide', 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/sc-200'), batch.source, ...(batch.extraSources || [])];
  const concepts = batch.concepts.map(([id, statement, locator, sourceId]) => ({ id, revision: '0.1.0', statement, type: 'procedure', topicIds: [`sc200-${batch.slug}`], weight: 1, applicableModes: allModes, sourceRefs: [ref(sourceId || batch.source.id, locator)], provenance: 'source_grounded', aliases: [] }));
  const activities = batch.concepts.flatMap(c => { const sourceId = c[3] || batch.source.id; return [activity(c, 'acquisition', 1, sourceId), activity(c, 'acquisition', 2, sourceId), ...allModes.slice(1).map(mode => activity(c, mode, 1, sourceId))]; });
  const pkg = { schemaVersion: '1.0', packageId: `sc200-2027-${batch.slug}`, revision: '0.1.0', title: `SC-200 ${batch.title} — partial batch`, description: `Original, source-grounded ${batch.title.toLowerCase()}. It does not claim complete coverage of mapped objectives.`, syntheticDemo: false, sources, topics: [{ id: `sc200-${batch.slug}`, title: batch.topic, parentId: null, weight: 1 }], concepts, relationships: concepts.slice(1).map((c, i) => ({ from: concepts[i].id, to: c.id, kind: 'prerequisite', strength: 0.7, explanation: 'The preceding concept constrains interpretation of the next concept.' })), activities, coverage: batch.coverage.map(([id, objective, conceptIds]) => ({ id, objective, status: 'partial', conceptIds, sourceRef: ref('A01', id), notes: 'Source-grounded foundations only. Product-specific procedure, complete semantic scope, and authorized hands-on validation remain.' })) };
  fs.writeFileSync(path.join(root, 'curriculum', 'batches', `sc200-2027-${batch.slug}.v0.1.0.json`), JSON.stringify(pkg, null, 2) + '\n');
}

const ledgerPath = path.join(root, 'curriculum', 'sc200-2027-coverage-manifest.json');
const ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
for (const batch of newBatches) for (const [objectiveId,, conceptIds] of batch.coverage) {
  const objective = ledger.objectives.find(item => item.objectiveId === objectiveId);
  if (!objective) throw new Error(`Coverage objective missing: ${objectiveId}`);
  for (const route of objective.requiredRoutes) {
    route.state = 'partial_source_grounded_batch';
    route.conceptIds = conceptIds;
    route.activityIds = batch.concepts.filter(c => conceptIds.includes(c[0])).flatMap(c => route.architecture === 'acquisition' ? [`acquisition-${c[0]}-1`, `acquisition-${c[0]}-2`] : [`${route.architecture}-${c[0]}-1`]);
    route.assessmentTargetIds = [];
    route.sourceRefs = [ref('A01', objectiveId), ref(batch.source.id, 'partial-foundations')];
    route.gap = 'Partial source-grounded batch only; remaining semantic scope, product constraints, and authorized hands-on validation prevent covered or complete status.';
  }
}
// Preserve the separate validated Defender for Cloud batch in the shared ledger.
const cloud = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'batches', 'sc200-2027-defender-cloud-response-foundations.v0.1.0.json'), 'utf8'));
const cloudObjective = ledger.objectives.find((item) => item.objectiveId === 'IR-XDR-03');
for (const route of cloudObjective.requiredRoutes) {
  route.state = 'partial_source_grounded_batch';
  route.conceptIds = cloud.concepts.map((concept) => concept.id);
  route.activityIds = cloud.activities.filter((activity) => activity.architecture === route.architecture).map((activity) => activity.id);
  route.assessmentTargetIds = [];
  route.sourceRefs = [ref('A01', 'IR-XDR-03'), ref('B04-ALERTS', 'alerts-overview')];
  route.gap = 'Partial source-grounded batch only; workload-specific remediation, plan configuration, permissions, and authorized hands-on validation remain.';
}
fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
console.log(`Generated ${newBatches.length} new partial batches and updated their coverage-ledger routes without overwriting Defender for Cloud.`);
