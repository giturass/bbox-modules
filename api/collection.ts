import type { VercelRequest, VercelResponse } from '@vercel/node';
import { mergeBbmdModules } from '../shared/bbmd.ts';
import modulesBundle from './_modules.generated.json' with { type: 'json' };

type GeneratedMap = Record<string, { slug: string; name: string; rawJson: string }>;
const MODULES = modulesBundle as GeneratedMap;

function setCommonHeaders(res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  setCommonHeaders(res);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawIds = Array.isArray(req.query.ids) ? req.query.ids.join(',') : (req.query.ids ?? '');
  const slugs = [
    ...new Set(
      rawIds
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];

  if (slugs.length === 0) {
    return res.status(400).json({
      error: 'Missing query parameter "ids". Example: /api/collection.bbmd?ids=ad-dns-shield,httpdns-block',
    });
  }
  if (slugs.length > 50) {
    return res.status(400).json({ error: 'Too many modules requested (max 50).' });
  }

  const sources = [];
  const missing: string[] = [];
  for (const slug of slugs) {
    const found = MODULES[slug];
    if (!found) missing.push(slug);
    else sources.push(found);
  }

  if (missing.length > 0) {
    return res.status(404).json({
      error: `Unknown .bbmd module slug(s): ${missing.join(', ')}`,
    });
  }

  const customName =
    typeof req.query.name === 'string' && req.query.name.trim()
      ? req.query.name.trim().slice(0, 80)
      : undefined;

  try {
    const merged = mergeBbmdModules(sources, { name: customName });
    if (!merged.validation.valid) {
      return res.status(422).json({
        error: 'Merged .bbmd failed validation',
        details: merged.validation.errors,
      });
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="bbox-collection.bbmd"');
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=86400');
    return res.status(200).send(merged.json);
  } catch (err) {
    return res.status(422).json({
      error: err instanceof Error ? err.message : 'Failed to merge .bbmd modules',
    });
  }
}
