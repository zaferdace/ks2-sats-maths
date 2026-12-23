// Optional exhaustive bank + deterministic generator smoke test. Run from the app root:
// node scripts/audit-hints.mjs 600
// Checks output structure and answer independence, not pedagogical correctness.
import { createServer } from 'vite';
const v = await createServer({
  configFile: false,
  server: { ws: false, middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  const load = (p) => v.ssrLoadModule('/src/' + p + '.ts');
  const { hintsFor } = await load('learning/hints'),
    { GPS_ITEMS, READING_TEXTS, SPELLING_WORDS } = await load('english/bank'),
    { fromGpsItem } = await load('english/gps/paper'),
    { readingQuestions } = await load('english/reading'),
    { createRng } = await load('gen/rng'),
    { REASONING_TYPES } = await load('gen/reasoning/registry'),
    { REASONING_ITEMS, fromReasoningItem } = await load('gen/reasoning/bank');
  const { GENERATORS } = await load('english/gps/generated');
  const { spellingQuestion } = await load('english/spelling');
  const samples = Number(process.argv[2] ?? 600);
  if (!Number.isInteger(samples) || samples < 1) throw Error('Provide a positive integer seed count');
  const counts = {},
    failures = [];
  let skipped = 0;
  function verify(group, q, seed) {
    if (!q) {
      skipped++;
      return;
    }
    counts[group] = (counts[group] || 0) + 1;
    const hints = hintsFor(q);
    if (
      hints.length !== 3 ||
      new Set(hints).size !== 3 ||
      hints.some(
        (t) =>
          typeof t !== 'string' ||
          !t.trim() ||
          /undefined|NaN|Infinity|\[object |\*\*|“”|position 0\b|first 0 letters/.test(t),
      )
    ) {
      failures.push([q.sourceId ?? q.typeId, q.difficulty, seed, hints]);
    }
    if (q.input.kind === 'gap' && JSON.stringify(hints) !== JSON.stringify(hintsFor({ ...q, answer: '0' })))
      failures.push(['answer-dependent punctuation hint', q.sourceId]);
    if (
      q.input.kind === 'order' &&
      q.format === 'reasoning' &&
      !q.sourceId &&
      q.answer === q.input.items.map((_, i) => i).join(',')
    )
      failures.push(['already ordered', q.typeId, seed]);
  }
  for (const x of GPS_ITEMS) verify('gpsBank', fromGpsItem(x));
  for (const x of REASONING_ITEMS) verify('past', fromReasoningItem(x));
  for (const x of SPELLING_WORDS) verify('spelling', spellingQuestion(x));
  for (const t of READING_TEXTS) for (const q of readingQuestions(t)) verify('reading', q);
  for (let n = 0; n < samples; n++)
    for (const difficulty of [1, 2, 3]) {
      const seed = 'D95-' + n;
      for (const type of REASONING_TYPES)
        verify(
          'reasoning',
          {
            format: 'reasoning',
            typeId: type.id,
            difficulty,
            marks: 1,
            ...type.generate(createRng(seed), difficulty),
          },
          seed,
        );
      for (const generate of Object.values(GENERATORS))
        verify('generatedGPS', generate(createRng(seed), difficulty), seed);
    }
  console.log({ counts, skipped, failed: failures.length });
  if (failures.length) {
    console.error(failures.slice(0, 10));
    process.exitCode = 1;
  }
} finally {
  await v.close();
}
