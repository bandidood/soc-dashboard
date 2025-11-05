# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

**SOC Dashboard** is a real-time security operations center dashboard for monitoring security alerts and analytics. The application uses a microservices architecture with:
- **Backend**: Node.js/TypeScript with Express, Socket.IO for WebSocket communication
- **Frontend**: React 18/TypeScript with Vite, Tailwind CSS
- **Infrastructure**: Redis pub/sub for message brokering, Docker containerization

## Development Commands

### Backend (Node.js/TypeScript)
```bash
cd backend
npm install                # Install dependencies
npm run dev                # Start development server (port 3000)
npm run build              # Compile TypeScript to JavaScript
npm start                  # Run production build
npm test                   # Run tests (not yet implemented)
```

### Frontend (React/Vite)
```bash
cd frontend
npm install                # Install dependencies
npm run dev                # Start Vite dev server (port 5173)
npm run build              # Build for production
npm run preview            # Preview production build
npm run lint               # Run ESLint
```

### Docker
```bash
# Full stack with all services
docker-compose up --build  # Build and start all services
docker-compose up -d       # Run in background
docker-compose down        # Stop all services

# Individual services
docker-compose up redis    # Start only Redis
docker-compose logs backend # View backend logs
```

### Redis
```bash
redis-server               # Start Redis locally
redis-cli                  # Connect to Redis CLI
```

## Architecture

### Communication Flow
```
External Sources → Redis Pub/Sub → Backend (AlertService) → Socket.IO → Frontend
```

**Key Pattern**: Alert ingestion happens via Redis pub/sub channels. The backend subscribes to `security-alerts` and `threat-intel` channels, processes alerts through `AlertService`, and broadcasts them to connected clients via Socket.IO.

### Backend Services

1. **AlertService** (`backend/src/services/AlertService.ts`)
   - Manages in-memory alert storage using `Map<string, Alert>`
   - Processes incoming alerts and broadcasts via Socket.IO
   - Handles alert acknowledgement and filtering
   - Emits to rooms: `alerts-{source}` for source-specific subscriptions

2. **AnalyticsService** (`backend/src/services/AnalyticsService.ts`)
   - Maintains alert history (max 10,000 records)
   - Generates predictions based on alert patterns
   - Provides time-range based analytics (1h, 6h, 24h, 7d)
   - Pattern detection: alert surge, attack campaigns, severity trends

### Frontend Architecture

**State Management**: Uses React hooks - `useWebSocket` custom hook manages Socket.IO connection and alert state.

**Real-time Updates**: Frontend automatically subscribes to alert sources: `['ids', 'ips', 'firewall', 'siem', 'edr']` on connection.

**Components**:
- `App.tsx`: Main container with header and alert list
- `AlertCard.tsx`: Individual alert display with acknowledgement
- `StatsDashboard.tsx`: Analytics visualization
- `useWebSocket.ts`: WebSocket connection management and alert state

## Environment Configuration

### Backend `.env`
```env
NODE_ENV=development
PORT=3000
REDIS_URL=redis://localhost:6379
FRONTEND_URL=http://localhost:5173
LOG_LEVEL=info
```

### Frontend `.env`
```env
VITE_API_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:3000
```

## API Endpoints

### REST API
- `GET /health` - Health check
- `GET /api/alerts?limit=100&severity=critical` - Fetch alerts
- `GET /api/analytics/summary?timeRange=24h` - Analytics summary
- `GET /api/analytics/predictions` - Threat predictions
- `POST /api/alerts/ingest` - Ingest new alert (publishes to Redis)

### WebSocket Events

**Client → Server:**
- `subscribe-alerts` - Subscribe to alert sources
- `request-analytics` - Request analytics data
- `acknowledge-alert` - Acknowledge an alert

**Server → Client:**
- `new-alert` - New alert received
- `critical-alert` - Critical severity alert
- `alert-acknowledged` - Alert was acknowledged
- `analytics-data` - Analytics response
- `threat-intel` - Threat intelligence data
- `source-alert` - Source-specific alert (to room subscribers)

## Testing Alerts

Send test alerts to the system:
```bash
curl -X POST http://localhost:3000/api/alerts/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "id": "test-001",
    "timestamp": "'$(date -u +%Y-%m-%dT%H:%M:%SZ)'",
    "source": "ids",
    "severity": "critical",
    "title": "SQL Injection Attempt",
    "description": "SQL injection detected on login form",
    "sourceIp": "203.0.113.10",
    "destinationIp": "192.168.1.50",
    "attackType": "sql-injection"
  }'
```

Publish directly to Redis:
```javascript
const redis = require('redis');
const client = redis.createClient({ url: 'redis://localhost:6379' });
await client.connect();
await client.publish('security-alerts', JSON.stringify(alertData));
```

## Development Workflow

1. **Start Redis**: `redis-server` or use Docker
2. **Start Backend**: `cd backend && npm run dev`
3. **Start Frontend**: `cd frontend && npm run dev`
4. **Access**: Frontend at `http://localhost:5173`, Backend at `http://localhost:3000`

**Alternatively**, use Docker Compose to run all services:
```bash
docker-compose up --build
```

## Type System

**Alert Types** (`backend/src/types/Alert.ts`):
- `AlertSeverity`: low, medium, high, critical
- `AlertSource`: ids, ips, firewall, antivirus, siem, edr, threat-intel
- `Alert`: Main alert interface with timestamp, source, severity, IPs, attack type
- `ThreatIntel`: Threat intelligence with IOCs
- `AnalyticsSummary`: Aggregated statistics
- `Prediction`: ML-based predictions

**Frontend types** mirror backend types in `frontend/src/types/Alert.ts`.

## Logging

Backend uses Winston logger (`backend/src/utils/logger.ts`):
- Logs to console and `backend/logs/` directory
- Log levels: error, warn, info, debug
- Configured via `LOG_LEVEL` environment variable

## Deployment

**Production URL**: https://soc-dashboard.johann-lebel.fr

**Coolify CI/CD**: Deployment configured in `.coolify/deploy.yml`
- Builds: backend, frontend, redis services
- Health checks on backend (`/health` endpoint)
- Nginx reverse proxy for frontend

## Key Implementation Notes

- **Alert Storage**: In-memory only (no persistence) - alerts stored in `Map` in `AlertService`
- **Analytics History**: Limited to 10,000 alerts in memory
- **WebSocket Reconnection**: Client auto-reconnects with 5 attempts, 1s delay
- **Old Alert Cleanup**: Manual cleanup via `AlertService.clearOldAlerts(daysToKeep)`
- **Time Ranges**: Parsed as `{number}{h|d}` format (e.g., "24h", "7d")
- **CORS**: Configured for `FRONTEND_URL` environment variable
- **No Authentication**: JWT auth mentioned in README but not implemented

## Common Development Patterns

When adding new alert sources:
1. Add to `AlertSource` enum in `types/Alert.ts`
2. Update frontend subscription in `useWebSocket.ts` (line 27)
3. External systems publish to `security-alerts` Redis channel

When adding analytics:
1. Add methods to `AnalyticsService`
2. Expose via REST endpoint in `server.ts`
3. Add fetching logic in frontend `App.tsx` or components

When adding WebSocket events:
1. Add handler in `server.ts` `io.on('connection')` block
2. Add emitter in appropriate service
3. Add listener in `useWebSocket.ts` hook
