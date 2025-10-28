import { Alert, AlertSeverity } from '../types/Alert';
import { AlertTriangle, Shield, CheckCircle, Clock } from 'lucide-react';

interface AlertCardProps {
  alert: Alert;
  onAcknowledge: (id: string) => void;
}

const severityColors = {
  [AlertSeverity.CRITICAL]: 'border-red-500 bg-red-50',
  [AlertSeverity.HIGH]: 'border-orange-500 bg-orange-50',
  [AlertSeverity.MEDIUM]: 'border-yellow-500 bg-yellow-50',
  [AlertSeverity.LOW]: 'border-blue-500 bg-blue-50'
};

const severityIcons = {
  [AlertSeverity.CRITICAL]: <AlertTriangle className="text-red-500" size={20} />,
  [AlertSeverity.HIGH]: <AlertTriangle className="text-orange-500" size={20} />,
  [AlertSeverity.MEDIUM]: <Shield className="text-yellow-500" size={20} />,
  [AlertSeverity.LOW]: <Shield className="text-blue-500" size={20} />
};

export function AlertCard({ alert, onAcknowledge }: AlertCardProps) {
  const formatTimestamp = (date: Date) => {
    return new Date(date).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className={`border-l-4 rounded-lg p-4 mb-3 shadow-sm transition-all hover:shadow-md ${severityColors[alert.severity]}`}>
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3 flex-1">
          <div className="mt-1">
            {severityIcons[alert.severity]}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-gray-900">{alert.title}</h3>
              <span className="text-xs px-2 py-1 rounded bg-gray-200 text-gray-700 uppercase">
                {alert.source}
              </span>
              <span className="text-xs px-2 py-1 rounded bg-gray-700 text-white uppercase">
                {alert.severity}
              </span>
            </div>
            <p className="text-sm text-gray-700 mb-2">{alert.description}</p>
            <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
              {alert.sourceIp && (
                <div>
                  <span className="font-medium">Source IP:</span> {alert.sourceIp}
                </div>
              )}
              {alert.destinationIp && (
                <div>
                  <span className="font-medium">Destination IP:</span> {alert.destinationIp}
                </div>
              )}
              {alert.affectedAsset && (
                <div>
                  <span className="font-medium">Asset:</span> {alert.affectedAsset}
                </div>
              )}
              {alert.attackType && (
                <div>
                  <span className="font-medium">Attack Type:</span> {alert.attackType}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
              <Clock size={14} />
              {formatTimestamp(alert.timestamp)}
            </div>
          </div>
        </div>
        <div className="ml-4">
          {alert.acknowledged ? (
            <div className="flex items-center gap-1 text-green-600 text-sm">
              <CheckCircle size={16} />
              <span>Acquitté</span>
            </div>
          ) : (
            <button
              onClick={() => onAcknowledge(alert.id)}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            >
              Acquitter
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
