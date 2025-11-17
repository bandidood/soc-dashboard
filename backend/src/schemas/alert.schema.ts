import { z } from 'zod';
import { AlertSeverity, AlertSource } from '../types/Alert';

// Alert ingestion schema
export const alertIngestSchema = z.object({
  id: z.string().min(1, 'Alert ID is required'),
  timestamp: z.union([z.string(), z.date()]),
  source: z.nativeEnum(AlertSource),
  severity: z.nativeEnum(AlertSeverity),
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().min(1, 'Description is required').max(1000),
  sourceIp: z.string().optional(),
  destinationIp: z.string().optional(),
  affectedAsset: z.string().max(200).optional(),
  attackType: z.string().max(100).optional(),
  mitreTactic: z.string().max(100).optional(),
  mitreId: z.string().regex(/^T\d{4}(\.\d{3})?$/, 'Invalid MITRE ID format').optional(),
  metadata: z.record(z.string(), z.any()).optional()
});

// Query params validation
export const alertQuerySchema = z.object({
  limit: z.string().optional(),
  severity: z.nativeEnum(AlertSeverity).optional()
}).optional();

export const analyticsQuerySchema = z.object({
  timeRange: z.string().regex(/^\d+[hd]$/, 'Invalid time range format').optional()
}).optional();

export type AlertIngestInput = z.infer<typeof alertIngestSchema>;
export type AlertQueryInput = z.infer<typeof alertQuerySchema>;
export type AnalyticsQueryInput = z.infer<typeof analyticsQuerySchema>;
