import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Alert } from '../types/Alert';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

export function useWebSocket() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('Connected to WebSocket server');
      setConnected(true);
      
      // Subscribe to all alert sources by default
      socket.emit('subscribe-alerts', ['ids', 'ips', 'firewall', 'siem', 'edr']);
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from WebSocket server');
      setConnected(false);
    });

    socket.on('new-alert', (alert: Alert) => {
      setAlerts(prev => [alert, ...prev].slice(0, 100));
    });

    socket.on('critical-alert', (alert: Alert) => {
      console.warn('Critical alert received:', alert);
      // Could trigger browser notification here
    });

    socket.on('alert-acknowledged', (alertId: string) => {
      setAlerts(prev =>
        prev.map(alert =>
          alert.id === alertId ? { ...alert, acknowledged: true } : alert
        )
      );
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const acknowledgeAlert = (alertId: string) => {
    if (socketRef.current) {
      socketRef.current.emit('acknowledge-alert', alertId);
    }
  };

  const requestAnalytics = (timeRange: string) => {
    if (socketRef.current) {
      socketRef.current.emit('request-analytics', timeRange);
    }
  };

  return {
    connected,
    alerts,
    acknowledgeAlert,
    requestAnalytics,
    socket: socketRef.current
  };
}
