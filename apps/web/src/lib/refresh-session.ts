const LOCK_NAME = 'refresh-session';

let pending: Promise<boolean> | null = null;

const sendRefresh = () =>
  fetch('/api/auth/refresh', { method: 'POST' }).then(
    ({ ok }) => ok,
    () => false,
  );

async function refreshOnce(): Promise<boolean> {
  if (!('locks' in navigator)) return sendRefresh();
  return navigator.locks.request(LOCK_NAME, sendRefresh);
}

export function refreshSession(): Promise<boolean> {
  pending ??= refreshOnce().finally(() => {
    pending = null;
  });
  return pending;
}
