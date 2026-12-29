/** The reminder email switch on the server; null when it could not be read. */
export async function fetchReminders(): Promise<boolean | null> {
  try {
    const res = await fetch('/api/account/email-reminders', { cache: 'no-store' });
    return res.ok ? Boolean((await res.json()).data.on) : null;
  } catch {
    return null;
  }
}

export async function saveReminders(on: boolean): Promise<boolean> {
  const res = await fetch('/api/account/email-reminders', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ on }),
  }).catch(() => null);
  return Boolean(res?.ok);
}
