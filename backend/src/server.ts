import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from 'redis';
import logger from './utils/logger';
import { AlertService } from './services/AlertService';
import { AnalyticsService } from './services/AnalyticsService';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Redis setup
const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

const redisSubscriber = redisClient.duplicate();

// Services
const alertService = new AlertService(io);
const analyticsService = new AnalyticsService();

// Connect to Redis
(async () => {
  try {
    await redisClient.connect();
    await redisSubscriber.connect();
    logger.info('Connected to Redis');

    // Subscribe to alert channels
    await redisSubscriber.subscribe('security-alerts', (message) => {
      const alert = JSON.parse(message);
      alertService.processAlert(alert);
      analyticsService.recordAlert(alert);
    });

    await redisSubscriber.subscribe('threat-intel', (message) => {
      const threatData = JSON.parse(message);
      alertService.broadcastThreatIntel(threatData);
    });

  } catch (error) {
    logger.error('Redis connection error:', error);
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
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/alerts', async (req, res) => {
  try {
    const { limit = 100, severity } = req.query;
    const alerts = await alertService.getRecentAlerts(Number(limit), severity as string);
    res.json(alerts);
  } catch (error) {
    logger.error('Error fetching alerts:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/analytics/summary', async (req, res) => {
  try {
    const { timeRange = '24h' } = req.query;
    const summary = await analyticsService.getSummary(timeRange as string);
    res.json(summary);
  } catch (error) {
    logger.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/analytics/predictions', async (req, res) => {
  try {
    const predictions = await analyticsService.getPredictions();
    res.json(predictions);
  } catch (error) {
    logger.error('Error fetching predictions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/alerts/ingest', async (req, res) => {
  try {
    const alert = req.body;
    await redisClient.publish('security-alerts', JSON.stringify(alert));
    res.json({ success: true, message: 'Alert ingested' });
  } catch (error) {
    logger.error('Error ingesting alert:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, () => {
  logger.info(`🚀 SOC Dashboard server running on port ${PORT}`);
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
