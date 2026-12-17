import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import handler from '../../api/leadfeed.mjs';

const t = new Date('2026-12-17T06:00:00.000Z');
const day = 86_400_000;
const script = readFileSync(new URL('./Code.gs', import.meta.url), 'utf8');
const core = runInNewContext(script + '\n({ COL, mergeFeed_, refreshDrafts_, recordStatus_, textCell_ })');
const { COL, mergeFeed_, refreshDrafts_, recordStatus_ } = core;
const dummyLead = { id: 'sample-001', at: t.toISOString(), name: 'Test Buyer',
  email: 'buyer@example.test', message: '=1+1', source: 'pilot', campaign: 'test', status: 'new' };
const rows = [];

mergeFeed_(rows, [dummyLead, dummyLead], t);
mergeFeed_(rows, [dummyLead], t);
assert.equal(rows.length, 1, 'Duplicate posts and sync runs create one row');
const [lead] = rows;
assert.equal(lead[COL.message], "'=1+1", 'Formula-like visitor text stays literal');
refreshDrafts_(rows, t);
assert.match(lead[COL.draft], /Thanks for getting in touch/);
lead[COL.count] = 1;
lead[COL.firstSent] = lead[COL.lastSent] = t;
refreshDrafts_(rows, new Date(+t + day));
assert.equal(lead[COL.draft], '', 'No email early');
refreshDrafts_(rows, new Date(+t + 2 * day));
assert.match(lead[COL.draft], /Following up/);
lead[COL.count] = 2;
lead[COL.lastSent] = new Date(+t + 2 * day);
refreshDrafts_(rows, new Date(+t + 5 * day));
assert.match(lead[COL.draft], /One last note/);
lead[COL.count] = 3;
refreshDrafts_(rows, new Date(+t + 20 * day));
assert.equal(lead[COL.draft], '', 'Three emails maximum');

for (const status of ['Replied', 'Booked', 'Won', 'Lost', 'Opted out']) {
  const fresh = [];
  mergeFeed_(fresh, [dummyLead], t);
  recordStatus_(fresh[0], status, t);
  refreshDrafts_(fresh, new Date(+t + 2 * day));
  assert.equal(fresh[0][COL.draft], '', status + ' stops follow-ups');
}
const optOut = [];
mergeFeed_(optOut, [dummyLead], t);
recordStatus_(optOut[0], 'Opted out', t);
mergeFeed_(optOut, [{ ...dummyLead, id: 'new-id' }], t);
refreshDrafts_(optOut, t);
assert.equal(optOut[1][COL.draft], '', 'Opt-out applies to future enquiries with the same address');
const adminState = [];
mergeFeed_(adminState, [dummyLead], t);
mergeFeed_(adminState, [{ id: dummyLead.id, status: 'spam' }], t);
refreshDrafts_(adminState, t);
assert.equal(adminState[0][COL.draft], '', 'Admin-marked spam stops drafts');

const initialEnv = { ...process.env };
const originalFetch = globalThis.fetch;
const testToken = 'example-test-token-with-no-production-access';
const request = async (presented = testToken) => {
  const response = { setHeader() {}, end(body) { this.body = JSON.parse(body); } };
  await handler({ method: 'GET', headers: { authorization: 'Bearer ' + presented } }, response);
  return response;
};
try {
  process.env.OSTENDIC_LEAD_SHEET_TOKEN = testToken;
  process.env.OSTENDIC_LEAD_SHEET_START_AT = t.toISOString();
  process.env.KV_REST_API_URL = 'https://stub.example.test';
  process.env.KV_REST_API_TOKEN = 'test-only';
  const oldItem = { ...dummyLead, id: 'old-001', at: new Date(+t - day).toISOString() };
  const spamItem = { ...dummyLead, id: 'spam-001', status: 'spam' };
  globalThis.fetch = async (_url, options) => {
    const [[operation]] = JSON.parse(options.body);
    if (operation === 'ZRANGE') return { ok: true, json: async () => [{ result: ['sample-001', 'old-001', 'spam-001'] }] };
    assert.equal(operation, 'MGET');
    return { ok: true, json: async () => [{ result: [
      JSON.stringify({ ...dummyLead, ua: 'Never export this' }), JSON.stringify(oldItem), JSON.stringify(spamItem)
    ] }] };
  };
  assert.equal((await request('incorrect')).statusCode, 401);
  assert.equal((await request()).statusCode, 200);
  const { items } = (await request()).body;
  assert.deepEqual(items.map(item => item.id), ['sample-001', 'spam-001']);
  assert.equal(items[0].source, 'pilot');
  assert.equal(items[0].ua, undefined);
  assert.deepEqual(items[1], { id: 'spam-001', status: 'spam' });
  process.env.OSTENDIC_LEAD_SHEET_START_AT = '';
  assert.equal((await request()).statusCode, 503);
} finally {
  process.env = initialEnv;
  globalThis.fetch = originalFetch;
}
console.log('Pass: private feed, pilot cutoff, duplicate detection, attribution, email schedule, stop conditions, and formula safety.');
