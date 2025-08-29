import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  docData,
  updateDoc,
  query,
  where,
  addDoc,
  arrayUnion,
  increment,
  setDoc,
  getDoc,
  deleteDoc
} from '@angular/fire/firestore';
import { Auth } from '@angular/fire/auth';
import { Proposal } from '../models/proposal.model';
import { Observable } from 'rxjs';
import { Timestamp } from '@angular/fire/firestore';
import { Project, ProjectStatus } from '../models/project.model';
import { AuthService } from './auth.service';
@Injectable({ providedIn: 'root' })
export class SyncService {
  private firestore = inject(Firestore);
  
  async syncProjectToProposal(projectId: string): Promise<void> {
    try {
      const projectRef = doc(this.firestore, `projects/${projectId}`);
      const proposalRef = doc(this.firestore, `proposals/${projectId}`);
      
      const [projectDoc, proposalDoc] = await Promise.all([
        getDoc(projectRef),
        getDoc(proposalRef)
      ]);
      
      if (!projectDoc.exists() || !proposalDoc.exists()) {
        return;
      }
      
      const projectData = projectDoc.data() as Project;
      
      await updateDoc(proposalRef, {
        title: projectData.title,
        description: projectData.description,
        technologies: projectData.technologies,
        domain: projectData.domain,
        milestones: projectData.milestones,
        progress: projectData.progress,
        defenseDate: projectData.defenseDate,
        updatedAt: new Date()
      });
      
    } catch (error) {
      console.error('SyncService: Error syncing project to proposal:', error);
    }
  }
  
  async syncProposalToProject(proposalId: string): Promise<void> {
    try {
      const projectRef = doc(this.firestore, `projects/${proposalId}`);
      const proposalRef = doc(this.firestore, `proposals/${proposalId}`);
      
      const [projectDoc, proposalDoc] = await Promise.all([
        getDoc(projectRef),
        getDoc(proposalRef)
      ]);
      
      if (!proposalDoc.exists()) {
        return;
      }
      
      const proposalData = proposalDoc.data() as Proposal;
      
      if (projectDoc.exists()) {
        // Mettre à jour le projet existant
        await updateDoc(projectRef, {
          title: proposalData.title,
          description: proposalData.description,
          technologies: proposalData.technologies,
          domain: proposalData.domain,
          milestones: proposalData.milestones,
          progress: proposalData.progress,
          defenseDate: proposalData.defenseDate,
          updatedAt: new Date()
        });
      } else {
        // Créer un nouveau projet si nécessaire
        await setDoc(projectRef, {
          id: proposalId,
          title: proposalData.title,
          description: proposalData.description,
          studentId: proposalData.studentId || '',
          studentName: proposalData.studentName || '',
          status: proposalData.status,
          createdAt: new Date(),
          createdBy: proposalData.createdBy,
          milestones: proposalData.milestones || [],
          progress: proposalData.progress || 0,
          technologies: proposalData.technologies || [],
          domain: proposalData.domain || '',
          defenseDate: proposalData.defenseDate || null,
          updatedAt: new Date()
        });
      }
      
    } catch (error) {
      console.error('SyncService: Error syncing proposal to project:', error);
    }
  }
}