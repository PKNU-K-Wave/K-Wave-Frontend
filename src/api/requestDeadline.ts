export const CATALOG_TIMEOUT_MS = 15_000;

export async function withRequestDeadline<T>(operation: (signal: AbortSignal) => Promise<T>, caller?: AbortSignal, timeout = CATALOG_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  const abort = () => controller.abort(caller?.reason);
  if (caller?.aborted) abort();
  else caller?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => controller.abort(new DOMException('The request timed out.', 'TimeoutError')), timeout);
  try { controller.signal.throwIfAborted(); return await operation(controller.signal); }
  finally { clearTimeout(timer); caller?.removeEventListener('abort', abort); }
}
