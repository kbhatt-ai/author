import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/subscribe.js';

const subscription = {
  name: 'प्रिया पाठक',
  email: 'reader@example.com',
  country: 'india',
  interests: ['stories'],
  consent: true,
};

function createMockDatabase() {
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
          return null;
        },
        async run() {
          return { success: true };
        },
      };
      return statement;
    },
  };
}

function createContext({ method = 'POST', body = subscription } = {}) {
  const database = createMockDatabase();
  const request = new Request('https://example.com/api/subscribe', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });

  return { request, env: { DB: database }, database };
}

test('Pages Function accepts a valid subscription', async () => {
  const context = createContext();
  const response = await onRequest(context);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, created: true });
  assert.equal(context.database.calls.length, 2);
});

test('Pages Function rejects other methods', async () => {
  const context = createContext({ method: 'GET' });
  const response = await onRequest(context);

  assert.equal(response.status, 405);
  assert.equal(response.headers.get('Allow'), 'POST');
});

test('Pages Function returns validation errors', async () => {
  const context = createContext({ body: { ...subscription, consent: false } });
  const response = await onRequest(context);
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error, 'कृपया फॉर्म की जानकारी जाँचें।');
  assert.ok(body.fields.consent);
});

test('Pages Function rejects malformed JSON', async () => {
  const context = createContext({ body: '{' });
  const response = await onRequest(context);

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'अमान्य निवेदन।' });
});
