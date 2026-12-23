// What the topic screen shows for a grammar topic or a reasoning topic.
import { GPS_ITEMS } from '../english/bank';
import { grammarTopic, TOPIC_GROUPS, type LearnBlock } from '../english/topics';
import type { GrammarTopicId } from '../english/types';
import { LEVEL_NAME } from '../gen/catalog';
import { REASONING_ITEMS } from '../gen/reasoning/bank';
import { MATHS_TOPIC_GROUPS, mathsTopic } from '../gen/reasoning/topics';
import type { LevelChoice } from '../gen/types';
import type { StartRequest } from '../store/model';
import { mathsPractice, topicPractice } from './practiceRequests';

/** What the topic screen shows, for a grammar topic or a reasoning topic. */
export interface TopicView {
  id: string;
  subject: 'english' | 'maths';
  title: string;
  blurb: string;
  group: string;
  inTheTest: string;
  learn: LearnBlock[];
  sources?: string[];
  /** Under the Practise button: "Ten questions · Mixed". */
  practiceNote: string;
  /** Real past-paper questions among the topic's practice questions. */
  realPapers: number;
  /** Questions from Oak National Academy lessons. */
  oak: number;
  request: StartRequest | null;
}

/** A grammar topic as the topic screen shows it. */
export function grammarTopicView(id: GrammarTopicId, level: LevelChoice): TopicView | null {
  const topic = grammarTopic(id);
  if (!topic) return null;
  const items = GPS_ITEMS.filter((it) => it.topic === topic.id);
  return {
    id,
    subject: 'english',
    title: topic.title,
    blurb: topic.blurb,
    group: TOPIC_GROUPS[topic.group],
    inTheTest: topic.inTheTest,
    learn: topic.learn,
    sources: topic.sources,
    practiceNote: `Ten questions · ${LEVEL_NAME[level]}`,
    realPapers: items.filter((it) => it.source?.paper === 'KS2 GPS Paper 1').length,
    oak: items.filter((it) => it.source?.paper === 'Oak National Academy').length,
    request: topicPractice(topic.id, level),
  };
}

/** A reasoning topic as the topic screen shows it. */
export function mathsTopicView(id: string): TopicView | null {
  const topic = mathsTopic(id);
  if (!topic) return null;
  return {
    id,
    subject: 'maths',
    title: topic.title,
    blurb: topic.blurb,
    group: MATHS_TOPIC_GROUPS[topic.group],
    inTheTest: topic.inTheTest,
    learn: topic.learn,
    sources: topic.sources,
    practiceNote: 'Ten questions, easy to hard',
    realPapers: REASONING_ITEMS.filter((it) => topic.typeIds.includes(it.typeId)).length,
    oak: 0,
    request: { ...mathsPractice('reasoning', topic.typeIds, topic.title), level: 'mixed' },
  };
}
