/*
 * A resume picked or dropped on a public page, waiting for /ats-check to scan it.
 * Client-side navigation keeps this module in memory, so the File itself is handed
 * over: nothing is stored or uploaded until the scan page runs.
 */
let pending: File | null = null;

export function setPendingFile(file: File) {
  pending = file;
}

/** The waiting file, once: the next call returns null. */
export function takePendingFile(): File | null {
  const f = pending;
  pending = null;
  return f;
}
