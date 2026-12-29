/**
 * Worker entry: the OpenNext app, plus the daily reminder emails (cron in wrangler.jsonc).
 * Plain JS on purpose: a .ts file here would pull the generated .open-next bundle into the type check.
 */
import app from './.open-next/worker.js';
import { runReminders } from './lib/email/reminders';

export * from './.open-next/worker.js';

const worker = {
  fetch: app.fetch,
  async scheduled(_event, env) {
    console.log(`reminders sent: ${await runReminders(env)}`);
  },
};
export default worker;
