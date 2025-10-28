import { Alert, AnalyticsSummary, Prediction, AlertSeverity } from '../types/Alert';
import logger from '../utils/logger';

export class AnalyticsService {
  private alertHistory: Alert[] = [];
  private readonly MAX_HISTORY = 10000;

  recordAlert(alert: Alert): void {
    this.alertHistory.push(alert);
    
    // Keep history size manageable
    if (this.alertHistory.length > this.MAX_HISTORY) {
      this.alertHistory = this.alertHistory.slice(-this.MAX_HISTORY);
    }
  }

  async getAnalytics(timeRange: string): Promise<any> {
    const hours = this.parseTimeRange(timeRange);
    const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    const recentAlerts = this.alertHistory.filter(
      alert => new Date(alert.timestamp) >= cutoffTime
    );

    return {
      totalAlerts: recentAlerts.length,
      alertsByHour: this.groupByHour(recentAlerts),
      alertsBySeverity: this.groupBySeverity(recentAlerts),
      alertsBySource: this.groupBySource(recentAlerts),
      alertsByAttackType: this.groupByAttackType(recentAlerts),
      timeRange
    };
  }

  async getSummary(timeRange: string): Promise<AnalyticsSummary> {
    const hours = this.parseTimeRange(timeRange);
    const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    const recentAlerts = this.alertHistory.filter(
      alert => new Date(alert.timestamp) >= cutoffTime
    );

    const severityCounts = this.groupBySeverity(recentAlerts);
    const sourceCounts = this.groupBySource(recentAlerts);
    const attackTypeCounts = this.groupByAttackType(recentAlerts);

    return {
      totalAlerts: recentAlerts.length,
      criticalAlerts: severityCounts.critical || 0,
      highAlerts: severityCounts.high || 0,
      mediumAlerts: severityCounts.medium || 0,
      lowAlerts: severityCounts.low || 0,
      acknowledgedAlerts: recentAlerts.filter(a => a.acknowledged).length,
      topSources: Object.entries(sourceCounts)
        .map(([source, count]) => ({ source, count: count as number }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      topAttackTypes: Object.entries(attackTypeCounts)
        .map(([type, count]) => ({ type, count: count as number }))
        .filter(item => item.type !== 'undefined')
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      timeRange
    };
  }

  async getPredictions(): Promise<Prediction[]> {
    const predictions: Prediction[] = [];

    // Pattern-based prediction: Analyze alert frequency trends
    const last24Hours = this.getAlertsInRange(24);
    const last48Hours = this.getAlertsInRange(48);
    
    const recentRate = last24Hours.length;
    const previousRate = last48Hours.length - last24Hours.length;
    
    if (recentRate > previousRate * 1.5) {
      predictions.push({
        type: 'alert-surge',
        confidence: 0.75,
        prediction: 'Increased alert volume expected in next 6 hours',
        expectedTimeframe: '6 hours',
        basedOn: ['Alert frequency trend', 'Historical patterns']
      });
    }

    // Attack type clustering prediction
    const recentAttacks = last24Hours
      .filter(a => a.attackType)
      .reduce((acc, alert) => {
        acc[alert.attackType!] = (acc[alert.attackType!] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    const dominantAttack = Object.entries(recentAttacks)
      .sort(([, a], [, b]) => b - a)[0];

    if (dominantAttack && dominantAttack[1] > 5) {
      predictions.push({
        type: 'attack-campaign',
        confidence: 0.65,
        prediction: `Continued ${dominantAttack[0]} activity likely`,
        expectedTimeframe: '12 hours',
        basedOn: ['Attack type clustering', 'Recent activity patterns']
      });
    }

    // Critical alert pattern
    const criticalAlerts = last24Hours.filter(
      a => a.severity === AlertSeverity.CRITICAL
    );
    
    if (criticalAlerts.length > 3) {
      predictions.push({
        type: 'high-severity-trend',
        confidence: 0.80,
        prediction: 'High probability of additional critical alerts',
        expectedTimeframe: '4 hours',
        basedOn: ['Critical alert frequency', 'Severity escalation pattern']
      });
    }

    logger.info(`Generated ${predictions.length} predictions`);
    return predictions;
  }

  private getAlertsInRange(hours: number): Alert[] {
    const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000);
    return this.alertHistory.filter(
      alert => new Date(alert.timestamp) >= cutoffTime
    );
  }

  private parseTimeRange(timeRange: string): number {
    const match = timeRange.match(/^(\d+)([hd])$/);
    if (!match) return 24;
    
    const value = parseInt(match[1]);
    const unit = match[2];
    
    return unit === 'h' ? value : value * 24;
  }

  private groupByHour(alerts: Alert[]): Record<string, number> {
    return alerts.reduce((acc, alert) => {
      const hour = new Date(alert.timestamp).toISOString().slice(0, 13);
      acc[hour] = (acc[hour] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }

  private groupBySeverity(alerts: Alert[]): Record<string, number> {
    return alerts.reduce((acc, alert) => {
      acc[alert.severity] = (acc[alert.severity] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }

  private groupBySource(alerts: Alert[]): Record<string, number> {
    return alerts.reduce((acc, alert) => {
      acc[alert.source] = (acc[alert.source] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }

  private groupByAttackType(alerts: Alert[]): Record<string, number> {
    return alerts.reduce((acc, alert) => {
      if (alert.attackType) {
        acc[alert.attackType] = (acc[alert.attackType] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);
  }
}
