import { AnalyticsSummary } from '../types/Alert';
import { TrendingUp, AlertTriangle, CheckCircle, Activity } from 'lucide-react';

interface StatsDashboardProps {
  summary: AnalyticsSummary | null;
}

export function StatsDashboard({ summary }: StatsDashboardProps) {
  if (!summary) {
    return (
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white rounded-lg shadow p-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
            <div className="h-8 bg-gray-200 rounded w-3/4"></div>
          </div>
        ))}
      </div>
    );
  }

  const stats = [
    {
      label: 'Total Alertes',
      value: summary.totalAlerts,
      icon: <Activity className="text-blue-500" size={24} />,
      color: 'bg-blue-50'
    },
    {
      label: 'Alertes Critiques',
      value: summary.criticalAlerts,
      icon: <AlertTriangle className="text-red-500" size={24} />,
      color: 'bg-red-50'
    },
    {
      label: 'Alertes Hautes',
      value: summary.highAlerts,
      icon: <AlertTriangle className="text-orange-500" size={24} />,
      color: 'bg-orange-50'
    },
    {
      label: 'Acquittées',
      value: summary.acknowledgedAlerts,
      icon: <CheckCircle className="text-green-500" size={24} />,
      color: 'bg-green-50'
    }
  ];

  return (
    <div>
      <div className="grid grid-cols-4 gap-4 mb-6">
        {stats.map((stat, index) => (
          <div key={index} className={`${stat.color} rounded-lg shadow p-6`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-600">{stat.label}</span>
              {stat.icon}
            </div>
            <div className="text-3xl font-bold text-gray-900">{stat.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <TrendingUp size={20} />
            Top Sources d'Alertes
          </h3>
          <div className="space-y-3">
            {summary.topSources.map((source, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700 uppercase">{source.source}</span>
                <span className="text-sm font-bold text-gray-900">{source.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle size={20} />
            Types d'Attaques
          </h3>
          <div className="space-y-3">
            {summary.topAttackTypes.map((attack, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">{attack.type}</span>
                <span className="text-sm font-bold text-gray-900">{attack.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
