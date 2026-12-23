import { MathsCoach } from '../learning/MathsCoach';
import { TrickCard } from '../learning/TrickCards';
import { topicTrick } from '../learning/tricks';
import { ArrowLeft, Eye, Lightbulb, PenLine, ScrollText } from 'lucide-react';
import { useState } from 'react';
import { LessonDemo, QuickCheck } from './LessonDemo';
import { Button } from '../components/ui/button';
import { Card, CardTitle } from '../components/ui/card';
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
        <RichText
          className="m-0 w-full rounded-lg bg-good-soft px-3 py-2 text-good-ink"
          text={text.slice(cut + 1)}
        />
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
  return (
    <div className="lesson-working">
      {visible > 0 && (
        <ol>
          {steps.slice(0, visible).map((step, i) => (
            <li key={i}>
              <RichText text={step} />
            </li>
          ))}
        </ol>
      )}
      {visible < steps.length && (
        <Button onClick={() => setVisible(visible + 1)}>
          <Eye aria-hidden /> {visible === 0 ? 'Show the first step' : 'Show the next step'}
        </Button>
      )}
    </div>
  );
}

function ExampleExplorer({ examples }: { examples: string[] }) {
  const [index, setIndex] = useState(0);
  const [reveal, setReveal] = useState(false);
  const text = examples[index];
  const hasFocus = text.includes('**');
  return (
    <div className="example-explorer">
      <RichText text={reveal ? text : text.replaceAll('**', '')} />
      <div className="part-picker">
        {hasFocus && (
          <button aria-pressed={reveal} onClick={() => setReveal(!reveal)}>
            {reveal ? 'Hide highlights' : 'Highlight key parts'}
          </button>
        )}
        {examples.length > 1 && (
          <button
            onClick={() => {
              setReveal(false);
              setIndex((index + 1) % examples.length);
            }}
          >
            Next example · {index + 1}/{examples.length}
          </button>
        )}
      </div>
    </div>
  );
}

export function TopicScreen({ topic, onBack, onPractise }: Props) {
  const [step, setStep] = useState(0);
  const [part, setPart] = useState(0);
  const tabs = ['Learn', 'Examples', 'Watch out', 'Quick check'];
  function go(n: number) {
    setStep(n);
    setPart(0);
    window.scrollTo(0, 0);
  }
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
  const blocks = topic.learn.filter(
    (b) =>
      (/^Worked example/i.test(b.heading) ? 1 : /watch|careful|mistake|slip/i.test(b.heading) ? 2 : 0) ===
      step,
  );
  const demo = ['prepositions', 'angles', 'fractions'].includes(topic.id);
  const intro = demo && step === 0 ? 1 : 0;
  const pages = [...(intro ? ['Try it'] : []), ...blocks.map((b) => b.heading)];
  const ink = english ? 'text-english' : 'text-maths';

  return (
    <div className={`page lesson-page ${topic.subject}`}>
      <header className="lesson-title">
        <button aria-label="All topics" onClick={onBack}>
          <ArrowLeft />
        </button>
        <h1>{topic.title}</h1>
        <span>{step + 1} of 4</span>
        <div aria-hidden="true">
          {tabs.map((label, i) => (
            <i key={label} className={i <= step ? 'lit' : ''} />
          ))}
        </div>
      </header>
      <nav aria-label="In this lesson" className="lesson-tabs">
        {tabs.map((label, i) => (
          <button key={label} aria-current={step === i ? 'step' : undefined} onClick={() => go(i)}>
            {i + 1} · {label}
          </button>
        ))}
      </nav>
      <div className="lesson-body" key={step}>
        {intro === 1 && part === 0 && <LessonDemo id={topic.id} />}
        {step === 3 && <QuickCheck id={topic.id} />}
        {step === 0 && !demo && <p className="lesson-intro">{topic.blurb}</p>}
        {pages.length > 1 && !(intro && part === 0) && (
          <div className="part-picker">
            {pages.map((b, i) => (
              <button aria-pressed={part === i} key={i} onClick={() => setPart(i)}>
                {b}
              </button>
            ))}
          </div>
        )}
        {part >= intro &&
          blocks.slice(part - intro, part - intro + 1).map((block, i) => {
            const watch = /watch|careful|mistake|slip/i.test(block.heading);
            return (
              <Card
                key={part}
                id={`lesson-${i}`}
                className={watch ? 'border-warn/40 bg-warn-soft/40' : undefined}
              >
                <CardTitle className="flex items-center gap-2">
                  {watch ? (
                    <Lightbulb className="size-5 text-warn-ink" aria-hidden />
                  ) : (
                    <PenLine className={cn('size-5', ink)} aria-hidden />
                  )}
                  {block.heading}
                </CardTitle>
                <RichText className="m-0 text-lg leading-relaxed" text={block.text} />
                {step === 0 &&
                block.examples?.length &&
                (block.examples.length > 1 || block.examples[0].includes('**')) ? (
                  <ExampleExplorer examples={block.examples} />
                ) : block.examples && !english && /^Worked example/i.test(block.heading) ? (
                  <WorkedSteps steps={block.examples} />
                ) : (
                  block.examples &&
                  block.examples.length > 0 && (
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                      {block.examples.map((ex, k) => (
                        <li key={k} className="rounded-xl bg-page px-4 py-2 text-lg">
                          {block.heading === 'Worked examples' ? (
                            <WorkedExample text={ex} />
                          ) : (
                            <RichText className="m-0" text={ex} />
                          )}
                        </li>
                      ))}
                    </ul>
                  )
                )}
              </Card>
            );
          })}

        {step === 2 && (
          <>
            {!english && request?.types && <MathsCoach types={request.types} />}
            {request?.grammarTopic && (
              <TrickCard trick={topicTrick(request.grammarTopic, request.types ?? [])} />
            )}
            <Card>
              <CardTitle className="flex items-center gap-2">
                <ScrollText aria-hidden />
                In the test
              </CardTitle>
              <RichText text={topic.inTheTest} />
            </Card>
          </>
        )}
      </div>
      <div className="lesson-actions">
        {request && (
          <button
            className={step === 3 ? 'solid' : ''}
            aria-label="Practise this topic"
            onClick={() => onPractise(request)}
          >
            Practise 10
          </button>
        )}
        {step < 3 && (
          <button
            className="solid"
            onClick={() => {
              if (part + 1 < pages.length) {
                setPart(part + 1);
                window.scrollTo(0, 0);
              } else go(step + 1);
            }}
          >
            Next: {pages[part + 1] ?? tabs[step + 1]} →
          </button>
        )}
        {step === 3 && <button onClick={() => go(0)}>Read again</button>}
      </div>
      <details>
        <summary>Lesson details · {topic.practiceNote}</summary>
        {Boolean(topic.sources?.length || realPapers || oak) && (
          <p className="m-0 text-sm text-muted">
            {topic.sources?.length ? `Based on: ${topic.sources.join('; ')}. ` : ''}
            {realPapers > 0 &&
              `${realPapers} practice questions are from past KS2 tests (Crown copyright, Open Government Licence v3.0). `}
            {oak > 0 && `${oak} are from Oak National Academy lessons (Open Government Licence v3.0).`}
          </p>
        )}
      </details>
    </div>
  );
}
