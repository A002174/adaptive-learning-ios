import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import seedJson from './fixtures/networking-demo.json';
import sc200Json from './curriculum/packages/sc200-2027-mobile-course.v0.1.0.json';
import { activityFingerprint, chooseNext, coverageMatrix, freshState, isRetainedAttempt, personalRouteProgress, radar, recordEvent, upgradeLearnerHistory } from './src/domain/engine';
import { evaluateObjective } from './src/domain/assessment';
import { loadLearner, loadPackage, loadPackageById, saveLearner, savePackage } from './src/data/store';
import { ARCHITECTURES, Architecture, Activity, LearnerState, LearningEvent, LearningPackage } from './src/domain/types';
import { validatePackage } from './src/domain/validation';
import { Radar } from './src/components/Radar';

type Tab = 'Learn' | 'Explore' | 'Progress' | 'Library';
const seed = seedJson as unknown as LearningPackage;
const sc200Course = sc200Json as unknown as LearningPackage;
const labels: Record<Architecture, string> = { acquisition: 'Acquire', comprehension: 'Understand', consolidation: 'Recall', application: 'Apply', creation: 'Create' };
const revisionParts = (revision: string) => revision.match(/\d+/g)?.map(Number) || [0];
const newerRevision = (candidate: string, existing: string) => {
  const a = revisionParts(candidate); const b = revisionParts(existing);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) { if ((a[index] || 0) !== (b[index] || 0)) return (a[index] || 0) > (b[index] || 0); }
  return false;
};

function assessmentGuidance(activity: Activity) {
  const assessment = activity.assessment;
  if (!assessment) return '';
  const criteria = assessment.criteria as { description?: string; expected?: string }[];
  const optionAnswers = assessment.correctOptionIds.map((id) => activity.options.find((option) => option.id === id)?.text).filter(Boolean);
  const accepted = assessment.acceptedAnswers;
  const expected = [...optionAnswers, ...accepted, ...criteria.map((item) => item.expected || item.description).filter(Boolean)];
  return expected.length ? `Expected answer or criteria: ${expected.join(' · ')}` : activity.feedback;
}

function eventFor(activity: Activity, type: LearningEvent['type'], extras: Partial<LearningEvent> = {}): LearningEvent {
  return { id: `${activity.id}:${type}:${Date.now()}`, activityId: activity.id, conceptIds: activity.conceptIds, architecture: activity.architecture, activityFingerprint: activityFingerprint(activity), validForCurrentRevision: true, type, timestamp: new Date().toISOString(), ...extras };
}

export default function App() {
  const [tab, setTab] = useState<Tab>('Learn');
  const [pkg, setPkg] = useState<LearningPackage>(seed);
  const [learner, setLearner] = useState<LearnerState>(freshState());
  const [ready, setReady] = useState(false);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const [showGuidance, setShowGuidance] = useState(false);

  useEffect(() => {
    const saved = loadPackage();
    const bundledUpgrade = saved?.packageId === sc200Course.packageId && newerRevision(sc200Course.revision, saved.revision) ? sc200Course : null;
    const active = bundledUpgrade || saved || seed;
    const restored = bundledUpgrade && saved ? upgradeLearnerHistory(saved, bundledUpgrade, loadLearner(saved.packageId)) : loadLearner(active.packageId);
    if (!saved || bundledUpgrade) { savePackage(active); saveLearner(active.packageId, restored); }
    setPkg(active);
    setLearner(restored);
    if (bundledUpgrade) setFeedback('A newer local curriculum revision was applied. Your history remains; obsolete verified evidence is preserved as history but does not count for changed questions.');
    setReady(true);
  }, []);

  const next = useMemo(() => chooseNext(pkg, learner), [pkg, learner]);
  const activity = pkg.activities.find((item) => item.id === (learner.currentActivityId || next.activityId));
  const updateLearner = (nextState: LearnerState) => { setLearner(nextState); saveLearner(pkg.packageId, nextState); };
  const setSetting = <K extends keyof LearnerState['settings']>(key: K, value: LearnerState['settings'][K]) => {
    const nextState = { ...learner, settings: { ...learner.settings, [key]: value }, currentActivityId: undefined };
    updateLearner(nextState);
    setAnswer(''); setFeedback(''); setShowGuidance(false);
  };
  const selectArchitecture = (architecture: Architecture) => {
    updateLearner({ ...learner, settings: { ...learner.settings, architecture }, currentActivityId: undefined });
    setAnswer(''); setShowGuidance(false);
    setFeedback('Route switched. Your time and effort controls were not changed.');
  };
  const finish = (type: LearningEvent['type'], extras: Partial<LearningEvent> = {}) => {
    if (!activity) return;
    const state = recordEvent(learner, eventFor(activity, type, extras));
    updateLearner({ ...state, currentActivityId: undefined });
    setAnswer(''); setShowGuidance(false);
  };
  const checkAnswer = (value: string) => {
    if (!activity?.assessment) { finish('exposure'); return; }
    const assessment = activity.assessment;
    if (assessment.method !== 'objective') {
      finish('exposure', { answer: value });
      setFeedback(`Recorded as exposure, not verified. ${assessmentGuidance(activity)}`);
      return;
    }
    const result = evaluateObjective(activity, value);
    const correct = result.correct;
    const dimension = assessment.targets[0]?.dimension;
    const retained = correct && isRetainedAttempt(learner, activity.id);
    finish(retained ? 'retained' : 'demonstrated', { credit: correct ? 1 : 0, dimension, answer: value });
    setFeedback(`${correct ? retained ? 'Retained after a delayed successful review.' : 'Verified.' : `Not verified. Expected answer: ${result.expected || assessmentGuidance(activity)}`} ${activity.feedback}`);
  };
  const declare = (level: number) => {
    if (!activity) return;
    const exposed = recordEvent(learner, eventFor(activity, 'exposure'));
    const nextState = recordEvent(exposed, eventFor(activity, 'declared', { declaredLevel: level }));
    updateLearner({ ...nextState, currentActivityId: undefined });
    setAnswer('');
    setFeedback('Recorded as exposure and self-report. Self-reports do not raise verified coverage.');
  };
  const importPackage = (candidate: LearningPackage, message: string) => {
    const report = validatePackage(candidate);
    if (!report.valid) { Alert.alert('Import rejected', report.errors.join('\n')); return; }
    const priorPackage = loadPackageById(candidate.packageId);
    const savedHistory = loadLearner(candidate.packageId);
    const upgradedHistory = priorPackage ? upgradeLearnerHistory(priorPackage, candidate, savedHistory) : savedHistory;
    savePackage(candidate); saveLearner(candidate.packageId, upgradedHistory);
    setPkg(candidate); setLearner(upgradedHistory); setFeedback(priorPackage && priorPackage.revision !== candidate.revision ? `${message} Learner history was preserved; only verified evidence for retired or materially changed questions no longer counts toward this revision.` : message); setShowGuidance(false); setTab('Learn');
  };

  if (!ready) return <SafeAreaView style={styles.loading}><Text style={styles.loadingText}>Preparing your local learning workspace…</Text></SafeAreaView>;
  return <SafeAreaView style={styles.shell}><StatusBar style="light" />
    <View style={styles.top}><Text style={styles.brand}>ATLAS</Text><Text style={styles.subtitle}>adaptive learning · local M1</Text></View>
    <ScrollView contentContainerStyle={styles.content}>
      {tab === 'Learn' && <Learn pkg={pkg} learner={learner} activity={activity} reason={next.reason} answer={answer} setAnswer={setAnswer} feedback={feedback} setFeedback={setFeedback} showGuidance={showGuidance} setShowGuidance={setShowGuidance} setSetting={setSetting} selectArchitecture={selectArchitecture} finish={finish} checkAnswer={checkAnswer} declare={declare} />}
      {tab === 'Explore' && <Explore pkg={pkg} />}
      {tab === 'Progress' && <Progress pkg={pkg} learner={learner} />}
      {tab === 'Library' && <Library pkg={pkg} importDemo={() => importPackage(seed, 'Synthetic package activated. Its prior local progress is preserved.')} importSc200={() => importPackage(sc200Course, 'SC-200 mobile course activated. Its prior local progress is preserved. External labs are optional practice.')} />}
    </ScrollView>
    <View style={styles.nav}>{(['Learn', 'Explore', 'Progress', 'Library'] as Tab[]).map((item) => <Pressable key={item} onPress={() => setTab(item)} style={[styles.navItem, tab === item && styles.navActive]} accessibilityRole="tab" accessibilityState={{ selected: tab === item }}><Text style={[styles.navText, tab === item && styles.navTextActive]}>{item}</Text></Pressable>)}</View>
  </SafeAreaView>;
}

function Learn({ pkg, learner, activity, reason, answer, setAnswer, feedback, setFeedback, showGuidance, setShowGuidance, setSetting, selectArchitecture, finish, checkAnswer, declare }: { pkg: LearningPackage; learner: LearnerState; activity?: Activity; reason: string; answer: string; setAnswer: (v: string) => void; feedback: string; setFeedback: (v: string) => void; showGuidance: boolean; setShowGuidance: (visible: boolean) => void; setSetting: <K extends keyof LearnerState['settings']>(key: K, value: LearnerState['settings'][K]) => void; selectArchitecture: (architecture: Architecture) => void; finish: (t: LearningEvent['type'], e?: Partial<LearningEvent>) => void; checkAnswer: (v: string) => void; declare: (n: number) => void }) {
  return <View>
    <Text style={styles.eyebrow}>COMPLETE-COVERAGE LEARNING</Text><Text style={styles.h1}>{pkg.title}</Text><Text style={styles.muted}>Your architecture changes presentation and order—not what the curriculum covers.</Text>
    <Card title="Session controls"><Text style={styles.label}>Architecture</Text><View style={styles.pills}>{ARCHITECTURES.map((item) => <Pill key={item} text={labels[item]} active={learner.settings.architecture === item} onPress={() => selectArchitecture(item)} />)}</View><Text style={styles.label}>Time available</Text><View style={styles.pills}>{[30, 120, 300, 900].map((item) => <Pill key={item} text={item < 60 ? `${item}s` : `${item / 60}m`} active={learner.settings.seconds === item} onPress={() => setSetting('seconds', item)} />)}</View><Text style={styles.label}>Effort</Text><View style={styles.pills}>{[1, 2, 3, 4, 5].map((item) => <Pill key={item} text={`${item}`} active={learner.settings.effort === item} onPress={() => setSetting('effort', item)} />)}</View><Text style={styles.label}>Validation preference</Text><View style={styles.pills}><Pill text="Self-directed" active={learner.settings.validation === 'self_directed'} onPress={() => setSetting('validation', 'self_directed')} /><Pill text="Adaptive" active={learner.settings.validation === 'adaptive'} onPress={() => setSetting('validation', 'adaptive')} /><Pill text="Verified" active={learner.settings.validation === 'verified'} onPress={() => setSetting('validation', 'verified')} /></View><Text style={styles.muted}>Self-directed hides objective checks; Adaptive mixes instruction and available review; Verified prioritizes deterministic checks when a route has them.</Text></Card>
    {!activity ? <Card title="No matching item"><Text style={styles.muted}>{reason}</Text></Card> : <Card title={labels[activity.architecture]}><Text style={styles.reason}>{reason}</Text><Text style={styles.prompt}>{activity.prompt}</Text>{activity.content.map((line, i) => <Text key={i} style={styles.body}>{line}</Text>)}<Text style={styles.meta}>{activity.estimatedSeconds}s · effort {activity.effort} · {activity.provenance.replace('_', ' ')}</Text>{activity.options.map((option) => <Pressable key={option.id} style={styles.option} onPress={() => checkAnswer(option.id)} accessibilityRole="button" accessibilityLabel={`Answer: ${option.text}`}><Text style={styles.optionText}>{option.text}</Text></Pressable>)}{activity.format === 'fill_blank' && <><TextInput value={answer} onChangeText={setAnswer} placeholder="Your answer" placeholderTextColor="#70819d" autoCapitalize="characters" style={styles.input} /><Button text="Check answer" onPress={() => checkAnswer(answer)} /></>}{['open_response', 'design_challenge'].includes(activity.format) && <><TextInput value={answer} onChangeText={setAnswer} placeholder="Write your response" placeholderTextColor="#70819d" multiline style={[styles.input, styles.response]} /><Button text={activity.assessment?.method === 'objective' ? 'Check response' : 'Record self-review'} onPress={() => checkAnswer(answer)} /></>}{activity.assessment?.method && activity.assessment.method !== 'objective' && (showGuidance ? <View style={styles.guidance}><Text style={styles.label}>Expected criteria</Text><Text style={styles.body}>{assessmentGuidance(activity)}</Text></View> : <Button text="Reveal expected criteria" onPress={() => setShowGuidance(true)} />)}{!activity.assessment && !['open_response', 'design_challenge'].includes(activity.format) && <Button text="Continue" onPress={() => finish('exposure')} />}{activity.assessment?.method === 'rubric_self_review' && <View style={styles.pills}><Pill text="I understand" onPress={() => declare(4)} /><Pill text="Need review" onPress={() => declare(1)} /></View>}<Button text="Skip without penalty" onPress={() => finish('skipped')} /><View style={styles.declare}><Text style={styles.label}>Self-report only</Text><View style={styles.pills}><Pill text="New" onPress={() => declare(1)} /><Pill text="Familiar" onPress={() => declare(3)} /><Pill text="Confident" onPress={() => declare(5)} /></View></View><Text style={styles.source}>Source: {activity.sourceRefs.map((ref) => ref.locator).join(' · ')}</Text>{feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}</Card>}
  </View>;
}

function Explore({ pkg }: { pkg: LearningPackage }) { return <View><Text style={styles.eyebrow}>KNOWLEDGE GRAPH</Text><Text style={styles.h1}>Explore the material</Text><Text style={styles.muted}>Every concept remains source-linked and connected to related ideas.</Text>{pkg.topics.map((topic) => <Card key={topic.id} title={topic.title}>{pkg.concepts.filter((concept) => concept.topicIds.includes(topic.id)).map((concept) => <View key={concept.id} style={styles.concept}><Text style={styles.body}>{concept.statement}</Text><Text style={styles.source}>{concept.sourceRefs.map((ref) => ref.locator).join(' · ')}</Text></View>)}</Card>)}<Card title="Relationships"><Text style={styles.body}>{pkg.relationships.map((edge) => `${edge.from} → ${edge.to} (${edge.kind})`).join('\n')}</Text></Card></View>; }
function Progress({ pkg, learner }: { pkg: LearningPackage; learner: LearnerState }) { const stats = radar(pkg, learner); const route = personalRouteProgress(pkg, learner); const assessed = learner.events.filter((event) => event.type === 'demonstrated' && event.validForCurrentRevision !== false); return <View><Text style={styles.eyebrow}>EVIDENCE, NOT GUESSWORK</Text><Text style={styles.h1}>Progress</Text><Card title="What this evidence means"><Text style={styles.body}>Route exposure records what you encountered. Self-reports record your own confidence. Objective checks record assessed attempts. Only a correct objective check can contribute verified coverage. A correct retry after its scheduled due date is retained evidence.</Text><Text style={styles.muted}>External labs are optional practice verification and never gate mobile-course exposure.</Text></Card><Radar rows={stats} /><Card title="Personal curriculum completion"><Text style={styles.muted}>Concept exposure and unit completion are intentionally separate: a concept can span several Glance cards.</Text>{route.map((row) => <Text key={row.architecture} style={styles.body}>{labels[row.architecture]} · concepts encountered {row.exposure}% · units {row.completedUnits}/{row.totalUnits} ({row.unitExposure}%) · confidence {row.confidence}% · verified {row.verified}% · retained {row.retained}%</Text>)}</Card><Card title="Evidence ledger"><Text style={styles.body}>Assessed attempts: {assessed.length}{'\n'}Correct assessed attempts: {assessed.filter((event) => event.credit === 1).length}{'\n'}Retained checks: {learner.events.filter((event) => event.type === 'retained' && event.validForCurrentRevision !== false).length}{'\n'}Exposures: {learner.events.filter((event) => event.type === 'exposure').length}{'\n'}Self-reports: {learner.events.filter((event) => event.type === 'declared').length}{'\n'}Historical evidence retired by an update: {learner.events.filter((event) => event.validForCurrentRevision === false).length}{'\n'}Skipped: {learner.events.filter((event) => event.type === 'skipped').length}</Text><Text style={styles.muted}>Unassessed is unknown—not zero knowledge. A repeated answer does not compound verified coverage.</Text></Card></View>; }
function Library({ pkg, importDemo, importSc200 }: { pkg: LearningPackage; importDemo: () => void; importSc200: () => void }) { const report = validatePackage(pkg); const matrix = coverageMatrix(pkg); const isSc200 = pkg.packageId === sc200Course.packageId; const partialObjectives = pkg.coverage.filter((item) => item.status !== 'mapped').length; return <View><Text style={styles.eyebrow}>PORTABLE CONTENT</Text><Text style={styles.h1}>Library</Text><Card title={pkg.title}><Text style={styles.body}>{pkg.description}</Text><Text style={styles.meta}>Revision {pkg.revision} · {pkg.activities.length} activities · {pkg.concepts.length} concepts</Text><Text style={styles.source}>{isSc200 ? 'Active: SC-200 mobile curriculum. External labs are optional practice verification.' : 'Active: synthetic demo package.'}</Text></Card><Card title="Architecture route coverage"><Text style={styles.muted}>This reports in-app route coverage, not a certification guarantee or a completed source-semantic review.</Text>{matrix.map((row) => <Text key={row.architecture} style={styles.body}>{labels[row.architecture]}: {row.covered.length}/{row.total} concepts{row.missing.length ? ` · gap: ${row.missing.join(', ')}` : ' · route coverage present'}</Text>)}</Card><Card title="Available on this device"><Text style={styles.muted}>Course histories are scoped to each package and remain local when you switch.</Text>{!isSc200 && <Button text="Activate SC-200 mobile course" onPress={importSc200} />}{isSc200 && <Text style={styles.feedback}>SC-200 mobile course is active.</Text>}<Button text="Activate synthetic demo" onPress={importDemo} /></Card><Card title="Package validation"><Text style={styles.body}>{report.valid ? 'Passes strict portable-package structure and local semantic-reference checks.' : report.errors.join('\n')}</Text><Text style={styles.muted}>{partialObjectives ? `${partialObjectives} objective mappings remain source-semantic partial; route presence is not a completeness claim.` : 'No objective mapping is marked source-semantic partial.'}</Text>{report.warnings.length ? <Text style={styles.muted}>{report.warnings.join('\n')}</Text> : null}</Card></View>; }
function Card({ title, children }: { title: string; children: React.ReactNode }) { return <View style={styles.card}><Text style={styles.cardTitle}>{title}</Text>{children}</View>; }
function Pill({ text, active, onPress }: { text: string; active?: boolean; onPress: () => void }) { return <Pressable style={[styles.pill, active && styles.pillActive]} onPress={onPress}><Text style={[styles.pillText, active && styles.pillTextActive]}>{text}</Text></Pressable>; }
function Button({ text, onPress }: { text: string; onPress: () => void }) { return <Pressable style={styles.button} onPress={onPress}><Text style={styles.buttonText}>{text}</Text></Pressable>; }

const styles = StyleSheet.create({ shell: { flex: 1, backgroundColor: '#0b1020' }, loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0b1020' }, loadingText: { color: '#dce7ff' }, top: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 12, borderBottomWidth: 1, borderColor: '#24304c' }, brand: { color: '#91eddb', fontSize: 18, fontWeight: '800', letterSpacing: 3 }, subtitle: { color: '#8ea0bd', fontSize: 12, marginTop: 2 }, content: { padding: 18, paddingBottom: 100 }, eyebrow: { color: '#6ee7d7', fontSize: 11, letterSpacing: 1.5, fontWeight: '800', marginBottom: 8 }, h1: { color: '#f2f6ff', fontSize: 28, fontWeight: '800', marginBottom: 8 }, muted: { color: '#9aacc8', fontSize: 14, lineHeight: 20 }, card: { backgroundColor: '#131d34', borderColor: '#263958', borderWidth: 1, borderRadius: 16, padding: 16, marginTop: 14 }, cardTitle: { color: '#f2f6ff', fontWeight: '800', fontSize: 17, marginBottom: 12 }, label: { color: '#b8c7df', fontSize: 12, fontWeight: '700', marginTop: 8, marginBottom: 6 }, pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, pill: { borderColor: '#39516f', borderWidth: 1, borderRadius: 99, paddingVertical: 7, paddingHorizontal: 11 }, pillActive: { backgroundColor: '#6ee7d7', borderColor: '#6ee7d7' }, pillText: { color: '#c8d6ed', fontSize: 12, fontWeight: '700' }, pillTextActive: { color: '#09201f' }, reason: { color: '#9cc8ff', fontSize: 13, marginBottom: 14 }, prompt: { color: '#f6f8fd', fontSize: 21, lineHeight: 28, fontWeight: '700', marginBottom: 12 }, body: { color: '#d4deed', fontSize: 15, lineHeight: 22, marginBottom: 10 }, meta: { color: '#8ea0bd', fontSize: 12, marginTop: 8 }, option: { borderWidth: 1, borderColor: '#3b5577', borderRadius: 11, padding: 12, marginTop: 8 }, optionText: { color: '#e9f0ff', fontSize: 15 }, input: { color: '#f2f6ff', borderColor: '#3b5577', borderWidth: 1, borderRadius: 10, padding: 12, marginTop: 10, fontSize: 15 }, response: { minHeight: 100, textAlignVertical: 'top' }, button: { alignItems: 'center', backgroundColor: '#6ee7d7', borderRadius: 10, padding: 13, marginTop: 12 }, buttonText: { color: '#08211f', fontWeight: '800' }, guidance: { borderTopColor: '#283d5b', borderTopWidth: 1, marginTop: 16, paddingTop: 8 }, declare: { borderTopColor: '#283d5b', borderTopWidth: 1, marginTop: 16, paddingTop: 8 }, source: { color: '#8197ba', fontSize: 12, marginTop: 14, lineHeight: 17 }, feedback: { color: '#91eddb', fontSize: 14, fontWeight: '700', marginTop: 12, lineHeight: 20 }, concept: { borderTopWidth: 1, borderColor: '#263958', paddingTop: 10, marginTop: 6 }, nav: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', backgroundColor: '#101a2e', borderTopWidth: 1, borderColor: '#263958', paddingBottom: 10, paddingTop: 8 }, navItem: { flex: 1, alignItems: 'center', paddingVertical: 6 }, navActive: { borderTopWidth: 2, borderColor: '#6ee7d7' }, navText: { color: '#8197ba', fontSize: 11, fontWeight: '700' }, navTextActive: { color: '#6ee7d7' } });
