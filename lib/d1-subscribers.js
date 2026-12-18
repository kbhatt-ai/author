import { validateSubscription } from '../shared/subscription.js';

export async function saveD1Subscription(database, input) {
  if (!database || typeof database.prepare !== 'function') {
    throw new Error('D1 database binding is missing');
  }

  const subscription = validateSubscription(input);
  const now = new Date().toISOString();
  const existing = await database
    .prepare('SELECT id FROM subscribers WHERE email = ?')
    .bind(subscription.email)
    .first();

  await database
    .prepare(
      `INSERT INTO subscribers (
        id, name, email, country, interests, consent, consent_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(email) DO UPDATE SET
        name = excluded.name,
        country = excluded.country,
        interests = excluded.interests,
        consent = 1,
        consent_at = excluded.consent_at,
        updated_at = excluded.updated_at`,
    )
    .bind(
      globalThis.crypto.randomUUID(),
      subscription.name,
      subscription.email,
      subscription.country,
      JSON.stringify(subscription.interests),
      1,
      now,
      now,
      now,
    )
    .run();

  return { created: !existing };
}
