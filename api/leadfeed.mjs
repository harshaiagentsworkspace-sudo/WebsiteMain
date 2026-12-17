import { createHash, timingSafeEqual } from 'node:crypto';
import { env, send } from './admin/_lib.mjs';
import { listEnquiries, storeKind } from './admin/_store.mjs';

const digest = value => createHash('sha256').update(value).digest();

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  const token = env('OSTENDIC_LEAD_SHEET_TOKEN');
  const since = Date.parse(env('OSTENDIC_LEAD_SHEET_START_AT'));
  if (token.length < 32 || !Number.isFinite(since) || storeKind() === 'none') {
    return send(res, 503, { error: 'Lead feed is not configured' });
  }

  const presented = String(req.headers.authorization || '');
  if (!timingSafeEqual(digest(presented), digest('Bearer ' + token))) {
    return send(res, 401, { error: 'Unauthorized' });
  }

  try {
    const enquiries = await listEnquiries();
    const items = enquiries
      .filter(e => Date.parse(e.at) >= since)
      .map(({ id, at, name, email, phone, company, interest, budget, message, page, source, campaign, status }) => status === 'spam' ? { id, status } : ({
        id, at, name, email, phone, company, interest, budget, message, page,
        source: source || 'direct / unknown', campaign: campaign || '', status,
      }));
    return send(res, 200, { items, windowFull: enquiries.length >= 1000 });
  } catch {
    return send(res, 502, { error: 'Could not read enquiries' });
  }
}
