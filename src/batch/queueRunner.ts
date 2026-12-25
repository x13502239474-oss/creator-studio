export interface QueueRunOptions<T, R> {
  items: T[];
  concurrency?: number;
  signal?: AbortSignal;
  worker: (item: T, index: number) => Promise<R>;
  onItemStart?: (item: T, index: number) => void;
  onItemSuccess?: (item: T, result: R, index: number) => void;
  onItemError?: (item: T, error: Error, index: number) => void;
  onProgress?: (done: number, total: number, success: number, failed: number) => void;
}

/**
 * Concurrency-limited batch queue runner with abort support and single-item failure isolation.
 */
export async function runBatchQueue<T, R>(opts: QueueRunOptions<T, R>): Promise<{
  total: number;
  success: number;
  failed: number;
  cancelled: boolean;
}> {
  const { items, worker, signal, onItemStart, onItemSuccess, onItemError, onProgress } = opts;
  const total = items.length;
  const concurrency = Math.max(1, Math.min(opts.concurrency ?? 2, total || 1));

  let nextIdx = 0;
  let done = 0;
  let success = 0;
  let failed = 0;
  let cancelled = false;

  const runners = Array.from({ length: concurrency }, async () => {
    while (nextIdx < total) {
      if (signal?.aborted) {
        cancelled = true;
        return;
      }
      const idx = nextIdx++;
      const item = items[idx];
      onItemStart?.(item, idx);
      try {
        const res = await worker(item, idx);
        success += 1;
        onItemSuccess?.(item, res, idx);
      } catch (err) {
        failed += 1;
        onItemError?.(item, err instanceof Error ? err : new Error(String(err)), idx);
      } finally {
        done += 1;
        onProgress?.(done, total, success, failed);
        // Yield to UI thread so progress bars stay smooth on mobile
        await new Promise((r) => setTimeout(r, 8));
      }
    }
  });

  await Promise.all(runners);
  return { total, success, failed, cancelled: cancelled || Boolean(signal?.aborted) };
}
