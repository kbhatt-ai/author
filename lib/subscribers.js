import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const interestOptions = ['stories', 'blog', 'book-news'];
const countryOptions = ['india', 'abroad', 'unspecified'];

export class ValidationError extends Error {
  constructor(fields) {
    super('Invalid subscription');
    this.name = 'ValidationError';
    this.fields = fields;
  }
}

export function validateSubscription(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError({ form: 'Invalid request' });
  }

  const fields = {};
  const name = typeof input.name === 'string' ? input.name.trim().replace(/\s+/g, ' ') : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const country = typeof input.country === 'string' ? input.country : '';
  const interests = Array.isArray(input.interests) ? [...new Set(input.interests)] : [];

  if (name.length < 2 || name.length > 80 || /[\u0000-\u001f]/.test(name)) {
    fields.name = 'Name must be between 2 and 80 characters';
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fields.email = 'Enter a valid email address';
  }
  if (!countryOptions.includes(country)) {
    fields.country = 'Choose a valid country option';
  }
  if (
    interests.length === 0 ||
    interests.length > interestOptions.length ||
    interests.some((interest) => !interestOptions.includes(interest))
  ) {
    fields.interests = 'Choose at least one valid interest';
  }
  if (input.consent !== true) {
    fields.consent = 'Consent is required';
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError(fields);
  }

  return { name, email, country, interests, consent: true };
}

export class SubscriberStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.queue = Promise.resolve();
  }

  async read() {
    try {
      const content = await readFile(this.filePath, 'utf8');
      const records = JSON.parse(content);
      return Array.isArray(records) ? records : [];
    } catch (error) {
      if (error.code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  async write(records) {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.${process.pid}.${randomUUID()}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
    await rename(temporaryPath, this.filePath);
  }

  add(input) {
    const operation = this.queue.then(async () => {
      const subscription = validateSubscription(input);
      const records = await this.read();
      const now = new Date().toISOString();
      const existingIndex = records.findIndex((record) => record.email === subscription.email);
      let created = false;
      let record;

      if (existingIndex === -1) {
        record = {
          id: randomUUID(),
          ...subscription,
          consentAt: now,
          createdAt: now,
          updatedAt: now,
        };
        records.push(record);
        created = true;
      } else {
        record = {
          ...records[existingIndex],
          name: subscription.name,
          country: subscription.country,
          interests: subscription.interests,
          consentAt: now,
          updatedAt: now,
        };
        records[existingIndex] = record;
      }

      await this.write(records);
      return { record, created };
    });

    this.queue = operation.catch(() => {});
    return operation;
  }
}
