import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { retryDelay, startSync } from './sync';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });
const yes = () => true;

it('sends on launch, backs off after failures and stops after acknowledgement', async () => {
  const publish = vi.fn().mockRejectedValueOnce(Error()).mockRejectedValueOnce(Error()).mockResolvedValue(undefined);
  const status = vi.fn();
  const stop = startSync(publish, yes, yes, status);
  await vi.advanceTimersByTimeAsync(4999);
  expect(publish).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(10000);
  expect(publish).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(600000);
  expect(publish).toHaveBeenCalledTimes(3);
  expect(status.mock.calls.flat()).toEqual(['syncing','failed','syncing','failed','syncing','synced']);
  expect(retryDelay(50)).toBe(300000);
  stop();
});

it('ignores stale acknowledgements after a timeout and retries without a reload', async () => {
  let finish!: () => void;
  const stalled = new Promise<void>(resolve => { finish = resolve; });
  const publish = vi.fn().mockReturnValueOnce(stalled).mockResolvedValue(undefined);
  const status = vi.fn();
  const stop = startSync(publish, yes, yes, status);
  await vi.advanceTimersByTimeAsync(60000);
  expect(status).toHaveBeenLastCalledWith('failed');
  expect(publish.mock.calls[0][0]()).toBe(false);
  finish();
  await vi.advanceTimersByTimeAsync(5000);
  expect(status.mock.calls.flat()).toEqual(['syncing','failed','syncing','synced']);
  stop();
});

it('does not upload offline or keep retrying an unlinked profile', async () => {
  const publish = vi.fn().mockRejectedValue(Error());
  const status = vi.fn();
  startSync(publish, yes, () => false, status);
  expect(status).toHaveBeenCalledWith('offline');
  expect(publish).not.toHaveBeenCalled();
  let linked = true;
  const stop = startSync(publish, () => linked, yes, status);
  await vi.advanceTimersByTimeAsync(1);
  linked = false;
  await vi.advanceTimersByTimeAsync(5000);
  expect(publish).toHaveBeenCalledTimes(1);
  stop();
});

it('cancels only the outdated snapshot', async () => {
  const status = vi.fn();
  const stop = startSync(async () => { throw Error(); }, yes, yes, status);
  await vi.advanceTimersByTimeAsync(1);
  stop();
  const done = startSync(async () => {}, yes, yes, status);
  await vi.advanceTimersByTimeAsync(60000);
  expect(status.mock.calls.flat()).toEqual(['syncing','failed','syncing','synced']);
  done();
});
