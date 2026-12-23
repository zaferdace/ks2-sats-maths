import { useState } from 'react';
import { BookOpen, ChevronDown, Search, X } from 'lucide-react';
import { GRAMMAR_TOPICS } from '../english/topics';
import type { GrammarTopicId } from '../english/types';
import { MATHS_TOPICS } from '../gen/reasoning/topics';
import type { LevelChoice, Subject } from '../gen/types';
import { LEVEL_NAME } from '../gen/catalog';
import { scoreOf, type Attempt, type StartRequest } from '../store/model';
import { mathsPractice, topicPractice, loadPref, savePref } from './practiceRequests';
import { TopicArt } from './TopicArt';
import './topics.css';

const groups = {
  english: {
    'word-classes': 'Word classes',
    tenses: 'Tenses',
    verbs: 'Verbs',
    sentences: 'Sentences',
    punctuation: 'Punctuation',
    vocabulary: 'Vocabulary',
    style: 'Formal and Standard English',
    spelling: 'Spelling',
    drills: 'Grammar drills',
  },
  maths: {
    number: 'Number',
    'fractions-ratio': 'Fractions & ratio',
    'measure-shape': 'Measure & shape',
    'data-algebra': 'Data & algebra',
    arithmetic: 'Arithmetic',
    drills: 'Reasoning drills',
  },
};
interface Props {
  subject: Subject;
  level: LevelChoice;
  chooseLevel: (level: LevelChoice) => void;
  attempts: Attempt[];
  suggestions: string[];
  practice: { heading: string; topics: { label: string; request: StartRequest }[] }[];
  onTopic: (id: GrammarTopicId) => void;
  onMathsTopic: (id: string) => void;
  start: (request: StartRequest) => void;
}
interface Entry {
  id: string;
  title: string;
  group: string;
  request: StartRequest;
  learn?: () => void;
  section?: string;
}
const firstWords = ['prepositions', 'determiners', 'pronouns', 'nouns-adjectives', 'adverbs', 'conjunctions'];
function entries(p: Props): Entry[] {
  const lessons: Entry[] =
    p.subject === 'english'
      ? GRAMMAR_TOPICS.map((t) => ({
          id: t.id,
          title: t.title,
          group: t.group,
          request: topicPractice(t.id, p.level)!,
          learn: () => p.onTopic(t.id),
        }))
      : MATHS_TOPICS.map((t) => ({
          id: t.id,
          title: t.title,
          group: t.group,
          request: { ...mathsPractice('reasoning', t.typeIds, t.title), level: 'mixed' },
          learn: () => p.onMathsTopic(t.id),
        }));
  const drills = p.practice.flatMap((g) =>
    g.topics.map(({ label, request }) => ({
      id: g.heading + '-' + label,
      title: label,
      section: g.heading,
      request,
      group:
        request.paper === 'arithmetic' ? 'arithmetic' : request.paper === 'spelling' ? 'spelling' : 'drills',
    })),
  );
  return [...lessons, ...drills];
}

export function TopicBrowser(p: Props) {
  const categories = Object.entries(groups[p.subject]);
  const key = 'ks2-sats/topic-group/' + p.subject;
  const [group, setGroup] = useState(() =>
    loadPref<string>(
      key,
      categories[0][0],
      categories.map(([id]) => id),
    ),
  );
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [section, setSection] = useState('');
  const change = (id: string) => {
    setSection('');
    setQuery('');
    setSearch(false);
    setGroup(id);
    savePref(key, id);
  };
  const all = entries(p);
  const term = query.trim().toLowerCase();
  const current = all.filter(
    (t) => t.group === group || (group === 'word-classes' && t.id === 'conjunctions'),
  );
  if (group === 'word-classes') current.sort((a, b) => firstWords.indexOf(a.id) - firstWords.indexOf(b.id));
  const sections = [...new Set(current.flatMap((t) => (t.section ? [t.section] : [])))];
  // Search favours the full lesson when a single-skill drill has the same name.
  const visible = term
    ? all.filter(
        (t) =>
          t.title.toLowerCase().includes(term) &&
          (t.learn ||
            !all.some(
              (other) => other.learn && other.title === t.title && other.request.paper === t.request.paper,
            )),
      )
    : sections.length
      ? current.filter((t) => t.section === (section || sections[0]))
      : current;
  const recent = new Map<string, Attempt>();
  for (const a of p.attempts) {
    if (
      a.mode !== 'practice' ||
      !a.topic ||
      a.smart ||
      a.mission ||
      a.detective ||
      a.completedAt == null ||
      a.abandonedAt != null
    )
      continue;
    const id = a.paper + '/' + a.topic;
    if ((recent.get(id)?.completedAt ?? -1) < a.completedAt) recent.set(id, a);
  }
  const suggested = p.suggestions
    .map((type) =>
      visible.find(
        (t) =>
          t.request.types?.includes(type) &&
          all.filter((other) => other.learn && other.request.types?.includes(type)).length <= 1,
      ),
    )
    .find(Boolean);
  const primary = categories.slice(0, 4);
  const more = categories.slice(4);
  return (
    <section className="topic-browser" aria-label="Topics">
      <div className="topic-toolbar">
        {primary.map(([id, label]) => (
          <button
            className="topic-tab"
            key={id}
            aria-pressed={!term && group === id}
            onClick={() => change(id)}
          >
            {label}
          </button>
        ))}
        <label className="topic-more" data-active={!term && more.some(([id]) => id === group)}>
          <span className="wide-name">{more.find(([id]) => id === group)?.[1] ?? 'More'}</span>
          <span className="small-name">{categories.find(([id]) => id === group)?.[1]}</span>{' '}
          <ChevronDown size={17} />
          <select aria-label="More categories" value={group} onChange={(e) => change(e.target.value)}>
            {categories.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {p.subject === 'english' && (
          <select
            className="topic-level"
            aria-label="English level"
            value={p.level}
            onChange={(e) =>
              p.chooseLevel(e.target.value === 'mixed' ? 'mixed' : (Number(e.target.value) as LevelChoice))
            }
          >
            {([1, 2, 3, 'mixed'] as const).map((l) => (
              <option key={l} value={l}>
                {LEVEL_NAME[l]}
              </option>
            ))}
          </select>
        )}
        <button
          className="topic-search"
          aria-label={search ? 'Close search' : 'Search topics'}
          aria-expanded={search}
          onClick={() => {
            setSearch(!search);
            setQuery('');
          }}
        >
          {search ? <X /> : <Search />}
        </button>
      </div>
      {search && (
        <input
          className="topic-input"
          autoFocus
          type="search"
          aria-label="Search all topics"
          placeholder="Search all topics"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setQuery('');
              setSearch(false);
            }
          }}
        />
      )}
      {!term && sections.length > 1 && (
        <select
          className="topic-input"
          aria-label="Practice group"
          value={section || sections[0]}
          onChange={(e) => setSection(e.target.value)}
        >
          {sections.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      )}
      {!visible.length && <p role="status">No topics found. Try a shorter word.</p>}
      <div className="topic-grid">
        {visible.map((t) => {
          const a = recent.get(t.request.paper + '/' + t.request.topic);
          const score = a && scoreOf(a);
          return (
            <article className="blue-topic" key={t.id} aria-label={t.title} data-suggested={t === suggested}>
              {t === suggested && <span className="topic-suggestion">Suggested</span>}
              <TopicArt id={t.id} group={t.group} index={all.indexOf(t)} />
              <h2>{t.title}</h2>
              <p>
                {score ? (
                  score.pending ? (
                    'Awaiting review'
                  ) : (
                    <>
                      Last score:{' '}
                      <b>
                        {score.score}/{score.total}
                      </b>
                    </>
                  )
                ) : (
                  'Not tried yet'
                )}
              </p>
              <div className="topic-actions">
                {t.learn && (
                  <button aria-label={'Learn ' + t.title} onClick={t.learn}>
                    <BookOpen size={20} /> Learn
                  </button>
                )}
                <button aria-label={'Practise 10 · ' + t.title} onClick={() => p.start(t.request)}>
                  Practise 10
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
