import { saveD1Subscription } from '../../lib/d1-subscribers.js';
import { ValidationError } from '../../shared/subscription.js';

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

function json(payload, status = 200, extraHeaders = {}) {
  return Response.json(payload, {
    status,
    headers: { ...securityHeaders, ...extraHeaders },
  });
}

export async function onRequest(context) {
  if (context.request.method !== 'POST') {
    return json({ error: 'विधि अनुमत नहीं है।' }, 405, { Allow: 'POST' });
  }

  const contentLength = Number(context.request.headers.get('content-length') || 0);
  if (contentLength > 16384) {
    return json({ error: 'निवेदन बहुत बड़ा है।' }, 413);
  }

  try {
    const payload = await context.request.json();
    const result = await saveD1Subscription(context.env.DB, payload);
    return json({ ok: true, created: result.created });
  } catch (error) {
    if (error instanceof ValidationError) {
      return json(
        { error: 'कृपया फॉर्म की जानकारी जाँचें।', fields: error.fields },
        400,
      );
    }
    if (error instanceof SyntaxError) {
      return json({ error: 'अमान्य निवेदन।' }, 400);
    }

    console.error(error);
    return json({ error: 'अभी सदस्यता नहीं हो सकी। कृपया फिर कोशिश करें।' }, 500);
  }
}
