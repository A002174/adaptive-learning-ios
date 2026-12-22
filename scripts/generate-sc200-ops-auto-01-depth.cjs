/* Objective dossier: OPS-AUTO-01.  Facts are original paraphrases of the
 * official documents named below, reviewed 2026-12-22.  This batch remains
 * partial because a source dossier documents what was checked; it is not an
 * assertion that all future Microsoft changes or exam nuances are covered. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const modes = ['acquisition', 'comprehension', 'consolidation', 'application', 'creation'];
const ref = (sourceId, locator) => [{ sourceId, locator }];
const facts = [
  {
    id: 'xdr-incident-notification-permission', sourceId: 'B-XDR-INCIDENT-NOTIFY', locator: 'permissions',
    statement: 'Configuring Defender XDR incident email notifications requires Manage security settings permission; with basic permissions, Security Administrator or higher can configure them, while RBAC limits create, edit, delete, and receipt to device groups the user may manage.',
    glances: ['Incident-email configuration requires Manage security settings permission.', 'With basic permissions, Security Administrator or higher can configure incident notifications.', 'Under RBAC, notification rule actions and receipt are limited by managed device-group scope.'],
    explain: 'The permission boundary protects both notification configuration and device-group-scoped visibility. Do not solve a scope problem by assigning Global Administrator unless no lower-privilege role fits.',
    recall: 'Which permission model details determine whether an analyst can create and receive an incident notification rule?',
    scenario: 'An RBAC-scoped analyst can manage only Device Group A and needs a notification rule for all device groups. What is the correct next step?',
    options: [['a','Create the all-device rule because notification email is read-only.'],['b','Use the analyst’s Device Group A scope, or have an appropriately authorized administrator create an all-device rule.'],['c','Disable RBAC before creating the rule.']], correct: 'b',
    create: 'Draft a notification-rule approval record listing requested device scope, least-privilege role, recipient rationale, and the authorized owner.'
  },
  {
    id: 'xdr-incident-notification-navigation', sourceId: 'B-XDR-INCIDENT-NOTIFY', locator: 'create-a-rule-for-email-notifications',
    statement: 'To create an incident notification rule, open Settings > Microsoft Defender XDR > Email notifications, use the Incidents tab, and select Add incident notification rule before completing Basics, Notification settings, Recipients, and Review rule.',
    glances: ['Incident notifications are configured in Defender portal Settings > Microsoft Defender XDR > Email notifications.', 'Use the Incidents tab and select Add incident notification rule.', 'The rule workflow is Basics, Notification settings, Recipients, then Review rule.'],
    explain: 'Portal navigation is not merely a memorization task: the rule wizard separates identity/description, routing conditions, recipient delivery, and final review so each operational choice can be checked before creation.',
    recall: 'What portal location and wizard stages are used to create an incident notification rule?',
    scenario: 'A teammate opened Settings > Endpoints > General > Email notifications and cannot find Add incident notification rule. What distinction explains the problem?',
    options: [['a','That path configures alert notifications; incident notification rules are under Microsoft Defender XDR > Email notifications on the Incidents tab.'],['b','Incident rules appear only after a test email is sent.'],['c','The teammate must first create a device group.']], correct: 'a',
    create: 'Write a change procedure with the portal path, change window, rollback owner, and evidence to capture at each incident-rule wizard stage.'
  },
  {
    id: 'xdr-incident-notification-conditions', sourceId: 'B-XDR-INCIDENT-NOTIFY', locator: 'notification-settings',
    statement: 'An incident notification rule can filter by alert severity, alert or detection source, and device-group scope. It can also send only one notification per incident and include the organization name or tenant-specific portal link.',
    glances: ['Incident email rules can filter by alert severity.', 'Incident email rules can filter by alert or detection source and device-group scope.', 'One-per-incident, organization-name, and tenant-specific-link settings affect delivery and context.'],
    explain: 'Conditions shape operational signal-to-noise. Severity and source constrain why the rule fires; device-group scope constrains which managed assets it covers; one-per-incident reduces duplicate mail without changing incident detection.',
    recall: 'Which settings determine incident-notification eligibility, and which settings alter delivery context rather than detection logic?',
    scenario: 'A SOC wants one email for every high-severity EDR incident in a sensitive device group, including a direct tenant link. Which configuration set matches that outcome?',
    options: [['a','All severities, all sources, all device groups, no tenant link.'],['b','High severity, EDR/detection source, selected device group, one notification per incident, tenant-specific portal link.'],['c','A lower detection threshold and an analytics-rule suppression rule.']], correct: 'b',
    create: 'Design a notification matrix that maps severity, source, device scope, duplicate-delivery choice, and recipient group to an on-call responsibility.'
  },
  {
    id: 'xdr-incident-notification-recipients-test', sourceId: 'B-XDR-INCIDENT-NOTIFY', locator: 'recipients',
    statement: 'Incident-rule recipients are added by email address, and Send test email verifies delivery before creation. New recipients receive notifications only after they are added to the rule.',
    glances: ['Add each incident-notification recipient by email address.', 'Use Send test email to verify delivery before creating the rule.', 'A new recipient receives future notifications after being added; it does not receive earlier incidents retroactively.'],
    explain: 'A test validates the delivery path for the configured recipients, not that a future incident condition will fire. Keep a record of the test result and reassess recipient changes as staffing or escalation ownership changes.',
    recall: 'What does Send test email validate, and what timing limit applies to newly added recipients?',
    scenario: 'An on-call engineer was added after an incident occurred and asks why no message arrived for that prior incident. What is the accurate explanation and validation step?',
    options: [['a','Recipients receive only notifications triggered after addition; send a test email and confirm future rule delivery.'],['b','The system should resend every historic incident automatically.'],['c','Increase incident severity so past email is retried.']], correct: 'a',
    create: 'Create a recipient-change checklist containing requestor, recipient addresses, test result, effective time, and periodic ownership review.'
  },
  {
    id: 'xdr-alert-notification-navigation', sourceId: 'B-XDR-ALERT-NOTIFY', locator: 'create-rules-for-alert-notifications',
    statement: 'Defender XDR alert email notifications use a separate configuration path: Settings > Endpoints > General > Email notifications. An alert rule specifies its name, optional organization and tenant-link details, device scope, alert severity, and recipients before it is saved.',
    glances: ['Alert email notifications use Settings > Endpoints > General > Email notifications.', 'Alert notifications and incident notifications are separate rule types and portal paths.', 'An alert rule defines name, optional context details, device scope, severity, and recipients.'],
    explain: 'An alert is an individual signal; an incident can group related alerts. Choose the rule type based on the operating question: immediate alert-level notice or incident-level investigation coordination.',
    recall: 'How do the alert and incident notification paths differ, and when is each appropriate?',
    scenario: 'The SOC needs mail for every qualifying endpoint alert, not a single grouped incident update. Which rule family should be configured?',
    options: [['a','Incident notification rule, because all alerts become incidents.'],['b','Alert email notification rule under Endpoints > General > Email notifications.'],['c','A Purview audit alert rule.']], correct: 'b',
    create: 'Write a decision record selecting alert-level or incident-level notifications for three example operations, with rationale and duplicate-mail risk.'
  },
  {
    id: 'xdr-alert-notification-device-scope', sourceId: 'B-XDR-ALERT-NOTIFY', locator: 'permissions-and-device-groups',
    statement: 'For Defender XDR alert notifications, only Global Administrator can manage rules configured for all device groups. With RBAC, users can create, edit, or delete only rules limited to their device-group management scope; device-group creation is supported in Defender for Endpoint Plan 1 and Plan 2.',
    glances: ['Only Global Administrator can manage alert-notification rules for all device groups.', 'RBAC limits alert-notification rule changes to the user’s device-group management scope.', 'Device-group creation is supported in Defender for Endpoint Plan 1 and Plan 2.'],
    explain: 'Device scope is both an operational routing control and an authorization boundary. A rule that covers all devices must not be created by a scoped operator simply because the recipient list is correct.',
    recall: 'What role and licensing distinctions matter when scoping Defender XDR alert-notification rules by device group?',
    scenario: 'A scoped analyst asks to create an all-device alert notification rule. What constraint must the change process enforce?',
    options: [['a','Any Security Reader can create it if recipients are approved.'],['b','Only a Global Administrator can manage an all-device rule; a scoped user must stay within managed device groups.'],['c','The rule must be created through Microsoft Sentinel.']], correct: 'b',
    create: 'Draft an alert-notification scope review that records licensing assumptions, device-group scope, role validation, and recipient ownership.'
  },
  {
    id: 'xdr-notification-troubleshoot-delivery', sourceId: 'B-XDR-ALERT-NOTIFY', locator: 'troubleshoot-email-notifications-for-alerts',
    statement: 'When intended recipients do not receive Defender alert notifications, first check Junk Email, email-security filtering, and mail-application rules that might move or block the messages before changing detection or notification conditions.',
    glances: ['Missing Defender alert email can be caused by Junk Email placement.', 'Email-security filtering can block a valid notification.', 'Mail-application rules can move or hide a valid notification.'],
    explain: 'Delivery troubleshooting starts at the delivery path because changing severity, detection logic, or recipients without checking filters can create more noise while leaving the original delivery problem unresolved.',
    recall: 'What delivery-path checks should precede a change to alert severity when recipients report missing notification email?',
    scenario: 'A test email was sent but an intended recipient reports no alert mail. What should be investigated before editing the notification rule?',
    options: [['a','Junk Email, email-security filtering, and recipient mail rules.'],['b','Disable all alert suppression.'],['c','Rebuild the incident timeline.']], correct: 'a',
    create: 'Write a notification-delivery troubleshooting runbook with evidence collection, escalation owner, and a stop condition before rule changes.'
  },
  {
    id: 'xdr-notification-deletion-boundary', sourceId: 'B-XDR-INCIDENT-NOTIFY', locator: 'delete-a-rule',
    statement: 'Deleting a Defender XDR incident or alert notification rule is permanent. Future email from that rule stops, and recovery requires recreating the rule; use review and change controls rather than deleting a rule to diagnose ordinary delivery issues.',
    glances: ['Deleting a Defender XDR notification rule is permanent.', 'Future email from the deleted rule stops.', 'Recovery requires recreating the rule, so use change control before deletion.'],
    explain: 'Permanent deletion is not a routine tuning mechanism. Preserve the existing configuration or document an approved replacement so operational notification coverage is not silently lost.',
    recall: 'What is the operational consequence of deleting a notification rule, and why is it not a normal troubleshooting step?',
    scenario: 'A rule appears noisy. Which action best preserves recovery and auditability while the SOC tunes it?',
    options: [['a','Delete the rule immediately; it can be restored from the portal.'],['b','Document the rule, review scope/conditions and ownership, then make an approved change or replacement.'],['c','Add every employee as a recipient.']], correct: 'b',
    create: 'Design a notification-rule retirement checklist with replacement validation, owner approval, evidence retention, and rollback/recreation plan.'
  },
  {
    id: 'xdr-response-action-notification-permission', sourceId: 'B-XDR-ACTION-NOTIFY', locator: 'permissions-and-scope',
    statement: 'Defender XDR response-action notification rules use the same Manage security settings and RBAC device-group boundaries as other Defender XDR notification settings: Security Administrator or higher can configure them with basic permissions, while RBAC limits rule actions and receipt to manageable device groups.',
    glances: ['Response-action notification configuration requires Manage security settings permission.', 'With basic permissions, Security Administrator or higher can configure response-action notifications.', 'Under RBAC, response-action notification rules and receipt are constrained by manageable device groups.'],
    explain: 'Response-action email can describe manual or automated changes, so notification scope must align with both authority and device-group visibility rather than merely an on-call mailing list.',
    recall: 'What permission and RBAC scope checks precede creation of a response-action notification rule?',
    scenario: 'An analyst can investigate Device Group B but cannot manage it. They request action emails for that group. What must be verified before rule creation?',
    options: [['a','Recipient addresses alone authorize the rule.'],['b','The analyst’s Manage security settings permission and RBAC device-group management scope.'],['c','That every action is automatic.']], correct: 'b',
    create: 'Draft an approval record for a response-action notification rule that separates recipient need, configuration permission, and device-group scope.'
  },
  {
    id: 'xdr-response-action-notification-filters', sourceId: 'B-XDR-ACTION-NOTIFY', locator: 'create-a-rule-for-email-notifications',
    statement: 'A response-action notification rule is created in Settings > Microsoft Defender XDR > Email notifications on the Actions tab. It can filter manual and/or automated action sources, selected action types, device-group scope, and completed and/or failed action status; available actions vary by enabled Defender workload.',
    glances: ['Response-action notification rules are configured on the Actions tab under Defender XDR Email notifications.', 'A response-action rule can select manual actions, automated actions, or both.', 'Filter by selected actions, device-group scope, and completed or failed status; action availability varies by enabled workload.'],
    explain: 'Action source answers who performed the action, selected action types answer what happened, scope answers where it happened, and status answers whether the operation completed or failed. These are separate filters and should be reviewed as a set.',
    recall: 'Which response-action rule settings distinguish source, action type, scope, and outcome?',
    scenario: 'The SOC needs mail only when automated isolation actions fail on a sensitive device group. Which filters must the rule combine?',
    options: [['a','Automated source, isolation action, selected device group, and failed status.'],['b','All action sources, all actions, all groups, completed status.'],['c','High alert severity and one notification per incident.']], correct: 'a',
    create: 'Build a response-action notification matrix that maps action source, action type, device scope, status, recipient, and escalation owner.'
  },
  {
    id: 'xdr-response-action-notification-constraints', sourceId: 'B-XDR-ACTION-NOTIFY', locator: 'create-a-rule-for-email-notifications',
    statement: 'Response-action notification rule Name and Description accept letters, numbers, and spaces only. The feature does not currently support custom detections that contain response actions; recipients can be added, test email can be sent, and a reviewed rule is submitted from the Actions tab.',
    glances: ['Response-action rule Name and Description accept letters, numbers, and spaces only.', 'Response-action notification does not currently support custom detections containing response actions.', 'Add recipients, send a test email, review the rule, then submit it from the Actions tab.'],
    explain: 'A test email validates the configured delivery path, not unsupported custom-detection behavior or every future action condition. Record unsupported boundaries so operators do not assume missing mail proves a failed action.',
    recall: 'Which naming and custom-detection constraints apply to response-action notifications, and what does the test email prove?',
    scenario: 'A team expects action email from a custom detection with a response action. What should the runbook say before they treat missing mail as an outage?',
    options: [['a','Response-action notification currently does not support custom detections containing response actions; document that limit and use the supported rule scope.'],['b','The test email guarantees custom detection actions are supported.'],['c','Rename the custom detection with punctuation.']], correct: 'a',
    create: 'Write a response-action notification runbook entry with naming restrictions, supported-action boundary, delivery test, and review/submit evidence.'
  },
  {
    id: 'xdr-threat-analytics-notification-scope', sourceId: 'B-XDR-THREAT-ANALYTICS-NOTIFY', locator: 'set-up-email-notifications-for-report-updates',
    statement: 'Threat analytics email rules notify administrators and analysts when new Threat analytics reports are published or existing reports are updated. In Settings > Microsoft Defender XDR > Email notifications, use the Threat analytics tab to create a rule and choose all reports or only reports of a selected type or tag.',
    glances: ['Threat analytics email rules notify on newly published or updated Threat analytics reports.', 'Create Threat analytics rules on the Threat analytics tab under Defender XDR Email notifications.', 'A Threat analytics rule can track all reports or only a selected report type or tag.'],
    explain: 'Threat analytics notification is report-update awareness, not an incident or response-action alert. Type and tag filters help route intelligence updates to analysts responsible for the relevant threat themes.',
    recall: 'What event causes a Threat analytics notification, where is the rule created, and how can report scope be narrowed?',
    scenario: 'A ransomware team wants email only when Threat analytics publishes or updates ransomware-tagged reports. Which rule scope is appropriate?',
    options: [['a','A Threat analytics rule filtered to the ransomware tag.'],['b','An incident rule filtered to high severity.'],['c','A response-action rule filtered to failed actions.']], correct: 'a',
    create: 'Design a Threat analytics notification policy that maps report type/tag choices to analyst ownership and a review cadence.'
  },
  {
    id: 'xdr-threat-analytics-notification-creation-boundary', sourceId: 'B-XDR-THREAT-ANALYTICS-NOTIFY', locator: 'set-up-email-notifications-for-report-updates',
    statement: 'A Threat analytics notification rule requires a name; description is optional and the rule can be toggled on or off. Name and description accept English letters and numbers only, with punctuation such as spaces, dashes, and underscores unsupported. Add at least one recipient, send a test email, review/edit sections, and create the rule.',
    glances: ['Threat analytics notification rules require a name; description is optional and the rule can be toggled on or off.', 'Threat analytics rule name and description accept English letters and numbers only; punctuation including spaces, dashes, and underscores is unsupported.', 'Add at least one recipient, send a test email, review/edit settings, then create the Threat analytics rule.'],
    explain: 'The rule’s enablement and recipient/test stages are independent from report scope. A valid test confirms delivery to the configured recipients, while the scope choices govern which future report updates qualify.',
    recall: 'What naming, enablement, recipient, testing, and review requirements apply before creating a Threat analytics notification rule?',
    scenario: 'A rule named "Ransomware-Updates" is rejected and has no recipient. What source-supported corrections are required?',
    options: [['a','Use an English letters/numbers-only name such as RansomwareUpdates, add at least one recipient, test, review, and create the rule.'],['b','Use spaces and create the rule without recipients.'],['c','Move the rule to the Actions tab.']], correct: 'a',
    create: 'Draft a Threat analytics rule review checklist: compliant name, enabled state, report type/tag scope, recipient test, reviewer, and future ownership.'
  }
];
const dimension = { acquisition: 'recognition', comprehension: 'comprehension', consolidation: 'recall', application: 'application', creation: 'synthesis' };
function activity(fact, architecture, index) {
  const base = { id: `ops-auto-01-${architecture}-${fact.id}-${index}`, conceptIds: [fact.id], architecture, sourceRefs: ref(fact.sourceId, fact.locator), provenance: 'source_grounded', options: [], feedback: '' };
  const selfReview = { method: 'rubric_self_review', targets: [{ conceptId: fact.id, dimension: dimension[architecture], weight: 1 }], correctOptionIds: [], acceptedAnswers: [], correctOrder: [], criteria: [{ id: 'source-grounded-procedure', description: 'Names the correct product boundary, configuration or evidence step, and an applicable limitation.', weight: 1, expected: fact.statement }] };
  if (architecture === 'acquisition') return { ...base, format: 'glance', prompt: `Notification micro-fact ${index + 1}/${fact.glances.length}`, content: [fact.glances[index]], estimatedSeconds: 2, effort: 1, assessment: null };
  if (architecture === 'comprehension') return { ...base, format: 'explanation', prompt: fact.explain, content: ['Connect the operational goal, portal/configuration boundary, and least-privilege constraint.'], estimatedSeconds: 30, effort: 1, assessment: selfReview };
  if (architecture === 'consolidation') return { ...base, format: 'open_response', prompt: fact.recall, content: ['Retrieve the procedure from memory. Reveal the source-grounded criteria after answering if needed.'], estimatedSeconds: 30, effort: 1, assessment: selfReview };
  if (architecture === 'application') return { ...base, format: 'scenario_choice', prompt: fact.scenario, content: ['Choose the safest source-supported next action. Feedback explains the operational boundary after submission.'], options: fact.options.map(([id, text]) => ({ id, text })), estimatedSeconds: 45, effort: 1, assessment: { method: 'objective', targets: [{ conceptId: fact.id, dimension: 'application', weight: 1 }], correctOptionIds: [fact.correct], acceptedAnswers: [], correctOrder: [], criteria: [{ id: 'scenario-decision', description: 'Selects the source-supported operational action.', weight: 1, expected: fact.statement }] }, feedback: fact.statement };
  return { ...base, format: 'design_challenge', prompt: fact.create, content: ['Build a synthetic artifact. Compare it with the hidden source-grounded criteria after submitting or explicitly revealing them.'], estimatedSeconds: 60, effort: 1, assessment: selfReview };
}
// The objective scenario is optional evidence. This separate walkthrough is
// instructional and is deliberately available in Self-directed mode, so a
// learner never needs to take an assessment to encounter operational cases.
function scenarioWalkthrough(fact) {
  const expected = fact.options.find(([id]) => id === fact.correct)?.[1] || fact.statement;
  return {
    id: `ops-auto-01-application-${fact.id}-walkthrough`, conceptIds: [fact.id], architecture: 'application', format: 'explanation',
    prompt: `Scenario walkthrough: ${fact.scenario}`,
    content: [`Recommended decision: ${expected}`, `Why: ${fact.statement}`], options: [], estimatedSeconds: 30, effort: 1,
    sourceRefs: ref(fact.sourceId, fact.locator), provenance: 'source_grounded', assessment: null,
    feedback: 'This walkthrough is instructional exposure, not verified application mastery.'
  };
}
const concepts = facts.map((fact) => ({ id: fact.id, revision: '0.1.0', statement: fact.statement, type: 'procedure', topicIds: ['ops-auto-01-notifications'], weight: 1, applicableModes: modes, sourceRefs: ref(fact.sourceId, fact.locator), provenance: 'source_grounded', aliases: [] }));
const sources = [
  { id: 'A01', title: 'SC-200 study guide', reference: 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/sc-200', origin: 'public', revision: '2027-01-19', rightsNote: 'Objective source and version locator.' },
  { id: 'B-XDR-INCIDENT-NOTIFY', title: 'Get incident notifications by email', reference: 'https://learn.microsoft.com/en-us/defender-xdr/m365d-notifications-incidents', origin: 'public', revision: '2026-12-05', rightsNote: 'Original paraphrases; source checked 2026-12-22.' },
  { id: 'B-XDR-ALERT-NOTIFY', title: 'Configure email alert notifications', reference: 'https://learn.microsoft.com/en-us/defender-xdr/configure-email-notifications', origin: 'public', revision: '2026-12-05', rightsNote: 'Original paraphrases; source checked 2026-12-22.' },
  { id: 'B-XDR-ACTION-NOTIFY', title: 'Get email notifications for response actions', reference: 'https://learn.microsoft.com/en-us/defender-xdr/m365d-response-actions-notifications', origin: 'public', revision: '2026-12-05', rightsNote: 'Original paraphrases; source checked 2026-12-22.' },
  { id: 'B-XDR-THREAT-ANALYTICS-NOTIFY', title: 'Get email notifications for Threat analytics updates', reference: 'https://learn.microsoft.com/en-us/defender-xdr/m365d-threat-analytics-notifications', origin: 'public', revision: '2026-12-05', rightsNote: 'Original paraphrases; source checked 2026-12-22.' }
];
const pkg = { schemaVersion: '1.0', packageId: 'sc200-2027-ops-auto-01-depth', revision: '0.2.0', title: 'SC-200 OPS-AUTO-01 atomic depth', description: 'Official-source atomic-fact dossier for Defender XDR incident, response-action, and Threat analytics notification configuration.', syntheticDemo: false, sources, topics: [{ id: 'ops-auto-01-notifications', title: 'Defender XDR notification configuration', parentId: null, weight: 1 }], concepts, relationships: concepts.slice(1).map((concept, index) => ({ from: concepts[index].id, to: concept.id, kind: 'related', strength: 0.8, explanation: 'Notification configuration combines permissions, rule type, scope, delivery, and change control.' })), activities: facts.flatMap((fact) => modes.flatMap((architecture) => architecture === 'acquisition' ? fact.glances.map((_, index) => activity(fact, architecture, index)) : architecture === 'application' ? [scenarioWalkthrough(fact), activity(fact, architecture, 0)] : [activity(fact, architecture, 0)])), coverage: [{ id: 'OPS-AUTO-01', objective: 'Configure Defender XDR email notifications for incidents, actions, and threat intelligence', status: 'mapped', conceptIds: facts.map((fact) => fact.id), sourceRef: { sourceId: 'A01', locator: 'Configure email notifications in Microsoft Defender XDR, including incidents, actions, and Threat intelligence' }, notes: 'Source-semantic review complete for in-app incident, response-action, and Threat analytics email notification procedures. External practice remains optional and is not a completion gate.' }] };
fs.writeFileSync(path.join(root, 'curriculum', 'batches', 'sc200-2027-ops-auto-01-depth.v0.1.0.json'), `${JSON.stringify(pkg, null, 2)}\n`);
const dossier = { objectiveId: 'OPS-AUTO-01', examBlueprint: { url: sources[0].reference, version: 'Skills measured as of January 19, 2027', checkedAt: '2026-12-22' }, status: 'source_semantic_review_complete', completedScope: ['Defender XDR incident notification rules', 'Defender XDR response-action notification rules', 'Defender XDR Threat analytics report-update notification rules', 'permissions and RBAC device-group boundaries', 'portal navigation', 'recipient testing', 'delivery troubleshooting', 'rule deletion/change boundary', 'product and rule-type distinctions'], explicitGaps: [], completionBoundary: 'This is a source-semantic in-app completion for OPS-AUTO-01 only. It is not a certification or practical-skills claim; optional external practice remains separate.', atomicFacts: facts.map((fact) => ({ id: fact.id, statement: fact.statement, source: { sourceId: fact.sourceId, locator: fact.locator }, activities: modes.map((architecture) => ({ architecture, activityIds: architecture === 'acquisition' ? fact.glances.map((_, index) => `ops-auto-01-${architecture}-${fact.id}-${index}`) : architecture === 'application' ? [`ops-auto-01-${architecture}-${fact.id}-walkthrough`, `ops-auto-01-${architecture}-${fact.id}-0`] : [`ops-auto-01-${architecture}-${fact.id}-0`] })), validation: 'Application scenario is optional objective evidence; the source-grounded walkthrough and Glance exposure never require it.' })) };
fs.mkdirSync(path.join(root, 'curriculum', 'reviews'), { recursive: true });
fs.writeFileSync(path.join(root, 'curriculum', 'reviews', 'sc200-2027-OPS-AUTO-01-atomic-fact-dossier.v0.1.0.json'), `${JSON.stringify(dossier, null, 2)}\n`);
console.log(`Wrote ${concepts.length} OPS-AUTO-01 atomic facts and ${pkg.activities.length} architecture-specific activities.`);
