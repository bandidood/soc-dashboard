import { useEffect, useState } from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import { AlertCard } from './components/AlertCard';
import { StatsDashboard } from './components/StatsDashboard';
import { AnalyticsSummary } from './types/Alert';
import { Shield, Wifi, WifiOff } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function App() {
  const { connected, alerts, acknowledgeAlert } = useWebSocket();
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [timeRange, setTimeRange] = useState('24h');

  useEffect(() => {
    fetchSummary();
    const interval = setInterval(fetchSummary, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, [timeRange]);

  const fetchSummary = async () => {
    try {
      const response = await fetch(`${API_URL}/api/analytics/summary?timeRange=${timeRange}`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const result = await response.json();
      // Handle new API response structure
      setSummary(result.success ? result.data : result);
    } catch (error) {
      console.error('Error fetching summary:', error);
      // Keep previous summary on error
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-900 to-blue-700 text-white shadow-lg">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield size={32} />
              <div>
                <h1 className="text-2xl font-bold">SOC Dashboard</h1>
                <p className="text-sm text-blue-200">Surveillance Temps Réel des Menaces</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-3 py-2 rounded bg-blue-800 text-white border border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                <option value="1h">Dernière heure</option>
                <option value="6h">6 heures</option>
                <option value="24h">24 heures</option>
                <option value="7d">7 jours</option>
              </select>
              <div className="flex items-center gap-2">
                {connected ? (
                  <>
                    <Wifi size={20} className="text-green-400" />
                    <span className="text-sm">Connecté</span>
                  </>
                ) : (
                  <>
                    <WifiOff size={20} className="text-red-400" />
                    <span className="text-sm">Déconnecté</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-6">
        <StatsDashboard summary={summary} />

        {/* Alerts Section */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              Alertes Récentes ({alerts.length})
            </h2>
            <div className="text-sm text-gray-500">
              Mise à jour en temps réel
            </div>
          </div>

          <div className="max-h-[600px] overflow-y-auto">
            {alerts.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Shield size={48} className="mx-auto mb-3 opacity-50" />
                <p>Aucune alerte pour le moment</p>
                <p className="text-sm mt-2">Les nouvelles alertes apparaîtront ici en temps réel</p>
              </div>
            ) : (
              alerts.map((alert) => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  onAcknowledge={acknowledgeAlert}
                />
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
