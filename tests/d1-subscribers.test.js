import test from 'node:test';
import assert from 'node:assert/strict';
import { saveD1Subscription } from '../lib/d1-subscribers.js';

const subscription = {
  name: 'प्रिया पाठक',
  email: 'reader@example.com',
  country: 'india',
  interests: ['stories', 'blog'],
  consent: true,
};

function createMockDatabase({ existing = null } = {}) {
  const calls = [];

  return {
    calls,
    prepare(sql) {
      const call = { sql, params: [] };
      calls.push(call);
      const statement = {
        bind(...params) {
          call.params = params;
          return statement;
        },
        async first() {
          return existing;
        },
        async run() {
          return { success: true };
        },
      };
      return statement;
    },
  };
}

test('saveD1Subscription inserts a new subscriber', async () => {
  const database = createMockDatabase();
  const result = await saveD1Subscription(database, subscription);

  assert.equal(result.created, true);
  assert.equal(database.calls.length, 2);
  assert.match(database.calls[0].sql, /SELECT id FROM subscribers/);
  assert.match(database.calls[1].sql, /INSERT INTO subscribers/);
  assert.match(database.calls[1].sql, /ON CONFLICT\(email\)/);
  assert.equal(database.calls[1].params[2], 'reader@example.com');
  assert.deepEqual(JSON.parse(database.calls[1].params[4]), ['stories', 'blog']);
  assert.equal(database.calls[1].params[5], 1);
});

test('saveD1Subscription updates a returning subscriber', async () => {
  const database = createMockDatabase({ existing: { id: 'existing-id' } });
  const result = await saveD1Subscription(database, subscription);

  assert.equal(result.created, false);
  assert.equal(database.calls.length, 2);
  assert.match(database.calls[1].sql, /ON CONFLICT\(email\) DO UPDATE/);
});

test('saveD1Subscription validates before querying', async () => {
  const database = createMockDatabase();

  await assert.rejects(
    () => saveD1Subscription(database, { ...subscription, consent: false }),
    /Invalid subscription/,
  );
  assert.equal(database.calls.length, 0);
});

test('saveD1Subscription requires a D1 binding', async () => {
  await assert.rejects(
    () => saveD1Subscription(null, subscription),
    /D1 database binding is missing/,
  );
});
