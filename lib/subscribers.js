import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { validateSubscription } from '../shared/subscription.js';

export { ValidationError, interestOptions, validateSubscription } from '../shared/subscription.js';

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
