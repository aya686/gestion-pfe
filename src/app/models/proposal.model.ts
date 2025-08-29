import { Timestamp } from '@angular/fire/firestore';
import { ProjectDocument } from './project.model';

export interface Proposal {
  id?: string;
  title: string;
  description: string;
  studentId: string; // L'étudiant qui a créé la proposition (si applicable)
  studentName: string; // Nom de l'étudiant créateur
   createdBy: 'student' | 'responsible'; // Qui a créé la proposition
  createdByName?: string;
  requestedBy?: string; // ID de l'étudiant qui a demandé ce sujet
  requestedByName?: string; // Nom de l'étudiant qui a demandé ce sujet
  assignedTo?: string; // ID de l'étudiant à qui le projet est assigné
  assignedToName?: string; // Nom de l'étudiant assigné
  updatedAt?: Date | Timestamp;
  chargeBookUrl?: string;
  chargeBookName?: string;
  reportUrl?: string;
  reportName?: string;
  presentationUrl?: string;
  presentationName?: string;
  videoUrl?: string;
  videoName?: string;
  status: string; // 'pending', 'approved', 'rejected', 'available', 'requested', 'assigned', 'completed'
  createdAt: Timestamp | Date;
  feedback?: string;
  milestones: ProjectMilestone[];
  progress: number;
  defenseDate?: Date;
  technologies?: string[];
  domain?: string;
   rejectedRequests?: string[]; // Liste des IDs d'étudiants qui ont été refusés
  currentRequest?: string; // ID de l'étudiant qui a actuellement une demande en attente
  documents?: ProjectDocument[];
  
}

export interface ProjectMilestone {
  name: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed' | 'not_started';
  fileUrl?: string;
  feedback?: string;
  soutenancePresentationUrl?: string;
}

export type MilestoneStatus = 'pending' | 'approved' | 'rejected' | 'completed' | 'not_started';