import rateLimit from 'express-rate-limit';
import logger from '../utils/logger';

export const createRateLimiter = (windowMs: number, max: number) => {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      logger.warn('Rate limit exceeded', {
        ip: req.ip,
        path: req.path,
        method: req.method
      });
      res.status(429).json({
        error: 'Too many requests',
        message: 'Please try again later',
        retryAfter: Math.ceil(windowMs / 1000)
      });
    }
  });
};

// Stricter rate limit for alert ingestion
export const alertIngestLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // max 100 alerts per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Alert ingestion rate limit exceeded', {
      ip: req.ip
    });
    res.status(429).json({
      error: 'Too many alerts',
      message: 'Alert ingestion rate limit exceeded',
      retryAfter: 60
    });
  }
});
