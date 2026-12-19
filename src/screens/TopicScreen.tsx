import { MathsCoach } from '../learning/MathsCoach';
import { TrickCard } from '../learning/TrickCards';
import { topicTrick } from '../learning/tricks';
import { ArrowLeft, BookOpenCheck, Eye, Lightbulb, PenLine, Play, ScrollText } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import { cn } from '../lib/utils';
import type { StartRequest } from '../store/model';
import { RichText } from '../ui/RichText';
import type { TopicView } from './topicViews';

interface Props {
  topic: TopicView | null;
  onBack: () => void;
  onPractise: (request: StartRequest) => void;
}

const ANSWER = '\n**Answer:** ';

/** A worked example: the question first, and its answer (with the reason) once the pupil asks for it. */
function WorkedExample({ text }: { text: string }) {
  const [shown, setShown] = useState(false);
  const cut = text.indexOf(ANSWER);
  if (cut < 0) return <RichText className="m-0" text={text} />;
  return (
    <div className="flex flex-col items-start gap-2">
      <RichText className="m-0" text={text.slice(0, cut)} />
      {shown ? (
        <RichText className="m-0 w-full rounded-lg bg-good-soft px-3 py-2 text-good-ink" text={text.slice(cut + 1)} />
      ) : (
        <Button size="sm" onClick={() => setShown(true)}>
          <Eye aria-hidden />
          Show the answer
        </Button>
      )}
    </div>
  );
}

/** One topic: what it is, how to do it, what to watch out for, and a practice set. */
function WorkedSteps({ steps }: { steps: string[] }) {
  const [visible, setVisible] = useState(0);
  return <div className="lesson-working">
    {visible > 0 && <ol>{steps.slice(0, visible).map((step, i) =>
      <li key={i}><RichText text={step} /></li>)}</ol>}
    {visible < steps.length && <Button onClick={() => setVisible(visible + 1)}>
      <Eye aria-hidden /> {visible === 0 ? 'Show the first step' : 'Show the next step'}
    </Button>}
  </div>;
}

export function TopicScreen({ topic, onBack, onPractise }: Props) {
  if (!topic) {
    return (
      <div className="page">
        <p>This topic could not be found.</p>
        <Button onClick={onBack}>Home</Button>
      </div>
    );
  }
  const { realPapers, oak, request } = topic;
  const english = topic.subject === 'english';
  const tint = english ? 'bg-english-soft text-english' : 'bg-maths-soft text-maths';
  const ink = english ? 'text-english' : 'text-maths';

  return (
    <div className={`page lesson-page ${topic.subject}`}>
      <header className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft aria-hidden />
          All topics
        </Button>
        <Badge tone={english ? 'english' : 'brand'}>{topic.group}</Badge>
      </header>

      <Card className="lesson-cover gap-3">
        <img className="lesson-art" alt="" src={`${import.meta.env.BASE_URL}art/${english ? 'book-lighthouse' : 'pencil-boat'}.webp`} />
        <div className="flex items-start gap-3">
          <span className={cn('grid size-12 shrink-0 place-items-center rounded-2xl', tint)}>
            <BookOpenCheck className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="m-0 text-3xl leading-tight font-black text-ink">{topic.title}</h1>
            <CardDescription className="mt-1">{topic.blurb}</CardDescription>
          </div>
        </div>
        {!english && request?.types && <MathsCoach types={request.types}/>}
        {request?.grammarTopic && <TrickCard trick={topicTrick(request.grammarTopic, request.types ?? [])} />}
        {topic.title === 'Fractions' && <figure className="fraction-model">
          <figcaption>Different names for the same amount</figcaption>
          {[2, 4].map((parts) => <div key={parts}><span>{parts / 2}/{parts}</span>
            <div aria-hidden="true">{Array.from({ length: parts }, (_, i) => <i key={i} className={i < parts / 2 ? 'filled' : ''} />)}</div>
          </div>)}
        </figure>}
        {topic.title === 'Relative clauses' && <p className="sentence-model">The boat, <mark>which was made of paper</mark>, floated away.</p>}
        <div className="flex flex-wrap items-center gap-3">
          {request && (
            <Button variant="primary" size="lg" onClick={() => onPractise(request)}>
              <Play aria-hidden />
              Practise this topic
            </Button>
          )}
          <span className="text-sm text-muted">
            {topic.practiceNote}
            {realPapers > 0 && ` · ${realPapers} past-paper questions in the practice bank`}
          </span>
        </div>
      </Card>

      <div className="lesson-spread">
      <nav className="lesson-index" aria-label="In this lesson">
        <h2>In this lesson</h2>
        {topic.learn.map((b, i) => <a key={i} href={`#lesson-${i}`}>{b.heading}</a>)}
        <a href="#lesson-test">In the test</a>
      </nav>
      <div className="lesson-pages">
      {topic.learn.map((block, i) => {
        const watch = /watch|careful|mistake|slip/i.test(block.heading);
        return (
          <Card key={i} id={`lesson-${i}`} className={watch ? 'border-warn/40 bg-warn-soft/40' : undefined}>
            <CardTitle className="flex items-center gap-2">
              {watch ? <Lightbulb className="size-5 text-warn-ink" aria-hidden /> : <PenLine className={cn('size-5', ink)} aria-hidden />}
              {block.heading}
            </CardTitle>
            <RichText className="m-0 text-lg leading-relaxed" text={block.text} />
            {block.examples && !english && /^Worked example/i.test(block.heading)
              ? <WorkedSteps steps={block.examples} />
              : block.examples && block.examples.length > 0 && (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {block.examples.map((ex, k) => (
                  <li key={k} className="rounded-xl bg-page px-4 py-2 text-lg">
                    {block.heading === 'Worked examples' ? <WorkedExample text={ex} /> : <RichText className="m-0" text={ex} />}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}

      <Card id="lesson-test" className={english ? 'border-english/20 bg-english-soft/50' : 'border-brand/20 bg-brand-soft/60'}>
        <CardTitle className="flex items-center gap-2">
          <ScrollText className={cn('size-5', ink)} aria-hidden />
          In the test
        </CardTitle>
        <RichText className="m-0 text-lg leading-relaxed" text={topic.inTheTest} />
        {request && (
          <div>
            <Button variant="primary" size="lg" onClick={() => onPractise(request)}>
              <Play aria-hidden />
              Practise this topic
            </Button>
          </div>
        )}
      </Card>

      </div>
      </div>
      {Boolean(topic.sources?.length || realPapers || oak) && (
        <p className="m-0 text-sm text-muted">
          {topic.sources?.length ? `Based on: ${topic.sources.join('; ')}. ` : ''}
          {realPapers > 0 && `${realPapers} practice questions are from past KS2 tests (Crown copyright, Open Government Licence v3.0). `}
          {oak > 0 && `${oak} are from Oak National Academy lessons (Open Government Licence v3.0).`}
        </p>
      )}
    </div>
  );
}
