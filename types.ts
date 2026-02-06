
export enum DeviceStatus {
  ONLINE = 'online',
  OFFLINE = 'offline',
  MAINTENANCE = 'maintenance',
  CRITICAL = 'critical'
}

export enum SecurityClassification {
  UNCLASSIFIED = 'Unclassified',
  CONFIDENTIAL = 'Confidential',
  SECRET = 'Secret',
  TOP_SECRET = 'Top Secret'
}

export interface SensorData {
  timestamp: string;
  temperature: number;
  vibration: number;
  power: number;
  humidity: number;
}

export interface IoTDevice {
  id: string;
  name: string;
  type: string;
  status: DeviceStatus;
  classification: SecurityClassification;
  lastSeen: string;
  location: string;
  sensors: SensorData[];
}

export interface AIMaintenanceReport {
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  potentialFailurePoint: string;
  recommendedAction: string;
  estimatedTimeToFailure: string;
  confidenceScore: number;
}
