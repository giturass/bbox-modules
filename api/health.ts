import type { VercelRequest, VercelResponse } from '@vercel/node';
import modulesBundle from './_modules.generated.json' with { type: 'json' };

export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-cache');
  return res.status(200).json({
    status: 'ok',
    runtime: 'serverless',
    format: 'b-box-module',
    version: 1,
    moduleCount: Object.keys(modulesBundle).length,
  });
}
