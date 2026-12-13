import { describe, expect, it } from 'vitest';
import { resultAward } from './awards';

describe('test result animations', () => {
  it.each([
    [0, 29, 'Back to the example', 'openbook'],
    [30, 49, 'Oops. Upside down!', 'sheet'],
    [50, 64, 'Detective mode', 'inspect'],
    [65, 74, 'Steady that pencil…', 'sway'],
    [75, 84, 'One more look', 'penmove'],
    [85, 89, 'You did that!', 'specs'],
    [90, 94, 'Medal moment!', 'medal'],
    [95, 100, 'I can carry it!', 'huge'],
  ] as const)('shows the matching scene for %i–%i%%', (first, last, title, prop) => {
    for (let percent = first; percent <= last; percent++) {
      const award = resultAward(percent);
      expect(award?.title).toBe(title);
      expect(award?.drawing).toContain(`class="${prop}"`);
    }
  });
});
