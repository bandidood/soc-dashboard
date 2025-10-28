export enum AlertSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export enum AlertSource {
  IDS = 'ids',
  IPS = 'ips',
  FIREWALL = 'firewall',
  ANTIVIRUS = 'antivirus',
  SIEM = 'siem',
  EDR = 'edr',
  THREAT_INTEL = 'threat-intel'
}

export interface Alert {
  id: string;
  timestamp: Date;
  source: AlertSource;
  severity: AlertSeverity;
  title: string;
  description: string;
  sourceIp?: string;
  destinationIp?: string;
  affectedAsset?: string;
  attackType?: string;
  mitreTactic?: string;
  mitreId?: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  metadata?: Record<string, any>;
}

export interface ThreatIntel {
  id: string;
  timestamp: Date;
  threatActor?: string;
  iocs: {
    type: string;
    value: string;
    confidence: number;
  }[];
  description: string;
  severity: AlertSeverity;
  source: string;
}

export interface AnalyticsSummary {
  totalAlerts: number;
  criticalAlerts: number;
  highAlerts: number;
  mediumAlerts: number;
  lowAlerts: number;
  acknowledgedAlerts: number;
  topSources: { source: string; count: number }[];
  topAttackTypes: { type: string; count: number }[];
  timeRange: string;
}

export interface Prediction {
  type: string;
  confidence: number;
  prediction: string;
  expectedTimeframe: string;
  basedOn: string[];
}
