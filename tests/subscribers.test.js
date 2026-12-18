import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { SubscriberStore, ValidationError, validateSubscription } from '../lib/subscribers.js';

const validSubscription = {
  name: '  प्रिया   पाठक ',
  email: ' READER@Example.COM ',
  country: 'india',
  interests: ['stories', 'blog'],
  consent: true,
};

test('validateSubscription normalizes valid input', () => {
  const result = validateSubscription(validSubscription);

  assert.equal(result.name, 'प्रिया पाठक');
  assert.equal(result.email, 'reader@example.com');
  assert.deepEqual(result.interests, ['stories', 'blog']);
  assert.equal(result.consent, true);
});

test('validateSubscription rejects invalid fields', () => {
  assert.throws(
    () => validateSubscription({ ...validSubscription, email: 'invalid', interests: [], consent: false }),
    (error) => {
      assert.ok(error instanceof ValidationError);
      assert.ok(error.fields.email);
      assert.ok(error.fields.interests);
      assert.ok(error.fields.consent);
      return true;
    },
  );
});

test('SubscriberStore adds and updates one subscriber', async (context) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'author-store-'));
  context.after(() => rm(directory, { recursive: true, force: true }));
  const filePath = path.join(directory, 'subscribers.json');
  const store = new SubscriberStore(filePath);

  const first = await store.add(validSubscription);
  const second = await store.add({
    ...validSubscription,
    name: 'नया नाम',
    country: 'abroad',
    interests: ['blog'],
  });

  assert.equal(first.created, true);
  assert.equal(second.created, false);
  const records = JSON.parse(await readFile(filePath, 'utf8'));
  assert.equal(records.length, 1);
  assert.equal(records[0].name, 'नया नाम');
  assert.equal(records[0].country, 'abroad');
  assert.deepEqual(records[0].interests, ['blog']);
});

test('SubscriberStore serializes concurrent signups', async (context) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'author-store-'));
  context.after(() => rm(directory, { recursive: true, force: true }));
  const filePath = path.join(directory, 'subscribers.json');
  const store = new SubscriberStore(filePath);

  await Promise.all([
    store.add({ ...validSubscription, email: 'one@example.com' }),
    store.add({ ...validSubscription, email: 'two@example.com' }),
  ]);

  const records = JSON.parse(await readFile(filePath, 'utf8'));
  assert.equal(records.length, 2);
});
