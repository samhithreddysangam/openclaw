import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { loginHandler, authenticate } from './middleware/auth';
import * as whatsappService from './services/whatsapp';

// Load environment variables
dotenv.config();

// Import routes
import webhookRoutes from './routes/webhook';
import imageRoutes from './routes/image';
import userRoutes from './routes/user';
import analyticsRoutes from './routes/analytics';
import memoryRoutes from './routes/memory';
import groupsRoutes from './routes/groups';
import feedbackRoutes from './routes/feedback';

const app = express();
const PORT = parseInt(process.env.PORT || '3001');
const NODE_ENV = process.env.NODE_ENV || 'development';

// ============================================
// MIDDLEWARE
// ============================================
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Request logging
if (NODE_ENV === 'development') {
  app.use((req, _res, next) => {
    console.log(`📝 ${req.method} ${req.path}`);
    next();
  });
}

// ============================================
// HEALTH CHECK
// ============================================
app.get('/api/health', (_req, res) => {
  const botStatus = whatsappService.getBotStatus();
  res.json({
    success: true,
    message: 'AgriFriend API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: NODE_ENV,
    services: {
      whatsapp: botStatus.connected ? 'connected' : 'disconnected',
      database: 'checking...',
      chroma: 'checking...',
    },
  });
});

// ============================================
// AUTH ROUTES
// ============================================
app.post('/api/auth/login', loginHandler);

app.get('/api/auth/verify', authenticate, (req: any, res) => {
  res.json({
    success: true,
    data: {
      userId: req.userId,
      role: req.userRole,
    },
  });
});

// ============================================
// API ROUTES
// ============================================
app.use('/api/webhook', webhookRoutes);
app.use('/api/analyze', imageRoutes);
app.use('/api/user', userRoutes);
app.use('/api/users', userRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/memory', memoryRoutes);
app.use('/api/groups', groupsRoutes);
app.use('/api/feedback', feedbackRoutes);

// ============================================
// ERROR HANDLING
// ============================================
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  
  if (err.type === 'entity.too.large') {
    res.status(413).json({
      success: false,
      error: 'Request entity too large',
    });
    return;
  }

  res.status(err.status || 500).json({
    success: false,
    error: NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});

// ============================================
// START SERVER
// ============================================
async function startServer() {
  try {
    // Test database connection
    const { query } = await import('./config/database');
    await query('SELECT NOW()');
    console.log('✅ PostgreSQL connected');

    // Start server
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`
🌾 AgriFriend Backend Server
━━━━━━━━━━━━━━━━━━━━━━━━━
🚀 Server: http://0.0.0.0:${PORT}
📊 Health: http://localhost:${PORT}/api/health
🌐 Environment: ${NODE_ENV}
📱 WhatsApp bot starting...

Press Ctrl+C to stop
      `);
    });

    // Auto-start WhatsApp bot in production
    if (NODE_ENV === 'production' || process.env.START_WHATSAPP === 'true') {
      await whatsappService.startBot();
    }

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

export default app;
