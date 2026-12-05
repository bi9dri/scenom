import { handoutSecretsInvestigation, minimalOpenInvestigation } from '@scenom/ir/fixtures';
import { Hono } from 'hono';
import { createAuth, type AuthInstance } from './auth.js';
import type { WorkerEnv } from './env.js';

const app = new Hono<{
  Bindings: WorkerEnv;
  Variables: {
    auth: AuthInstance;
  };
}>();

app.use('/api/auth/*', async (c, next) => {
  const auth = createAuth(c.env, (promise) => {
    c.executionCtx.waitUntil(promise);
  });
  c.set('auth', auth);
  await next();
});

app.on(['GET', 'POST'], '/api/auth/*', (c) => {
  return c.get('auth').handler(c.req.raw);
});

app.get('/api/health', (c) => {
  return c.json({
    status: 'ok',
    service: 'scenom',
  });
});

app.get('/api/fixtures', (c) => {
  return c.json({
    fixtures: [minimalOpenInvestigation, handoutSecretsInvestigation],
  });
});

export default app;
