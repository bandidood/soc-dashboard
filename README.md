# SOC Dashboard

> Tableau de bord temps réel pour équipes SOC avec alertes intelligentes et analytics prédictifs

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-20.x-green.svg)
![TypeScript](https://img.shields.io/badge/typescript-5.x-blue.svg)

## 🚀 Fonctionnalités

- **Alertes en Temps Réel**: Réception et affichage instantané des alertes de sécurité via WebSocket
- **Intégration Multi-Sources**: Support IDS, IPS, Firewall, SIEM, EDR et threat intelligence
- **Analytics Prédictifs**: Moteur d'analyse pour prédire les tendances d'attaques
- **Dashboard Interactif**: Interface moderne avec statistiques et visualisations
- **Architecture Scalable**: Microservices avec Redis pub/sub pour haute performance

## 📋 Stack Technologique

### Backend
- **Node.js 20** avec TypeScript
- **Express.js** pour l'API REST
- **Socket.IO** pour WebSocket temps réel
- **Redis** pour pub/sub et cache
- **Winston** pour le logging

### Frontend
- **React 18** avec TypeScript
- **Vite** pour le build rapide
- **Tailwind CSS** pour le styling
- **Socket.IO Client** pour WebSocket
- **Lucide React** pour les icônes

### Déploiement
- **Docker** & Docker Compose
- **Coolify** pour CI/CD
- **Nginx** comme reverse proxy

## 🏗️ Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Sources   │────▶│    Redis    │────▶│   Backend   │
│  d'Alertes  │     │   Pub/Sub   │     │  (Node.js)  │
└─────────────┘     └─────────────┘     └──────┬──────┘
                                                │
                                         WebSocket
                                                │
                                          ┌─────▼──────┐
                                          │  Frontend  │
                                          │  (React)   │
                                          └────────────┘
```

## 🛠️ Installation

### Prérequis

- Node.js 20.x ou supérieur
- Redis 7.x
- Docker & Docker Compose (optionnel)

### Développement Local

1. **Cloner le repository**
```bash
git clone <repository-url>
cd soc-dashboard
```

2. **Configurer le Backend**
```bash
cd backend
npm install
cp .env.example .env
# Éditer .env avec vos configurations
```

3. **Configurer le Frontend**
```bash
cd ../frontend
npm install
cp .env.example .env
# Éditer .env avec vos configurations
```

4. **Démarrer Redis**
```bash
redis-server
```

5. **Démarrer le Backend**
```bash
cd backend
npm run dev
```

6. **Démarrer le Frontend**
```bash
cd frontend
npm run dev
```

L'application sera accessible sur `http://localhost:5173`

### Avec Docker Compose

```bash
# Construire et démarrer tous les services
docker-compose up --build

# En arrière-plan
docker-compose up -d

# Arrêter les services
docker-compose down
```

## 📡 API Documentation

### REST Endpoints

#### Health Check
```http
GET /health
```
Vérifie l'état du serveur

#### Récupérer les Alertes
```http
GET /api/alerts?limit=100&severity=critical
```
- `limit`: Nombre d'alertes (défaut: 100)
- `severity`: Filtrer par sévérité (low, medium, high, critical)

#### Statistiques Analytics
```http
GET /api/analytics/summary?timeRange=24h
```
- `timeRange`: 1h, 6h, 24h, 7d

#### Prédictions
```http
GET /api/analytics/predictions
```
Obtenir les prédictions de menaces

#### Ingérer une Alerte
```http
POST /api/alerts/ingest
Content-Type: application/json

{
  "id": "alert-123",
  "timestamp": "2025-10-28T10:00:00Z",
  "source": "ids",
  "severity": "high",
  "title": "Port Scan Detected",
  "description": "Multiple port scanning activity",
  "sourceIp": "192.168.1.100",
  "destinationIp": "10.0.0.1",
  "attackType": "port-scan"
}
```

### WebSocket Events

#### Client → Server

- `subscribe-alerts`: S'abonner aux sources d'alertes
- `request-analytics`: Demander des analytics
- `acknowledge-alert`: Acquitter une alerte

#### Server → Client

- `new-alert`: Nouvelle alerte reçue
- `critical-alert`: Alerte critique
- `alert-acknowledged`: Alerte acquittée
- `analytics-data`: Données analytics
- `threat-intel`: Intelligence sur menaces

## 🚢 Déploiement

### Sur Coolify

1. **Connecter votre repository Git**
2. **Configurer les variables d'environnement**
3. **Déployer via le fichier `.coolify/deploy.yml`**

URL de production: `https://soc-dashboard.johann-lebel.fr`

### Variables d'Environnement Production

#### Backend
```env
NODE_ENV=production
PORT=3000
REDIS_URL=redis://redis:6379
FRONTEND_URL=https://soc-dashboard.johann-lebel.fr
LOG_LEVEL=info
```

#### Frontend
```env
VITE_API_URL=https://soc-dashboard.johann-lebel.fr
VITE_SOCKET_URL=https://soc-dashboard.johann-lebel.fr
```

## 📊 Exemple d'Utilisation

### Envoyer une Alerte de Test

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

### Intégration Redis Pub/Sub

```javascript
// Publier des alertes via Redis
const redis = require('redis');
const client = redis.createClient({ url: 'redis://localhost:6379' });

await client.connect();
await client.publish('security-alerts', JSON.stringify(alertData));
```

## 🧪 Tests

```bash
# Backend
cd backend
npm test

# Frontend
cd frontend
npm test
```

## 📝 Structure du Projet

```
soc-dashboard/
├── backend/
│   ├── src/
│   │   ├── server.ts          # Point d'entrée
│   │   ├── services/          # Services métier
│   │   ├── types/             # Types TypeScript
│   │   └── utils/             # Utilitaires
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/        # Composants React
│   │   ├── hooks/             # Custom hooks
│   │   ├── types/             # Types TypeScript
│   │   └── App.tsx            # Composant principal
│   ├── Dockerfile
│   └── package.json
├── .coolify/
│   └── deploy.yml             # Config Coolify
├── docker-compose.yml
└── README.md
```

## 🔒 Sécurité

- Authentification via tokens JWT (à implémenter)
- Validation des entrées
- Rate limiting sur API
- CORS configuré
- HTTPS en production

## 🤝 Contribution

Les contributions sont les bienvenues ! N'hésitez pas à ouvrir une issue ou une pull request.

## 📄 License

MIT License - voir le fichier [LICENSE](LICENSE) pour plus de détails.

## 👤 Auteur

**Johann Lebel**
- Website: https://johann-lebel.fr
- GitHub: [@johann-lebel](https://github.com/johann-lebel)

## 🙏 Remerciements

- [Socket.IO](https://socket.io/) pour le WebSocket
- [Redis](https://redis.io/) pour pub/sub
- [Tailwind CSS](https://tailwindcss.com/) pour le styling
- [Coolify](https://coolify.io/) pour l'hébergement

---

⭐️ Si ce projet vous aide, n'hésitez pas à lui donner une étoile !
