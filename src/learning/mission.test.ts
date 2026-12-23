import { describe, expect, it } from 'vitest';
import { emptyAnswer } from '../answer/answer';
import { GPS_ITEMS } from '../english/bank';
import { fromGpsItem, buildGpsPractice } from '../english/gps/paper';
import { combineReports, readReport, reportItems } from '../family/report';
import { makePaper } from '../makePaper';
import { localDay } from '../stats/daily';
import { activePractice, addProfile, createAttempt, emptyStore, startAttempt, submitSession, type Attempt } from '../store/model';
import { mergeStores, parseStore } from '../store/persist';
import { currentMission, mastery, skillOf, skills } from './mastery';
import { focusedQuestions, followUps, missionQuestions } from './mission';
import { coachTip } from './tips';
import { lessonFor, lessons } from './lessons';

const time = (d: number) => new Date(2026, 2, 26 + d, 12).getTime();
const day = localDay(time(0));
function sample(d: number, right: boolean, count = 1, offset = 0, focused = false, id = 'g-determiners') {
  const qs = GPS_ITEMS.filter(q => q.type === id).slice(offset, offset + count).map(q => fromGpsItem(q));
  const a = createAttempt('p', focused ? 'practice' : 'full', 'CODE01', qs, time(d), undefined, 'gps');
  return { ...a, hintLevels:qs.map(()=>0), marks: qs.map(() => Number(right)), markedAt: qs.map(() => time(d)), completedAt: time(d) };
}

describe('Smart learning', () => {
  it('covers every skill once and keeps the subjunctive separate from passive voice', () => {
    expect(lessons.flatMap(l => l.skills).sort()).toEqual([...skills].sort());
    expect(lessonFor('g-subjunctive').examples.some(e => e[2].includes('subjunctive'))).toBe(true);
    expect(lessonFor('g-active-passive').title).toBe('Change the voice, keep the time');
  });

  it('reviews at local calendar days 1, 3, 7, 14, 30, across summer time, and restarts on any new miss', () => {
    const history = [sample(0, false), sample(0, true), sample(1, true, 2, 1, true)];
    const row = (n: number) => mastery(history, 'p', day + n)[0];
    for (const d of [1, 3, 7, 14, 30]) {
      expect(row(d - 1).ready).toBe(false);
      expect(row(d).due).toBe(localDay(time(d)));
      expect(row(d).ready).toBe(true);
      history.push(sample(d, true), sample(d, true));
    }
    expect(row(31).due).toBeNull();
    history.push(sample(31, false));
    expect(row(31).due).toBe(day + 32);
    history.push(sample(41, true));
    expect(row(41).due).toBe(day + 43);
    expect(row(41).retention.total).toBe(1);
  });

  it('requires enough different questions, evidence on different days and delayed mixed success', () => {
    const focused = sample(0, true, 5, 0, true);
    const mixed = sample(2, true, 4, 5);
    const delayed = sample(7, true, 2, 9);
    for (const attempts of [[focused, mixed], [focused, delayed], [mixed, delayed],
      [focused, sample(2, true, 4), sample(7, true, 2)]]) {
      expect(mastery(attempts, 'p', day + 10)[0].status).not.toBe('Secure');
    }
    const history = [delayed, focused, mixed];
    for(const patch of [{together:true},{hintLevels:[3,2]},{hintLevels:undefined}]){
      expect(mastery([{...delayed,...patch},focused,mixed],'p',day+7)[0].status).not.toBe('Secure');
    }
    const result = mastery(history, 'p', day + 7)[0];
    expect(result).toMatchObject({ status: 'Secure', distinct: 11, goodDays: 3, retention: { hits: 2 }, mixed: { hits: 6 }, focused: { hits: 5 } });
    expect(mastery([...history, sample(8, false)], 'p', day + 8)[0].status).not.toBe('Secure');
  });

  it('creates 15 distinct questions, weights missed skills and isolates siblings', () => {
    const prior = sample(0, false);
    const sibling = { ...sample(0, false, 6, 1, false, 'g-prepositions'), profileId: 's' };
    const draft = createAttempt('p', 'practice', 'ABC', sibling.questions, time(0), undefined, 'gps');
    const history = [prior, sibling, draft];
    expect(mastery(history, 'p', day + 1)).toHaveLength(1);
    const build = (id: string, attempts: Attempt[], seed: string) => missionQuestions(attempts, id, day + 1, seed);
    for (let i = 0; i < 20; i++) {
      const items = build('p', history, String(i));
      expect(items).toHaveLength(15);
      expect(new Set(items.map(q => q.sourceId)).size).toBe(15);
      expect(items.some((q, i) => i > 0 && skillOf(q) === skillOf(items[i - 1]))).toBe(false);
      expect(items.filter(q => skillOf(q) === 'g-determiners')).toHaveLength(3);
      expect(items).toEqual(build('p', [prior, draft], String(i)));
      expect(build('s', history, String(i)).filter(q => skillOf(q) === 'g-prepositions')).toHaveLength(3);
    }
  });

  it('provides five focused questions for every skill and uses today’s mistakes before the first review', () => {
    for (const id of skills) {
      const qs = focusedQuestions([], id, 'SAMPLE');
      expect(qs.map(skillOf)).toEqual(Array(5).fill(id));
      expect(new Set(qs.map(q => q.sourceId)).size).toBe(5);
    }
    const today = sample(0, false, 1, 0, false, 'g-active-passive');
    expect(missionQuestions([today], 'p', day, 'ABCEFG').filter(q => skillOf(q) === 'g-active-passive')).toHaveLength(3);
  });

  it('offers two distinct follow-ups for each grammar skill without leaking a future question', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const qs = missionQuestions([], 'p', day, 'code' + i);
      const a = createAttempt('p', 'practice', 'code' + i, qs, time(0), undefined, 'gps');
      for (const [index, q] of qs.entries()) {
        const id = skillOf(q);
        if (seen.has(id)) continue;
        seen.add(id);
        const extras = followUps(id, q, a, index);
        expect(extras.map(skillOf)).toEqual([id, id]);
        expect(new Set([...qs, ...extras].map(it => it.sourceId)).size).toBe(17);
        expect(lessons.some(l => l.skills.includes(id))).toBe(true);
      }
    }
    expect(seen).toEqual(new Set(skills));
  });

  it('identifies the actual word class in earlier sentence questions and explains selected errors', () => {
    const generated = buildGpsPractice('TEST12', ['g-find-word', 'g-word-class'], 2, new Map(), 10, 'prepositions');
    expect(generated.map(skillOf)).toEqual(Array(10).fill('g-prepositions'));
    const passive = fromGpsItem(GPS_ITEMS.find(q => q.id === 'gi-active-passive-009')!);
    expect(coachTip(passive, { ...emptyAnswer(), sel: [3] })).toContain('past');
    const preposition = fromGpsItem(GPS_ITEMS.find(q => q.input.kind === 'words' && q.input.tokens.join(' ').includes('Since breakfast , Omar'))!);
    expect(coachTip(preposition, { ...emptyAnswer(), sel: [7] })).toContain('determiner');
  });

  it('keeps old reports, an open practice, drafts and other profiles intact on save, restore and family sync', () => {
    const base = addProfile(addProfile(emptyStore(), 'Bob', time(0), 's'), 'Ava', time(0), 'p');
    const practice = makePaper('p', [], { paper: 'gps', mode: 'practice', types: ['g-commas'] }, time(1))!;
    const before = { ...base, attempts: [sample(0, false), { ...sample(0, true), profileId: 's' }, practice] };
    const old = JSON.stringify(before);
    const mission = makePaper('p', before.attempts, { paper: 'gps', mode: 'practice', mission: true }, time(1))!;
    const started = startAttempt(before, mission, time(1));
    expect(activePractice(started, 'p', 'english')?.id).toBe(practice.id);
    expect(reportItems(started, 'p').has('a-' + mission.id)).toBe(false);
    const finished = submitSession(mission, time(1));
    const after = startAttempt(before, finished, time(1));
    expect(currentMission(after.attempts, day + 1)?.id).toBe(mission.id);
    expect(currentMission(after.attempts, day + 2)).toBeUndefined();
    const restored = mergeStores(before, parseStore(JSON.parse(JSON.stringify(after)))!);
    expect(restored.attempts).toHaveLength(4);
    for (const original of before.attempts) expect(restored.attempts.find(a => a.id === original.id)).toEqual(original);
    expect(JSON.stringify(before)).toBe(old);
    const report = readReport(reportItems(restored, 'p', true), 'p')!;
    const combined = combineReports(report.profile, [report, report]);
    expect(combined.attempts).toHaveLength(2);
    expect(mastery(combined.attempts, 'p', day + 1).reduce((n, r) => n + r.mixed.total, 0)).toBe(16);
    expect(readReport(reportItems(restored, 's'), 's')!.attempts).toHaveLength(1);
  });
});
