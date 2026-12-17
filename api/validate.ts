import type { VercelRequest, VercelResponse } from '@vercel/node';
import { validateBbmd } from '../shared/bbmd.ts';

const MAX_BYTES = 4 * 1024 * 1024; // Matches B-box 4 MiB module fetch limit

export default function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let raw = '';
  if (typeof req.body === 'string') {
    raw = req.body;
  } else if (req.body && typeof req.body === 'object') {
    if (typeof (req.body as { content?: unknown }).content === 'string') {
      raw = (req.body as { content: string }).content;
    } else {
      raw = JSON.stringify(req.body);
    }
  }

  if (Buffer.byteLength(raw, 'utf8') > MAX_BYTES) {
    return res.status(413).json({ error: 'Module exceeds B-box 4 MiB size limit.' });
  }

  const result = validateBbmd(raw);
  return res.status(result.valid ? 200 : 422).json({
    valid: result.valid,
    supported: result.supported,
    name: result.name,
    description: result.description,
    counts: result.counts,
    totalEntries: result.totalEntries,
    hasScripts: result.hasScripts,
    hasPanel: result.hasPanel,
    hasMitm: result.hasMitm,
    panels: result.panels,
    sections: result.sections,
    errors: result.errors,
    warnings: result.warnings,
  });
}
