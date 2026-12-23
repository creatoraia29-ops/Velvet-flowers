import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { authRouter } from './routes/auth.js';
import { bouquetsRouter } from './routes/bouquets.js';
import { checkoutRouter } from './routes/checkout.js';
import { webhooksRouter } from './routes/webhooks.js';
import { chatRouter } from './routes/chat.js';
import { adminRouter } from './routes/admin.js';
import { mcpClient } from './services/mcpClient.js';

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        origin === env.FRONTEND_URL ||
        origin === 'http://localhost:3000' ||
        origin === 'http://127.0.0.1:3000' ||
        origin.endsWith('.vercel.app')
      ) {
        callback(null, true);
      } else {
        callback(new Error('CORS policy: origin not allowed'));
      }
    },
    credentials: true,
  }),
);

// IMPORTANT: Stripe webhook MUST receive raw body BEFORE express.json()
app.use('/api/webhooks', express.raw({ type: 'application/json' }), webhooksRouter);

app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', async (_req, res) => {
  const mcp = await mcpClient.listTools();
  res.json({
    status: 'ok',
    service: 'velvet-backend',
    mcpConnected: mcp.connected,
    mcpToolsCount: mcp.tools.length,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/bouquets', bouquetsRouter);
app.use('/api/checkout', checkoutRouter);
app.use('/api/chat', chatRouter);
app.use('/api/admin', adminRouter);

// Global error handler
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled API Error:', err);
  res.status(500).json({
    error: err instanceof Error ? err.message : 'Внутренняя ошибка сервера Velvet',
  });
});

app.listen(env.PORT, () => {
  console.log(`🌸 Velvet Backend listening on http://localhost:${env.PORT}`);
});
