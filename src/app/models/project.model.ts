export interface Project {
  id?: string;
  title: string;
  description: string;
  studentId: string;
  studentName: string;
  status: ProjectStatus;
  createdAt: Date;
  updatedAt?: Date;
  createdBy: string; // Added to fix potential data inconsistencies
  defenseDate?: Date;
  milestones?: ProjectMilestone[];
  progress?: number;
  documents?: ProjectDocument[];
  technologies?: string[];
  domain?: string;
}

export interface ProjectMilestone {
  name: string;
  status: 'not_started' | 'pending' | 'approved' | 'rejected' | 'completed';
}

export interface ProjectDocument {
  type: DocumentType;
  url: string;
  uploadedAt: Date;
}

export type ProjectStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'in_progress'
  | 'assigned'
  | 'completed'
  | 'defended'
  | 'rejected';

export type DocumentType = 'charge_book' | 'report' | 'presentation' | 'video' | 'other';