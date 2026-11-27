import { createApiApp } from '../server/createApiApp.ts';

const apiApp = createApiApp();

export default function handler(req: any, res: any) {
  // Normalize URL when Vercel rewrites /api/(.*) -> /api/index?__path=$1
  if (req.query && typeof req.query.__path === 'string') {
    const rawPath = req.query.__path.replace(/^\/+/, '');
    const urlObj = new URL(req.url || '/api', 'http://localhost');
    urlObj.searchParams.delete('__path');
    const qs = urlObj.searchParams.toString();
    req.url = `/api/${rawPath}${qs ? `?${qs}` : ''}`;
  }
  return apiApp(req, res);
}
