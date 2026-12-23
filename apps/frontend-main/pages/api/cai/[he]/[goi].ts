import type { NextApiRequest, NextApiResponse } from 'next';
import { scriptCai } from '../../../../lib/lenhCai';

// `/win/<gói>` và `/linux/<gói>` (rewrite ở next.config.js) - xem lib/lenhCai.ts.
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  const { he, goi } = req.query;
  const than = typeof he === 'string' && typeof goi === 'string' ? scriptCai(he, goi) : null;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Cache-Control', 'no-cache');
  if (!than)
    return res.status(404).send('Ten goi khong hop le. Xem: https://tsumind.com/install\n');
  return res.status(200).send(than);
}
