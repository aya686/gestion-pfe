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
export class ProposalService {
  private firestore: Firestore = inject(Firestore);
  private auth: Auth = inject(Auth);
  private authService: AuthService = inject(AuthService);

  getProposals(): Observable<Proposal[]> {
    const proposalsRef = collection(this.firestore, 'proposals');
    return collectionData(proposalsRef, { idField: 'id' }) as Observable<Proposal[]>;
  }

  getProposalById(id: string): Observable<Proposal> {
    const proposalDoc = doc(this.firestore, `proposals/${id}`);
    return docData(proposalDoc, { idField: 'id' }) as Observable<Proposal>;
  }

  async updateProposalStatus(id: string, status: string): Promise<void> {
  try {
    const proposalDoc = doc(this.firestore, `proposals/${id}`);
    const projectDoc = doc(this.firestore, `projects/${id}`);
    
    // Mettre à jour les deux documents
    await updateDoc(proposalDoc, { 
      status,
      updatedAt: new Date()
    });
    
    await updateDoc(projectDoc, { 
      status,
      updatedAt: new Date()
    });
    
    console.log(`updateProposalStatus: Updated proposal and project ${id} to status: ${status}`);
  } catch (error: any) {
    console.error('updateProposalStatus: Error updating status:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to update proposal status: ${errorMessage}`);
  }
}

async assignProposal(proposalId: string, studentId: string, studentName: string): Promise<void> {
  try {
    const userRole = this.authService.getUserRole();
    if (userRole !== 'responsable') {
      throw new Error('Seul le responsable peut assigner des propositions');
    }

    const proposalDoc = doc(this.firestore, `proposals/${proposalId}`);
    
    // Mettre à jour la proposition
    await updateDoc(proposalDoc, {
      assignedTo: studentId,
      assignedToName: studentName,
      status: 'assigned',
      studentId: studentId,
      studentName: studentName,
      requestedBy: null,
      requestedByName: null,
      updatedAt: new Date()
    });
    
    // Créer ou mettre à jour le projet avec synchronisation complète
    await this.createOrUpdateProjectFromProposal(proposalId, studentId, studentName);
    
  } catch (error: any) {
    console.error('Error assigning proposal:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to assign proposal: ${errorMessage}`);
  }
}

private async createOrUpdateProjectFromProposal(proposalId: string, studentId: string, studentName: string): Promise<void> {
  try {
    const proposalDoc = doc(this.firestore, `proposals/${proposalId}`);
    const proposalSnapshot = await getDoc(proposalDoc);

    if (!proposalSnapshot.exists()) {
      throw new Error('Proposal not found');
    }

    const proposalData = proposalSnapshot.data() as Proposal;

    const projectRef = doc(this.firestore, `projects/${proposalId}`);
    const projectSnapshot = await getDoc(projectRef);
    
    if (projectSnapshot.exists()) {
      // Mettre à jour le projet existant
      await updateDoc(projectRef, {
        studentId: studentId,
        studentName: studentName,
        status: 'assigned',
        title: proposalData.title,
        description: proposalData.description,
        technologies: proposalData.technologies || [],
        domain: proposalData.domain || '',
        milestones: proposalData.milestones || [],
        progress: proposalData.progress || 0,
        defenseDate: proposalData.defenseDate || null,
        updatedAt: new Date()
      });
    } else {
      // Créer un nouveau projet
      await setDoc(projectRef, {
        id: proposalId,
        title: proposalData.title,
        description: proposalData.description,
        studentId: studentId,
        studentName: studentName,
        status: 'assigned',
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
  } catch (error: any) {
    console.error('Error creating/updating project from proposal:', error);
    throw new Error(`Failed to create project: ${error.message}`);
  }
}
  async createProposal(proposal: Proposal): Promise<string> {
    try {
      const user = this.auth.currentUser;
      if (!user) {
        throw new Error('No authenticated user');
      }
      const userDocRef = doc(this.firestore, `users/${user.uid}`);
      const userDoc = await getDoc(userDocRef);
      if (!userDoc.exists()) {
        throw new Error('User document does not exist');
      }
      const userRole = userDoc.data()['role'];

      const proposalCollection = collection(this.firestore, 'proposals');
      const proposalToAdd = {
        ...proposal,
        createdAt: Timestamp.fromDate(new Date()),
        status: userRole === 'alternant' ? 'requested' : 'available',
        createdBy: user.uid,
        requestedBy: userRole === 'alternant' ? user.uid : null,
        requestedByName: userRole === 'alternant' ? this.authService.getCurrentUserName() : null,
        defenseDate: proposal.defenseDate ? Timestamp.fromDate(new Date(proposal.defenseDate)) : null,
        milestones: proposal.milestones?.map(m => ({
          ...m,
          status: m.status || 'pending'
        })) || []
      };
      const docRef = await addDoc(proposalCollection, proposalToAdd);
      console.log('createProposal: Proposal created with ID:', docRef.id);
      return docRef.id;
    } catch (error: any) {
      console.error('Error creating proposal:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create proposal: ${errorMessage}`);
    }
  }

async createProjectFromProposal(proposalId: string, studentId: string, studentName: string): Promise<void> {
  try {
    const proposalDoc = doc(this.firestore, `proposals/${proposalId}`);
    const proposalSnapshot = await getDoc(proposalDoc);

    if (!proposalSnapshot.exists()) {
      throw new Error('Proposal not found');
    }

    const proposalData = proposalSnapshot.data() as Proposal;

    const projectRef = doc(this.firestore, `projects/${proposalId}`);
    const projectSnapshot = await getDoc(projectRef);
    
    if (projectSnapshot.exists()) {
      await updateDoc(projectRef, {
        studentId: studentId,
        studentName: studentName,
        status: 'assigned' as ProjectStatus,
        updatedAt: new Date()
      });
    } else {
      await setDoc(projectRef, {
        id: proposalId,
        title: proposalData.title,
        description: proposalData.description,
        studentId: studentId,
        studentName: studentName,
        status: 'assigned' as ProjectStatus,
        createdAt: new Date(),
        createdBy: proposalData.createdBy, // Inclure createdBy
        milestones: proposalData.milestones || [],
        progress: proposalData.progress || 0,
        technologies: proposalData.technologies || [],
        domain: proposalData.domain || '',
        defenseDate: proposalData.defenseDate || null
      });
    }
  } catch (error: any) {
    console.error('Error creating project from proposal:', error);
    throw new Error(`Failed to create project: ${error.message}`);
  }
}
  searchProposals(queryStr: string): Observable<Proposal[]> {
    const proposalsRef = collection(this.firestore, 'proposals');
    const q = query(
      proposalsRef,
      where('title', '>=', queryStr),
      where('title', '<=', queryStr + '\uf8ff')
    );
    return collectionData(q, { idField: 'id' }) as Observable<Proposal[]>;
  }

  async validateMilestone(proposalId: string, milestoneName: string): Promise<void> {
    try {
      const proposalDoc = doc(this.firestore, `proposals/${proposalId}`);
      await updateDoc(proposalDoc, {
        milestones: arrayUnion({ name: milestoneName, status: 'completed' }),
        progress: increment(25)
      });
    } catch (error: any) {
      console.error('Erreur lors de la validation:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to validate milestone: ${errorMessage}`);
    }
  }

  async updateProposal(proposal: Proposal): Promise<void> {
    if (!proposal.id) throw new Error('Proposal ID is required');
    try {
      const proposalDoc = doc(this.firestore, `proposals/${proposal.id}`);
      await updateDoc(proposalDoc, {
        ...proposal,
        milestones: proposal.milestones,
        progress: proposal.progress,
        status: proposal.status
      });
    } catch (error: any) {
      console.error('Error updating proposal:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to update proposal: ${errorMessage}`);
    }
  }

  async scheduleDefense(proposalId: string, date: Date): Promise<void> {
    try {
      const proposalDoc = doc(this.firestore, `proposals/${proposalId}`);
      await updateDoc(proposalDoc, {
        defenseDate: Timestamp.fromDate(date),
        status: 'scheduled'
      });
    } catch (error: any) {
      console.error('Error scheduling defense:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to schedule defense: ${errorMessage}`);
    }
  }

  async addProposal(proposal: Proposal): Promise<void> {
    try {
      const user = this.auth.currentUser;
      if (!user) {
        throw new Error('No authenticated user');
      }
      const proposalCollection = collection(this.firestore, 'proposals');
      const proposalToAdd = {
        ...proposal,
        createdAt: Timestamp.fromDate(new Date()),
        status: 'available',
        createdBy: user.uid,
        defenseDate: proposal.defenseDate ? Timestamp.fromDate(new Date(proposal.defenseDate)) : null,
        milestones: proposal.milestones?.map(m => ({
          ...m,
          status: m.status || 'pending'
        })) || []
      };
      await addDoc(proposalCollection, proposalToAdd);
    } catch (error: any) {
      console.error('Error adding proposal:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to add proposal: ${errorMessage}`);
    }
  }
// services/proposal.service.ts
async deleteProposal(proposalId: string): Promise<void> {
  try {
    const userId = this.authService.getCurrentUserId();
    if (!userId) throw new Error('Utilisateur non authentifié');

    const proposalRef = doc(this.firestore, `proposals/${proposalId}`);
    const proposalSnapshot = await getDoc(proposalRef);
    
    if (!proposalSnapshot.exists()) {
      throw new Error('Proposition non trouvée');
    }

    const proposalData = proposalSnapshot.data() as Proposal;
    const userRole = this.authService.getUserRole();

    // Vérifications pour les alternants
    if (userRole === 'alternant') {
      // Vérifier que l'alternant est le créateur ou le demandeur
      const isOwner = proposalData.createdBy === userId || proposalData.requestedBy === userId;
      if (!isOwner) {
        throw new Error('Vous n\'êtes pas autorisé à supprimer cette proposition');
      }
      
      // Vérifier le statut autorisé
      if (!['draft', 'requested'].includes(proposalData.status)) {
        throw new Error('Vous ne pouvez supprimer que les propositions en brouillon ou en attente');
      }
    }
    

    // Suppression simple
    await deleteDoc(proposalRef);
    console.log('deleteProposal: Successfully deleted proposal, ID:', proposalId);
  } catch (error: any) {
    console.error('deleteProposal: Error:', error);
    throw new Error(error.message || 'Failed to delete proposal: Unknown error');
  }
}

  async rejectRequest(proposalId: string, studentId: string): Promise<void> {
    try {
      const proposalDoc = doc(this.firestore, `proposals/${proposalId}`);
      await updateDoc(proposalDoc, {
        status: 'available',
        currentRequest: null,
        requestedBy: null,
        requestedByName: null,
        rejectedRequests: arrayUnion(studentId)
      });
    } catch (error: any) {
      console.error('Error rejecting request:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to reject request: ${errorMessage}`);
    }
  }

 async requestProposal(proposalId: string, studentId: string, studentName: string): Promise<void> {
    try {
      const proposalDoc = doc(this.firestore, `proposals/${proposalId}`);
      const proposalSnapshot = await getDoc(proposalDoc);
      if (!proposalSnapshot.exists()) {
        throw new Error('Proposition non trouvée');
      }
      const proposalData = proposalSnapshot.data() as Proposal;
      if (proposalData.rejectedRequests?.includes(studentId)) {
        throw new Error('Votre demande a déjà été refusée pour ce projet');
      }
      if (proposalData.currentRequest && proposalData.currentRequest !== studentId) {
        throw new Error('Une autre demande est déjà en cours pour ce projet');
      }
      const updateData: any = {
        status: 'requested',
        currentRequest: studentId,
        requestedBy: studentId,
        requestedByName: studentName,
        studentId: studentId, // Ensure studentId is set
        studentName: studentName,
        updatedAt: new Date()
      };
      await updateDoc(proposalDoc, updateData);
      console.log('requestProposal: Successfully requested proposal, ID:', proposalId);
    } catch (error: any) {
      console.error('Error requesting proposal:', error);
      throw new Error(`Failed to request proposal: ${error.message || 'Unknown error'}`);
    }
  }
  async syncProposalWithProject(proposalId: string, proposal: Partial<Proposal>): Promise<void> {
  try {
    const projectRef = doc(this.firestore, `projects/${proposalId}`);
    const projectDoc = await getDoc(projectRef);
    
    if (!projectDoc.exists()) {
      console.log('syncProposalWithProject: No project found, skipping sync');
      return;
    }

    const syncData: any = {
      title: proposal.title,
      description: proposal.description,
      technologies: proposal.technologies,
      domain: proposal.domain,
      milestones: proposal.milestones,
      progress: proposal.progress,
      defenseDate: proposal.defenseDate,
      updatedAt: new Date()
    };

    // Synchronisation spéciale pour l'assignation
    if (proposal.status === 'assigned' && proposal.studentId) {
      syncData.status = 'assigned';
      syncData.studentId = proposal.studentId;
      syncData.studentName = proposal.studentName;
    }

    await updateDoc(projectRef, syncData);
    console.log('syncProposalWithProject: Project synced successfully');

  } catch (error: any) {
    console.error('syncProposalWithProject: Error syncing project:', error);
  }
}
 // services/proposal.service.ts
async cancelRequest(proposalId: string, studentId: string): Promise<void> {
  try {
    const proposalRef = doc(this.firestore, `proposals/${proposalId}`);
    const proposalSnapshot = await getDoc(proposalRef);
    
    if (!proposalSnapshot.exists()) {
      throw new Error('Proposition non trouvée');
    }

    const proposalData = proposalSnapshot.data() as Proposal;
    
    // Vérifier que l'étudiant annule bien sa propre demande
    if (proposalData.requestedBy !== studentId) {
      throw new Error('Vous ne pouvez pas annuler cette demande');
    }

    // Mettre à jour la proposition
    await updateDoc(proposalRef, {
      status: 'available',
      currentRequest: null,
      requestedBy: null,
      requestedByName: null,
      updatedAt: new Date()
    });

    console.log('cancelRequest: Successfully canceled proposal, ID:', proposalId);
  } catch (error: any) {
    console.error('cancelRequest: Error:', error);
    throw new Error(`Failed to cancel request: ${error.message || 'Unknown error'}`);
  }
  
}


}