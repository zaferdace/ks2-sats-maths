import { ChartColumn, BookOpen, Settings, Users } from 'lucide-react';
import { Suspense, useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { FamilyEntry } from './family/FamilyEntry';
import { SyncBadge } from './family/SyncBadge';
import { Device } from './family/Device';
import { useSharing } from './family/useSharing';
import { isItem } from './gen/types';
import { makePaper } from './makePaper';
import { currentMission } from './learning/mastery';
import './learning/learning.css';
import { PAPER_NAME } from './gen/catalog';
import { ParentScreen } from './screens/ParentScreen';
import { HomeScreen, type HomePanel } from './screens/HomeScreen';
import { ProfilesScreen } from './screens/ProfilesScreen';
import { ReportScreen } from './screens/ReportScreen';
import { ResultScreen } from './screens/ResultScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { TopicScreen } from './screens/TopicScreen';
import { grammarTopicView, mathsTopicView } from './screens/topicViews';
import { englishLevel } from './screens/practiceRequests';
import type { GrammarTopicId } from './english/types';
import { TestScreen } from './screens/TestScreen';
import {
  addProfile,
  removeSchoolTest,
  saveSchoolTest,
  replacedBy,
  findAttempt,
  openSession,
  removeProfile,
  renameProfile,
  replaceAttempt,
  selectProfile,
  setAccepted,
  setMethodMark,
  setSelfMark,
  startAttempt,
  type Attempt,
  type StartRequest,
  type StoreData,
} from './store/model';
import { restoreBackup } from './store/persist';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { restoredMessage } from './ui/backup';
import { dictate } from './ui/speech';
import { dismissHomeScreenTip, homeScreenTipDismissed, isAppleTouchDevice, isStandalone } from './ui/standalone';
import { useStore, type Update } from './useStore';

// Screens live in memory: no URL routing, so the home-screen app never loses its place.
type Screen =
  | { name: 'phone' }
  | { name: 'profiles' }
  | { name: 'home'; panel?: HomePanel }
  | { name: 'test'; attemptId: string }
  | { name: 'result'; attemptId: string; at: number; justFinished?: boolean; fromParent?: boolean; restore?:{scroll:number;sections:number[]}; reviewIndex?: number }
  | { name: 'report' }
  | { name: 'parent'; restore?:{scroll:number;sections:number[]} }
  | { name: 'settings' }
  | { name: 'topic'; id: GrammarTopicId }
  | { name: 'maths-topic'; id: string };

export default function App() {
  const { data, update, saveFailed } = useStore();
  // Results load from IndexedDB in a moment; until then the page stays empty.
  if (!data) return <div className="app" aria-busy="true" />;
  return (
    <ErrorBoundary backup={() => JSON.stringify(data)}>
      <Main data={data} update={update} saveFailed={saveFailed} />
    </ErrorBoundary>
  );
}

function Main({ data, update, saveFailed }: { data: StoreData; update: Update; saveFailed: boolean }) {
  const local = data.profiles.find((p) => p.id === data.currentProfileId);
  const [screen, setScreen] = useState<Screen>(() => location.hash === '#parent' ? { name: 'phone' } : { name: local ? 'home' : 'profiles' });
  const sharing = useSharing(data, screen.name === 'test');
  const { view, account } = sharing;
  const profile = view.profiles.find(p => p.id === data.currentProfileId);
  const openPhone = () => {
    history.replaceState(null, '', location.pathname + location.search + '#parent');
    setScreen({ name: 'phone' });
  };
  // A message for the screen it was raised on; it goes away when the screen changes.
  const [notice, setNotice] = useState<{ text: string; on: Screen } | null>(null);
  const [homeScreenTip, setHomeScreenTip] = useState(() => isAppleTouchDevice() && !isStandalone() && !homeScreenTipDismissed());

  // A layout effect, so it runs before a new screen's own effects (e.g. the test screen bringing the
  // answer box into view) rather than undoing them.
  useLayoutEffect(() => {
    if(screen.name==='parent'&&screen.restore){
      const groups=document.querySelectorAll<HTMLDetailsElement>('.parent-page details');
      for(const i of screen.restore.sections)if(groups[i])groups[i].open=true;
      window.scrollTo(0,screen.restore.scroll);
    } else if (screen.name === 'result' && screen.reviewIndex !== undefined) {
      document.getElementById(`review-${screen.reviewIndex}`)?.scrollIntoView({ block: 'center' });
    } else window.scrollTo(0, 0);
  }, [screen]);

  const editAttempt = useCallback(
    (id: string) => (fn: (a: Attempt) => Attempt) =>
      update((d) => {
        const a = findAttempt(d, id);
        return a ? replaceAttempt(d, fn(a)) : d;
      }),
    [update],
  );

  // One stable editor per open test, so the test screen's timers are not reset on every render.
  const testId = screen.name === 'test' ? screen.attemptId : null;
  const editTest = useMemo(() => (testId ? editAttempt(testId) : null), [editAttempt, testId]);

  const goHome = useCallback(() => setScreen({ name: 'home' }), []);

  // Opens a test. A spelling test reads its word straight away: this runs inside the tap that
  // opened it, and iPadOS only lets a page speak in response to a tap.
  const openTest = (attempt: Attempt) => {
    if (attempt.timeLimitMs && attempt.timeMs.some(Boolean) && !attempt.completedAt) editAttempt(attempt.id)(a=>({...a,paused:true}));
    const q = attempt.questions[Math.min(attempt.current, attempt.questions.length - 1)];
    const speak = q && isItem(q) ? q.body.find((b) => b.b === 'speak') : undefined;
    if (speak?.b === 'speak' && openSession(attempt)) dictate(speak.word, speak.sentence);
    setScreen({ name: 'test', attemptId: attempt.id });
  };

  const [replacement, setReplacement] = useState<StartRequest | null>(null);
  const startPaper = (request: StartRequest) => {
    if (!profile) return;
    if(request.path){
      const existing=data.attempts.find(a=>a.profileId===profile.id&&a.path?.mode===request.path?.mode&&a.path?.skill===request.path?.skill&&a.paper===request.paper&&a.completedAt===null&&!a.abandonedAt);
      if(existing)openTest(existing);else begin(request);
      return;
    }
    if (request.detective) return begin(request);
    if (request.mission) {
      const existing = currentMission(view.attempts.filter(a => a.profileId === profile.id));
      if (!existing) begin(request);
      else if (existing.completedAt === null) openTest(existing);
      else setScreen({ name: 'result', attemptId: existing.id, at: existing.completedAt });
      return;
    }
    if (replacedBy(data, profile.id, request.paper, request.mode, request.mock)) {
      setReplacement(request);
      return;
    }
    begin(request);
  };

  const begin = (request: StartRequest) => {
    if (!profile) return;
    const now = Date.now();
    const attempt = makePaper(profile.id, view.attempts.filter((a) => a.profileId === profile.id), request, now);
    if (!attempt) {
      setNotice({ text: 'There are not enough questions for that yet. Try another topic or level.', on: screen });
      return;
    }
    update((d) => startAttempt(d, attempt, now));
    openTest(attempt);
  };

  const backup = () => JSON.stringify(data);

  const device = (open?: () => void) => <Device key={local?.id ?? 'new'} profile={local} sharing={sharing} open={open}
    count={data.attempts.filter(a => a.profileId === local?.id && a.markedAt.some(t => t != null)).length
      + (data.schoolTests ?? []).filter(t => t.profileId === local?.id).length}
    onConnect={p => update(d => local ? renameProfile(d, p.id, p.name) : addProfile(d, p.name, p.createdAt, p.id))} />;

  let body;
  if (screen.name === 'phone') {
    body = <Suspense fallback={<p role="status">Opening parent report…</p>}>
      <FamilyEntry canRefresh={!data.profiles.length && !sharing.devices.length && !saveFailed} linked={!!sharing.devices.length} close={() => {
        if (location.hash === '#parent') history.replaceState(null, '', location.pathname + location.search);
        setScreen(profile ? { name: 'home' } : { name: 'profiles' });
      }}>
        {device()}
      </FamilyEntry>
    </Suspense>;
  } else if (!profile || screen.name === 'profiles') {
    body = (
      <ProfilesScreen
        linked={sharing.devices.map(d => d.profile)}
        data={data}
        onSelect={(id) => {
          update((d) => selectProfile(d, id));
          setScreen({ name: 'home' });
        }}
        onCreate={(name) => {
          update((d) => addProfile(d, name, Date.now()));
          setScreen({ name: 'home' });
        }}
        onRename={(id, name) => update((d) => renameProfile(d, id, name))}
        onRemove={(id) => update((d) => removeProfile(d, id))}
        onRestore={(incoming) => {
          update((d) => restoreBackup(d, incoming));
          setScreen({ name: 'home' });
          return restoredMessage(incoming);
        }}
      />
    );
  } else if (screen.name === 'test') {
    const attempt = findAttempt(data, screen.attemptId);
    body =
      attempt && editTest ? (
      <TestScreen
        history={view.attempts.filter(a=>a.profileId===profile.id)}
        key={attempt.id}
        attempt={attempt}
        edit={editTest}
        onFinished={(at) => setScreen({ name: 'result', attemptId: attempt.id, at, justFinished: true })}
        onExit={goHome}
      />
    ) : null;
  } else if (screen.name === 'result') {
    const attempt = findAttempt(view, screen.attemptId);
    const editable = findAttempt(data, screen.attemptId)?.profileId === profile.id;
    const backToReport = () => setScreen(screen.fromParent ? { name: 'parent',restore:screen.restore } : { name: 'report' });
    body = attempt ? (
      <ResultScreen key={attempt.id+screen.at} history={view.attempts.filter(a=>a.profileId===profile.id)}
        attempt={attempt}
        at={screen.at}
        justFinished={screen.justFinished === true}
        onHome={editable ? goHome : backToReport}
        onReport={backToReport}
        fromParent={screen.fromParent}
        reviewIndex={screen.reviewIndex}
        onContinue={editable ? () => openTest(attempt) : undefined}
        onSelfMark={editable ? (index, marks) => editAttempt(attempt.id)((a) => setSelfMark(a, index, marks)) : undefined}
        onMethodMark={editable ? (index, award) => editAttempt(attempt.id)((a) => setMethodMark(a, index, award)) : undefined}
        onReflect={editable?(index,v)=>editAttempt(attempt.id)(a=>({...a,reflections:{...a.reflections,[index]:v}})):undefined}
        onTogether={editable ? () => editAttempt(attempt.id)(a=>({...a,together:!a.together,togetherAt:Date.now()})) : undefined}
        onAccept={editable ? (index, accepted) => editAttempt(attempt.id)((a) => setAccepted(a, index, accepted)) : undefined}
        onPractise={startPaper}
      />
    ) : null;
  } else if (screen.name === 'parent') {
    body = (
      <ParentScreen
        profile={profile}
        attempts={view.attempts.filter((a) => a.profileId === profile.id)}
        onBack={() => setScreen({ name: 'report' })}
        onOpen={(attemptId, at, reviewIndex) => setScreen({ name: 'result', attemptId, at, reviewIndex, fromParent: true, restore:{scroll:window.scrollY, sections:Array.from(document.querySelectorAll<HTMLDetailsElement>('.parent-page details')).flatMap((el,i)=>el.open?[i]:[])} })}
        onSave={(targets) => update((d) => ({
          ...d,
          profiles: d.profiles.map((p) => p.id === profile.id ? { ...p, targets, targetsUpdatedAt: Date.now() } : p),
        }))}
      >
        {device(openPhone)}
      </ParentScreen>
    );
  } else if (screen.name === 'report') {
    body = (
      <ReportScreen
        data={view}
        localTests={data.schoolTests ?? []}
        sync={account?.failed ? 'Sync paused · showing local results' : account?.report ? 'All linked devices' : undefined}
        profile={profile}
        onBack={goHome}
        onPractise={startPaper}
        onOpenResult={(attemptId, at,reviewIndex?:number) => setScreen({ name: 'result', attemptId, at, reviewIndex })}
        onParent={() => setScreen({ name: 'parent' })}
        onSaveSchoolTest={(test) => update((d) => saveSchoolTest(d, test))}
        onRemoveSchoolTest={(id) => update((d) => removeSchoolTest(d, id))}
      />
    );
  } else if (screen.name === 'settings') {
    body = <SettingsScreen data={data} update={update} onBack={goHome} />;
  } else if (screen.name === 'topic') {
    body = <TopicScreen topic={grammarTopicView(screen.id, englishLevel())} onBack={() => setScreen({ name: 'home', panel: 'topics' })} onPractise={startPaper} />;
  } else if (screen.name === 'maths-topic') {
    body = <TopicScreen topic={mathsTopicView(screen.id)} onBack={() => setScreen({ name: 'home', panel: 'topics' })} onPractise={startPaper} />;
  } else {
    body = (
      <HomeScreen
        data={view}
        profile={profile}
        onStart={startPaper}
        onContinue={(attemptId) => {
          const attempt = findAttempt(data, attemptId);
          if (attempt) openTest(attempt);
        }}
        onOpenResult={(attemptId, at,reviewIndex?:number) => setScreen({ name: 'result', attemptId, at, reviewIndex })}
        onReport={() => setScreen({ name: 'report' })}
        panel={screen.panel ?? 'today'}
        onPanel={(panel) => setScreen({ name: 'home', panel })}
        onTopic={(id) => setScreen({ name: 'topic', id })}
        onMathsTopic={(id) => setScreen({ name: 'maths-topic', id })}
      />
    );
  }

  const onStartScreen = (!profile && screen.name !== 'phone') || screen.name === 'home' || screen.name === 'profiles';

  const tab = screen.name === 'home' ? screen.panel ?? 'today'
    : screen.name === 'topic' || screen.name === 'maths-topic' ? 'topics'
    : screen.name === 'report' || screen.name === 'result' && !screen.fromParent ? 'results' : null;
  const blue = screen.name === 'phone' || screen.name === 'parent' || profile && (tab || screen.name === 'test');
  return (
    <div className={blue ? 'app blue-studio' : 'app'}>
      {screen.name !== 'test' && <header className="studio-mast">
        <span className="studio-wordmark"><BookOpen aria-hidden /> SATs Studio</span>
        {profile && tab && <nav className="blue-tabs" aria-label="Main">
          {(['today','topics','papers','results'] as const).map(id=><button key={id} type="button"
            aria-current={tab===id?'page':undefined}
            aria-label={id==='today'?'Home page':undefined}
            onClick={()=>setScreen(id==='results'?{name:'report'}:{name:'home',panel:id})}>
            {{today:'Home',topics:'Topics',papers:'Papers',results:'Results'}[id]}
          </button>)}
        </nav>}
        {sharing.syncState && profile && (screen.name === 'home' || screen.name === 'result') &&
          <SyncBadge state={sharing.syncState} retry={sharing.retry} />}
        {screen.name !== 'phone' && <button className="family-entry" type="button" onClick={openPhone}><Users aria-hidden />Family Hub</button>}
        {profile && screen.name !== 'profiles' && screen.name !== 'phone' && <nav aria-label="Studio">
          {!tab && screen.name !== 'report' && screen.name !== 'parent' && <button type="button" onClick={() => setScreen({ name: 'report' })}><ChartColumn aria-hidden /> My progress</button>}
          {screen.name !== 'settings' && <button type="button" aria-label="Settings" title="Settings" onClick={() => setScreen({ name: 'settings' })}><Settings aria-hidden /></button>}
          <button className="studio-avatar" type="button" aria-label="Switch" title="Switch profile" onClick={() => {
            update((d) => selectProfile(d, null));
            setScreen({ name: 'profiles' });
          }}>{[...profile.name][0]?.toUpperCase()}</button>
        </nav>}
      </header>}
      {homeScreenTip && onStartScreen && (
        <div className="banner page tip" role="note">
          <span>
            Add this app to the Home Screen: tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. Safari can
            delete the results of a website that isn't opened for a week; the Home Screen app keeps them.
          </span>
          <button
            type="button"
            className="btn"
            onClick={() => {
              dismissHomeScreenTip();
              setHomeScreenTip(false);
            }}
          >
            OK
          </button>
        </div>
      )}
      {notice?.on === screen && (
        <div className="banner page" role="status">
          {notice.text}
        </div>
      )}
      {saveFailed && (
        <div className="banner page">
          This iPad refused to save the latest answers (storage may be full). Open Settings and save a backup.
        </div>
      )}
      <ErrorBoundary resetKey={screen} onHome={goHome} backup={backup}>
        {body ?? (
          <div className="page">
            <p>That paper could not be found.</p>
            <button type="button" className="btn" onClick={goHome}>
              Home
            </button>
          </div>
        )}
      </ErrorBoundary>
      {replacement && (
        <div className="backdrop" role="dialog" aria-modal="true" aria-labelledby="new-title">
          <div className="modal">
            <h2 id="new-title">Start a new {replacement.mode === 'practice' ? 'practice' : PAPER_NAME[replacement.paper].toLowerCase() + ' paper'}?</h2>
            <p>You won’t be able to resume the current {replacement.mode === 'practice' ? 'practice' : 'paper'}. Your marked results will stay in the report.</p>
            <div className="row">
              <button type="button" className="btn grow" onClick={() => setReplacement(null)}>Cancel</button>
              <button type="button" className="btn btn-primary grow" onClick={() => {
                setReplacement(null);
                begin(replacement);
              }}>
                {replacement.mode === 'practice' ? 'Start practice' : 'Start new paper'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
