import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from 'redis';
import logger from './utils/logger';
import { AlertService } from './services/AlertService';
import { AnalyticsService } from './services/AnalyticsService';
import { validateEnv } from './schemas/env.schema';
import { validateBody, validateQuery } from './middleware/validation.middleware';
import { errorHandler, asyncHandler } from './middleware/error.middleware';
import { createRateLimiter, alertIngestLimiter } from './middleware/rateLimit.middleware';
import { alertIngestSchema, alertQuerySchema, analyticsQuerySchema } from './schemas/alert.schema';

dotenv.config();

// Validate environment variables
const env = validateEnv();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: env.FRONTEND_URL,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: env.FRONTEND_URL,
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(createRateLimiter(
  env.RATE_LIMIT_WINDOW_MS,
  env.RATE_LIMIT_MAX_REQUESTS
));

// Redis setup
const redisClient = createClient({
  url: env.REDIS_URL,
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        logger.error('Max Redis reconnection attempts reached');
        return new Error('Max reconnection attempts reached');
      }
      return Math.min(retries * 100, 3000);
    }
  }
});

const redisSubscriber = redisClient.duplicate();

// Redis error handling
redisClient.on('error', (err) => {
  logger.error('Redis client error:', err);
});

redisSubscriber.on('error', (err) => {
  logger.error('Redis subscriber error:', err);
});

// Services
const alertService = new AlertService(io);
const analyticsService = new AnalyticsService();

// Connect to Redis
(async () => {
  try {
    await redisClient.connect();
    await redisSubscriber.connect();
    logger.info('✅ Connected to Redis');

    // Subscribe to alert channels with error handling
    await redisSubscriber.subscribe('security-alerts', (message) => {
      try {
        const alert = JSON.parse(message);
        const validated = alertIngestSchema.parse(alert);
        alertService.processAlert({
          ...validated,
          timestamp: new Date(validated.timestamp),
          acknowledged: false
        });
        analyticsService.recordAlert({
          ...validated,
          timestamp: new Date(validated.timestamp),
          acknowledged: false
        });
      } catch (error) {
        logger.error('Error processing alert from Redis:', error);
      }
    });

    await redisSubscriber.subscribe('threat-intel', (message) => {
      try {
        const threatData = JSON.parse(message);
        alertService.broadcastThreatIntel(threatData);
      } catch (error) {
        logger.error('Error processing threat intel from Redis:', error);
      }
    });

  } catch (error) {
    logger.error('❌ Redis connection error:', error);
    process.exit(1);
  }
})();

// WebSocket connection handling
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);

  socket.on('subscribe-alerts', (sources: string[]) => {
    sources.forEach(source => {
      socket.join(`alerts-${source}`);
    });
    logger.info(`Client ${socket.id} subscribed to: ${sources.join(', ')}`);
  });

  socket.on('request-analytics', async (timeRange: string) => {
    const analytics = await analyticsService.getAnalytics(timeRange);
    socket.emit('analytics-data', analytics);
  });

  socket.on('acknowledge-alert', async (alertId: string) => {
    await alertService.acknowledgeAlert(alertId);
    io.emit('alert-acknowledged', alertId);
  });

  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

// REST API endpoints
app.get('/health', asyncHandler(async (req: express.Request, res: express.Response) => {
  const redisHealthy = redisClient.isOpen && redisSubscriber.isOpen;
  const status = redisHealthy ? 'ok' : 'degraded';

  res.status(redisHealthy ? 200 : 503).json({
    status,
    timestamp: new Date().toISOString(),
    services: {
      redis: redisHealthy ? 'connected' : 'disconnected'
    }
  });
}));

app.get('/api/alerts',
  validateQuery(alertQuerySchema),
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { limit = 100, severity } = req.query as any;
    const alerts = await alertService.getRecentAlerts(limit, severity);
    res.json({
      success: true,
      count: alerts.length,
      data: alerts
    });
  })
);

app.get('/api/analytics/summary',
  validateQuery(analyticsQuerySchema),
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const { timeRange = '24h' } = req.query as any;
    const summary = await analyticsService.getSummary(timeRange);
    res.json({
      success: true,
      data: summary
    });
  })
);

app.get('/api/analytics/predictions',
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const predictions = await analyticsService.getPredictions();
    res.json({
      success: true,
      count: predictions.length,
      data: predictions
    });
  })
);

app.post('/api/alerts/ingest',
  alertIngestLimiter,
  validateBody(alertIngestSchema),
  asyncHandler(async (req: express.Request, res: express.Response) => {
    const alert = req.body;

    if (!redisClient.isOpen) {
      logger.error('Redis not connected, cannot ingest alert');
      return res.status(503).json({
        error: 'Service unavailable',
        message: 'Alert ingestion temporarily unavailable'
      });
    }

    await redisClient.publish('security-alerts', JSON.stringify(alert));
    logger.info('Alert ingested successfully', { alertId: alert.id });

    res.status(201).json({
      success: true,
      message: 'Alert ingested successfully',
      alertId: alert.id
    });
  })
);

// 404 handler
app.use((req: express.Request, res: express.Response) => {
  res.status(404).json({
    error: 'Not found',
    message: `Route ${req.method} ${req.path} not found`
  });
});

// Global error handler (must be last)
app.use(errorHandler);

httpServer.listen(env.PORT, () => {
  logger.info(`🚀 SOC Dashboard server running on port ${env.PORT}`);
  logger.info(`📊 Environment: ${env.NODE_ENV}`);
  logger.info(`🔗 Redis: ${env.REDIS_URL}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await redisClient.quit();
  await redisSubscriber.quit();
  httpServer.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});
