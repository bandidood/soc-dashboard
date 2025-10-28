import { Server } from 'socket.io';
import { Alert, ThreatIntel } from '../types/Alert';
import logger from '../utils/logger';

export class AlertService {
  private alerts: Map<string, Alert> = new Map();

  constructor(private io: Server) {}

  processAlert(alert: Alert): void {
    try {
      this.alerts.set(alert.id, alert);
      
      // Broadcast to all connected clients
      this.io.emit('new-alert', alert);
      
      // Broadcast to source-specific rooms
      this.io.to(`alerts-${alert.source}`).emit('source-alert', alert);
      
      // If critical, send urgent notification
      if (alert.severity === 'critical') {
        this.io.emit('critical-alert', alert);
        logger.warn(`Critical alert received: ${alert.title}`, { alertId: alert.id });
      }
      
      logger.info(`Alert processed: ${alert.id}`, { 
        source: alert.source, 
        severity: alert.severity 
      });
    } catch (error) {
      logger.error('Error processing alert:', error);
    }
  }

  broadcastThreatIntel(threatData: ThreatIntel): void {
    try {
      this.io.emit('threat-intel', threatData);
      logger.info(`Threat intel broadcasted: ${threatData.id}`);
    } catch (error) {
      logger.error('Error broadcasting threat intel:', error);
    }
  }

  async acknowledgeAlert(alertId: string): Promise<void> {
    const alert = this.alerts.get(alertId);
    if (alert) {
      alert.acknowledged = true;
      alert.acknowledgedAt = new Date();
      this.alerts.set(alertId, alert);
      logger.info(`Alert acknowledged: ${alertId}`);
    }
  }

  async getRecentAlerts(limit: number = 100, severity?: string): Promise<Alert[]> {
    const alertList = Array.from(this.alerts.values());
    
    let filtered = alertList;
    if (severity) {
      filtered = alertList.filter(alert => alert.severity === severity);
    }
    
    return filtered
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  getAlert(alertId: string): Alert | undefined {
    return this.alerts.get(alertId);
  }

  clearOldAlerts(daysToKeep: number = 7): void {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    
    let removed = 0;
    for (const [id, alert] of this.alerts.entries()) {
      if (alert.timestamp < cutoffDate) {
        this.alerts.delete(id);
        removed++;
      }
    }
    
    if (removed > 0) {
      logger.info(`Cleared ${removed} old alerts`);
    }
  }
}
