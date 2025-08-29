// src/app/models/stats.model.ts
// stats.model.ts
export interface Stats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  assigned: number;
  completed: number;
  available: number;
  requested: number;
  // Pas d'index signature
}