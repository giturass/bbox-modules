import type { VercelRequest, VercelResponse } from '@vercel/node';
import modulesBundle from './_modules.generated.json' with { type: 'json' };

type GeneratedMap = Record<string, { slug: string; name: string; rawJson: string }>;
const MODULES = modulesBundle as GeneratedMap;

export default function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const slug = typeof req.query.slug === 'string' ? req.query.slug.trim().replace(/\.bbmd$/i, '') : '';
  if (!slug || !MODULES[slug]) {
    return res.status(404).json({ error: 'B-box .bbmd module not found' });
  }

  const item = MODULES[slug];
  const formatted = JSON.stringify(JSON.parse(item.rawJson), null, 2) + '\n';
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `inline; filename="${item.slug}.bbmd"`);
  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=86400');
  return res.status(200).send(formatted);
}
