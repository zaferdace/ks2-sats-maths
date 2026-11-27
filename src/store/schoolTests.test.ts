import { describe, expect, it } from 'vitest';
import { addProfile, emptyStore, removeProfile, removeSchoolTest, saveSchoolTest, schoolSubjectMarks, type SchoolTest, type StoreData } from './model';
import { mergeStores, parseStore } from './persist';

const test = (over: Partial<SchoolTest> = {}): SchoolTest => ({
  id: 't1',
  profileId: 'p1',
  date: '2026-11-20',
  marks: { arithmetic: 36, reasoning2: 13, reasoning3: 19 },
  scaled: { maths: 102 },
  ...over,
});

const store = (): StoreData => addProfile(emptyStore(), 'Ava', 1, 'p1');

describe('school tests', () => {
  it('adds a test, replaces one with the same id, and lists the newest first', () => {
    let d = saveSchoolTest(store(), test());
    d = saveSchoolTest(d, test({ id: 't2', date: '2027-02-01' }));
    d = saveSchoolTest(d, test({ marks: { arithmetic: 38 } }));
    expect(d.schoolTests!.map((t) => t.id)).toEqual(['t2', 't1']);
    expect(d.schoolTests![1].marks).toEqual({ arithmetic: 38 });
    expect(removeSchoolTest(d, 't2').schoolTests!.map((t) => t.id)).toEqual(['t1']);
  });

  it('totals a subject only when every one of its papers has a mark', () => {
    expect(schoolSubjectMarks(test(), 'maths')).toEqual({ marks: 68, max: 110 });
    expect(schoolSubjectMarks(test({ marks: { arithmetic: 36 } }), 'maths')).toBeNull();
    expect(schoolSubjectMarks(test({ marks: { reading: 24 } }), 'reading')).toEqual({ marks: 24, max: 50 });
    expect(schoolSubjectMarks(test({ marks: { gps1: 30 } }), 'gps')).toBeNull();
  });

  it('survives saving and loading, and a backup', () => {
    const d = saveSchoolTest(store(), test({ label: 'Autumn mock' }));
    const loaded = parseStore(JSON.parse(JSON.stringify(d)))!;
    expect(loaded.schoolTests).toEqual(d.schoolTests);
  });

  it('drops marks and scores that are out of range or not numbers when loading', () => {
    const raw = JSON.parse(JSON.stringify(saveSchoolTest(store(), test())));
    raw.schoolTests[0].marks = { arithmetic: 41, reasoning2: 'x', reasoning3: 19, unknown: 3 };
    raw.schoolTests[0].scaled = { maths: 150, reading: 95 };
    raw.schoolTests.push({ id: 5, date: 'yesterday' });
    const loaded = parseStore(raw)!;
    expect(loaded.schoolTests).toEqual([{ id: 't1', profileId: 'p1', date: '2026-11-20', marks: { reasoning3: 19 }, scaled: { reading: 95 } }]);
  });

  it('a store without school tests loads as before', () => {
    expect(parseStore(JSON.parse(JSON.stringify(store())))!.schoolTests).toBeUndefined();
  });

  it('restoring a backup keeps both sides; what is here wins for the same entry', () => {
    const here = saveSchoolTest(store(), test({ marks: { arithmetic: 40 } }));
    const backup = saveSchoolTest(saveSchoolTest(store(), test()), test({ id: 't2', date: '2026-09-01' }));
    const merged = mergeStores(here, backup);
    expect(merged.schoolTests!.map((t) => t.id)).toEqual(['t1', 't2']);
    expect(merged.schoolTests![0].marks).toEqual({ arithmetic: 40 });
  });

  it('a profile with a school test cannot be removed, so the result is never lost', () => {
    const d = saveSchoolTest(store(), test());
    expect(removeProfile(d, 'p1').profiles).toHaveLength(1);
  });
});
