import { expect, it } from 'vitest';
import { legacy, linkKey, links, oldKey, receipts, saveLinks } from './links';

function storage() {
  const values = new Map([[oldKey, 'existing'], ['sats-family/sent-v1', 'old hashes'], ['ks2-arithmetic/v1', 'unchanged']]);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  } as unknown as Storage;
}
const sibling = { owner: 'home', child: 'ABCD2345EFGH6789', profile: 'sibling' };

it('keeps the v4 route and receipts when adding or removing a second child', () => {
  const store = storage();
  expect(links(store)).toEqual([legacy('existing')]);
  saveLinks(store, [...links(store), sibling]);
  expect(links(store)).toEqual([legacy('existing'), sibling]);
  expect(store.getItem(receipts(legacy('existing')))).toBe('old hashes');
  expect(store.getItem(receipts(sibling))).toBeNull();
  saveLinks(store, [sibling]);
  expect(links(store)).toEqual([sibling]);
  expect(store.getItem('ks2-arithmetic/v1')).toBe('unchanged');
});

it('does not silently replace a malformed binding or send one profile to two homes', () => {
  const store = storage();
  for (const value of ['bad data', JSON.stringify([{ ...sibling, owner: 'a/b' }]), JSON.stringify([{ ...sibling, profile: 'existing' }])]) {
    store.setItem(linkKey, value);
    expect(() => links(store)).toThrow();
    expect(store.getItem(linkKey)).toBe(value);
  }
});

it('keeps extra devices separate from the original upload receipts and rejects invalid paths', () => {
  const store = storage();
  const extra = { ...sibling, source: 'another-device' };
  saveLinks(store, [extra]);
  expect(links(store)).toEqual([extra]);
  expect(receipts(extra)).not.toBe(receipts(sibling));
  store.setItem(linkKey, JSON.stringify([{ ...extra, source: 'x/y' }]));
  expect(() => links(store)).toThrow();
});
