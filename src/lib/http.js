// Tiny fetch helper shared by the free public APIs the Grimoire consults
// (Open Library, Open-Meteo, wger). None of them need a key or an account.
//
// Every request times out, and every failure comes back as an ApiError whose
// message is safe to show the user as-is. If the caller cancels (unmount,
// a newer search), the original AbortError is rethrown so the caller can
// recognise it with isAbort() and stay quiet.

export class ApiError extends Error {
  constructor(message, { status = 0, offline = false } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.offline = offline;
  }
}

export const isAbort = (e) => e?.name === "AbortError";

export async function getJSON(url, { timeoutMs = 10000, signal } = {}) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new ApiError("You're offline — this needs a connection.", { offline: true });
  }

  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, timeoutMs);
  const relay = () => ctrl.abort();
  if (signal) {
    if (signal.aborted) ctrl.abort();
    else signal.addEventListener("abort", relay, { once: true });
  }

  let res;
  try {
    res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
  } catch (e) {
    if (signal?.aborted) throw e; // cancelled by the caller — nothing to show
    if (timedOut) throw new ApiError("That took too long — try again in a moment.");
    throw new ApiError("Couldn't reach the service — check your connection.", { offline: true });
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener("abort", relay);
  }

  if (res.status === 429) throw new ApiError("The service is busy — try again in a minute.", { status: 429 });
  if (!res.ok) throw new ApiError(`The service answered with an error (${res.status}).`, { status: res.status });
  try {
    return await res.json();
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new ApiError("The service sent back something unexpected.");
  }
}
