import { ChartColumn, Sailboat, Settings } from 'lucide-react';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { buildGpsPaper, buildGpsPractice } from './english/gps/paper';
import { englishHistory } from './english/history';
import { buildReading } from './english/reading';
import { buildSpellingTest } from './english/spelling';
import { maxMarks } from './answer/answer';
import { MOCK_MINUTES } from './gen/exam';
import { generatePaper } from './gen/paper';
import { buildMathsPractice } from './gen/practice';
import { seenReasoningItems } from './gen/reasoning/bank';
import { generateReasoningPaper } from './gen/reasoning/paper';
import { isItem, SUBJECT_OF, type AnyQuestion } from './gen/types';
import { newPaperCode } from './gen/rng';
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
  createAttempt,
  findAttempt,
  openSession,
  removeProfile,
  renameProfile,
  replaceAttempt,
  selectProfile,
  setAccepted,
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
  | { name: 'profiles' }
  | { name: 'home'; panel?: HomePanel }
  | { name: 'test'; attemptId: string }
  | { name: 'result'; attemptId: string; at: number; justFinished?: boolean }
  | { name: 'report' }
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
  const profile = data.profiles.find((p) => p.id === data.currentProfileId);
  const [screen, setScreen] = useState<Screen>(() => ({ name: profile ? 'home' : 'profiles' }) as Screen);
  // A message for the screen it was raised on; it goes away when the screen changes.
  const [notice, setNotice] = useState<{ text: string; on: Screen } | null>(null);
  const [homeScreenTip, setHomeScreenTip] = useState(() => isAppleTouchDevice() && !isStandalone() && !homeScreenTipDismissed());

  // A layout effect, so it runs before a new screen's own effects (e.g. the test screen bringing the
  // answer box into view) rather than undoing them.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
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
    const q = attempt.questions[Math.min(attempt.current, attempt.questions.length - 1)];
    const speak = q && isItem(q) ? q.body.find((b) => b.b === 'speak') : undefined;
    if (speak?.b === 'speak' && openSession(attempt)) dictate(speak.word, speak.sentence);
    setScreen({ name: 'test', attemptId: attempt.id });
  };

  const startPaper = (request: StartRequest) => {
    if (!profile) return;
    const { paper, mode, size, types, groups, topic, mock, grammarTopic } = request;
    // A mock is the real test: mixed levels (easy to hard) and its full length.
    const level = mock ? 'mixed' : (request.level ?? 'mixed');
    const code = newPaperCode();
    // English papers avoid what this pupil has already seen and bring back mistakes.
    const history = () => englishHistory(data.attempts.filter((a) => a.profileId === profile.id));
    let questions: AnyQuestion[];
    switch (paper) {
      case 'arithmetic':
        questions = types ? buildMathsPractice(code, 'arithmetic', types) : generatePaper(code, { mock });
        break;
      case 'reasoning':
        {
          const seen = seenReasoningItems(data.attempts.filter((a) => a.profileId === profile.id));
          questions = types ? buildMathsPractice(code, 'reasoning', types, undefined, seen) : generateReasoningPaper(code, { seen });
        }
        break;
      case 'gps':
        questions = types ? buildGpsPractice(code, types, level, history(), 10, grammarTopic) : buildGpsPaper(code, level, history());
        break;
      case 'spelling':
        questions = buildSpellingTest(code, level, history(), size, groups);
        break;
      case 'reading':
        questions = buildReading(code, level, history(), mock || size === 3 ? 3 : 1);
        break;
    }
    if (!questions.length) {
      setNotice({ text: 'There are not enough questions for that yet. Try another topic or level.', on: screen });
      return;
    }
    const english = SUBJECT_OF[paper] === 'english';
    const now = Date.now();
    const created = createAttempt(profile.id, mode, code, questions, now, undefined, paper, english ? level : undefined);
    // Paper 1's time goes with its marks (30 minutes for the real 40), so any mock length is fair.
    const marks = questions.reduce((sum, q) => sum + maxMarks(q), 0);
    const minutes = !mock ? undefined : paper === 'arithmetic' ? Math.round((30 * marks) / 40) : MOCK_MINUTES[paper];
    const attempt = {
      ...created,
      ...(topic && { topic }),
      ...(minutes && { timeLimitMs: minutes * 60_000 }),
    };
    update((d) => startAttempt(d, attempt, now));
    openTest(attempt);
  };

  const backup = () => JSON.stringify(data);

  let body;
  if (!profile || screen.name === 'profiles') {
    body = (
      <ProfilesScreen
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
        key={attempt.id}
        attempt={attempt}
        edit={editTest}
        onFinished={(at) => setScreen({ name: 'result', attemptId: attempt.id, at, justFinished: true })}
        onExit={goHome}
      />
    ) : null;
  } else if (screen.name === 'result') {
    const attempt = findAttempt(data, screen.attemptId);
    body = attempt ? (
      <ResultScreen
        attempt={attempt}
        at={screen.at}
        justFinished={screen.justFinished === true}
        onHome={goHome}
        onReport={() => setScreen({ name: 'report' })}
        onContinue={() => openTest(attempt)}
        onSelfMark={(index, marks) => editAttempt(attempt.id)((a) => setSelfMark(a, index, marks))}
        onAccept={(index, accepted) => editAttempt(attempt.id)((a) => setAccepted(a, index, accepted))}
        onPractise={startPaper}
      />
    ) : null;
  } else if (screen.name === 'report') {
    body = (
      <ReportScreen
        data={data}
        profile={profile}
        onBack={goHome}
        onPractise={startPaper}
        onOpenResult={(attemptId, at) => setScreen({ name: 'result', attemptId, at })}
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
        data={data}
        profile={profile}
        onStart={startPaper}
        onContinue={(attemptId) => {
          const attempt = findAttempt(data, attemptId);
          if (attempt) openTest(attempt);
        }}
        onOpenResult={(attemptId, at) => setScreen({ name: 'result', attemptId, at })}
        onReport={() => setScreen({ name: 'report' })}
        panel={screen.panel ?? 'today'}
        onPanel={(panel) => setScreen({ name: 'home', panel })}
        onTopic={(id) => setScreen({ name: 'topic', id })}
        onMathsTopic={(id) => setScreen({ name: 'maths-topic', id })}
      />
    );
  }

  const onStartScreen = !profile || screen.name === 'home' || screen.name === 'profiles';

  return (
    <div className="app">
      {screen.name !== 'test' && <header className="studio-mast">
        <span className="studio-wordmark"><Sailboat aria-hidden /> SATs Studio</span>
        {profile && screen.name !== 'profiles' && <nav aria-label="Studio">
          {screen.name !== 'report' && <button type="button" onClick={() => setScreen({ name: 'report' })}><ChartColumn aria-hidden /> My progress</button>}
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
    </div>
  );
}
