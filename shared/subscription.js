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
