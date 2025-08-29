import { Injectable, inject } from '@angular/core';
import { Firestore, collection, doc, setDoc, deleteDoc, updateDoc, query, where, collectionData, writeBatch, getDoc, runTransaction } from '@angular/fire/firestore';
import { Project, ProjectMilestone, ProjectStatus } from '../models/project.model';
import { map, Observable, of } from 'rxjs';
import { AuthService } from './auth.service';
import { Proposal } from '../models/proposal.model';
import { User } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class ProjectService {
  private firestore = inject(Firestore);
  private authService = inject(AuthService);

  private generateId(): string {
    return doc(collection(this.firestore, '_')).id;
  }

  // services/project.service.ts
// services/project.service.ts
async deleteProject(projectId: string): Promise<void> {
  try {
    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      throw new Error('Utilisateur non authentifié');
    }

    const userRole = this.authService.getUserRole();
    const projectRef = doc(this.firestore, `projects/${projectId}`);
    const projectSnapshot = await getDoc(projectRef);
    if (!projectSnapshot.exists()) {
      throw new Error('Projet non trouvé');
    }

    const projectData = projectSnapshot.data() as Project;
    if (userRole !== 'responsable' && projectData.studentId !== userId) {
      console.error('deleteProject: Unauthorized - userId:', userId, 'studentId:', projectData.studentId);
      throw new Error('User is not authorized to delete this project');
    }

    const batch = writeBatch(this.firestore);
    batch.delete(projectRef);
    const proposalRef = doc(this.firestore, `proposals/${projectId}`);
    const proposalSnapshot = await getDoc(proposalRef);
    if (proposalSnapshot.exists()) {
      batch.delete(proposalRef);
    }

    await batch.commit();
    console.log('deleteProject: Successfully deleted project and proposal, ID:', projectId);
  } catch (error: any) {
    console.error('deleteProject: Error:', error);
    throw new Error(`Failed to delete project: ${error.message || 'Unknown error'}`);
  }
}

getStudentProjects(): Observable<Project[]> {
  const userId = this.authService.getCurrentUserId();
  if (!userId) return of([]);
  
  // Pour les alternants: voir tous leurs projets
  const projectsQuery = query(
    collection(this.firestore, 'projects'), 
    where('studentId', '==', userId)
  );
  
  return collectionData(projectsQuery, { idField: 'id' }).pipe(
    map(data => data as Project[])
  );
}

 getStudentProposals(): Observable<Proposal[]> {
  const userId = this.authService.getCurrentUserId();
  if (!userId) return of([]);
  
  // Pour les alternants: voir toutes leurs propositions (y compris brouillons)
  const proposalsQuery = query(
    collection(this.firestore, 'proposals'), 
    where('studentId', '==', userId)
  );
  
  return collectionData(proposalsQuery, { idField: 'id' }).pipe(
    map(data => data as Proposal[])
  );
}


  async createProject(project: Project): Promise<void> {
    try {
      const userId = this.authService.getCurrentUserId();
      if (!userId) {
        console.error('createProject: No userId available, cannot create project');
        throw new Error('Utilisateur non authentifié');
      }

      // Verify user role
      const userDocRef = doc(this.firestore, `users/${userId}`);
      const userDoc = await getDoc(userDocRef);
      if (!userDoc.exists() || userDoc.data()['role'] !== 'responsable') {
        console.error('createProject: User is not authorized (role must be "responsable")');
        throw new Error('User is not authorized to create projects');
      }

      const id = this.generateId();
      const projectRef = doc(this.firestore, 'projects', id);
      console.log('createProject: Creating project with ID:', id, 'and studentId:', userId);
      await setDoc(projectRef, {
        ...project,
        id,
        studentId: userId,
        studentName: project.studentName || this.authService.getCurrentUserName(),
        createdBy: userId,
        createdAt: new Date()
      });
    } catch (error: any) {
      console.error('createProject: Error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create project: ${errorMessage}`);
    }
  }

// services/project.service.ts
// services/project.service.ts
// services/project.service.ts
async createProjectAndProposal(project: Project): Promise<void> {
  try {
    console.log('createProjectAndProposal: Starting with project:', project);
    const userId = this.authService.getCurrentUserId();
    console.log('createProjectAndProposal: User ID:', userId);

    if (!userId) {
      throw new Error('Utilisateur non authentifié');
    }

    const userRole = this.authService.getUserRole();
    console.log('createProjectAndProposal: User role:', userRole);

    const projectId = project.id || this.generateId();
    console.log('createProjectAndProposal: Project ID:', projectId);

    if (userRole === 'responsable') {
      // Responsable: créer projet ET proposition
      const projectRef = doc(this.firestore, `projects/${projectId}`);
      await setDoc(projectRef, {
        ...project,
        id: projectId,
        studentId: userId,
        studentName: project.studentName || this.authService.getCurrentUserName(),
        createdBy: userId,
        createdAt: new Date(),
        status: project.status || 'approved'
      });

      const proposalRef = doc(this.firestore, `proposals/${projectId}`);
      await setDoc(proposalRef, {
        title: project.title,
        description: project.description,
        id: projectId,
        studentId: null,
        studentName: null,
        status: 'available',
        createdBy: userId,
        createdAt: new Date(),
        milestones: project.milestones || [],
        progress: project.progress || 0,
        technologies: project.technologies || [],
        domain: project.domain || '',
        defenseDate: project.defenseDate || null
      });

    } else if (userRole === 'alternant') {
      if (project.status === 'draft') {
        // Alternant: pour les brouillons, créer seulement le PROJET
        const projectRef = doc(this.firestore, `projects/${projectId}`);
        await setDoc(projectRef, {
          id: projectId,
          title: project.title,
          description: project.description,
          status: 'draft',
          defenseDate: project.defenseDate || null,
          technologies: project.technologies || [],
          domain: project.domain || '',
          studentId: userId,
          studentName: project.studentName || this.authService.getCurrentUserName(),
          createdBy: userId,
          createdAt: new Date(),
          updatedAt: new Date(),
          progress: project.progress || 0,
          milestones: project.milestones || [],
          documents: project.documents || []
        });
        console.log('Alternant created DRAFT project only, ID:', projectId);
      } else {
        // Alternant: pour les autres statuts, créer un PROJET avec statut submitted et une proposition
        const projectRef = doc(this.firestore, `projects/${projectId}`);
        await setDoc(projectRef, {
          id: projectId,
          title: project.title,
          description: project.description,
          status: 'submitted',
          defenseDate: project.defenseDate || null,
          technologies: project.technologies || [],
          domain: project.domain || '',
          studentId: userId,
          studentName: project.studentName || this.authService.getCurrentUserName(),
          createdBy: userId,
          createdAt: new Date(),
          updatedAt: new Date(),
          progress: project.progress || 20,
          milestones: project.milestones || [],
          documents: project.documents || []
        });

        // Créer une proposition avec statut requested
        const proposalRef = doc(this.firestore, `proposals/${projectId}`);
        await setDoc(proposalRef, {
          title: project.title,
          description: project.description,
          id: projectId,
          studentId: userId,
          studentName: project.studentName || this.authService.getCurrentUserName(),
          status: 'requested',
          requestedBy: userId,
          requestedByName: project.studentName || this.authService.getCurrentUserName(),
          createdBy: userId,
          createdAt: new Date(),
          milestones: project.milestones || [],
          progress: project.progress || 20,
          technologies: project.technologies || [],
          domain: project.domain || '',
          defenseDate: project.defenseDate || null
        });
        console.log('Alternant created project and proposal, ID:', projectId);
      }
    }

    console.log('createProjectAndProposal: Operation completed successfully');
  } catch (error: any) {
    console.error('createProjectAndProposal: Detailed error:', {
      message: error.message,
      code: error.code,
      stack: error.stack
    });
    throw new Error(`Failed to create project and/or proposal: ${error.message}`);
  }
}
async submitDraft(projectId: string): Promise<void> {
  try {
    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      throw new Error('Utilisateur non authentifié');
    }
    const userRole = this.authService.getUserRole();

    if (userRole === 'alternant') {
      // Pour l'alternant: transformer le brouillon en proposition
      const projectRef = doc(this.firestore, `projects/${projectId}`);
      const projectDoc = await getDoc(projectRef);

      if (!projectDoc.exists()) {
        throw new Error('Projet non trouvé');
      }
      const projectData = projectDoc.data() as Project;

      // Vérifier que le projet est bien un brouillon
      if (projectData.status !== 'draft') {
        throw new Error('Seuls les brouillons peuvent être soumis');
      }

      // Vérifier que l'utilisateur est le propriétaire
      if (projectData.studentId !== userId && projectData.createdBy !== userId) {
        throw new Error('Vous n\'êtes pas autorisé à soumettre ce projet');
      }

      // Mettre à jour le statut du projet
      await updateDoc(projectRef, {
        status: 'submitted',
        updatedAt: new Date()
      });

      // Créer la proposition (maintenant visible pour le responsable)
      const proposalRef = doc(this.firestore, `proposals/${projectId}`);
      await setDoc(proposalRef, {
        title: projectData.title,
        description: projectData.description,
        id: projectId,
        studentId: userId,
        studentName: projectData.studentName,
        status: 'requested',
        requestedBy: userId,
        requestedByName: projectData.studentName,
        createdBy: userId,
        createdAt: new Date(),
        milestones: projectData.milestones || [],
        progress: projectData.progress || 20,
        technologies: projectData.technologies || [],
        domain: projectData.domain || '',
        defenseDate: projectData.defenseDate || null,
        updatedAt: new Date()
      });
      console.log('Alternant submitted draft to proposal, ID:', projectId);
    } else if (userRole === 'responsable') {
      // Pour le responsable: logique existante
      const projectRef = doc(this.firestore, `projects/${projectId}`);
      const projectDoc = await getDoc(projectRef);

      if (!projectDoc.exists()) {
        throw new Error('Projet non trouvé');
      }
      const projectData = projectDoc.data() as Project;

      // Mettre à jour le statut du projet
      await updateDoc(projectRef, {
        status: 'submitted',
        updatedAt: new Date()
      });

      // Créer la proposition (maintenant visible pour les responsables)
      const proposalRef = doc(this.firestore, `proposals/${projectId}`);
      await setDoc(proposalRef, {
        title: projectData.title,
        description: projectData.description,
        id: projectId,
        studentId: null,
        studentName: null,
        status: 'available',
        createdBy: userId,
        createdAt: new Date(),
        milestones: projectData.milestones || [],
        progress: projectData.progress || 0,
        technologies: projectData.technologies || [],
        domain: projectData.domain || '',
        defenseDate: projectData.defenseDate || null,
        updatedAt: new Date()
      });
    }

    console.log('submitDraft: Draft submitted successfully, ID:', projectId);
  } catch (error: any) {
    console.error('submitDraft: Error:', error);
    throw new Error(`Failed to submit draft: ${error.message}`);
  }
}
  // services/project.service.ts
async updateProject(id: string, project: Partial<Project>): Promise<void> {
  try {
    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      throw new Error('Utilisateur non authentifié');
    }
    const projectRef = doc(this.firestore, `projects/${id}`);
    const projectDoc = await getDoc(projectRef);
    if (!projectDoc.exists()) {
      throw new Error('Projet non trouvé');
    }
    const projectData = projectDoc.data() as Project;
    const userRole = this.authService.getUserRole();

    // Vérification pour les alternants
    if (userRole === 'alternant') {
      if (projectData.studentId !== userId && projectData.createdBy !== userId) {
        throw new Error('Vous n\'êtes pas autorisé à modifier ce projet');
      }
      // Autoriser la mise à jour uniquement pour les statuts draft ou submitted
      if (!['draft', 'submitted'].includes(projectData.status)) {
        throw new Error('Vous ne pouvez modifier que les projets en brouillon ou soumis');
      }
    }

    // Préparer les données de mise à jour
    const updateData: any = {
      title: project.title,
      description: project.description,
      status: project.status,
      defenseDate: project.defenseDate,
      technologies: project.technologies,
      domain: project.domain,
      milestones: project.milestones,
      progress: project.progress,
      updatedAt: new Date()
    };

    await updateDoc(projectRef, updateData);
    console.log('updateProject: Successfully updated project, ID:', id);
  } catch (error: any) {
    console.error('updateProject: Error:', error);
    throw new Error(`Failed to update project: ${error.message || 'Unknown error'}`);
  }
}

async completeProjectUpdate(id: string, project: Partial<Project>): Promise<void> {
  try {
    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      throw new Error('Utilisateur non authentifié');
    }

    // Mettre à jour le projet
    await this.updateProject(id, project);
    
    // Synchroniser avec la proposition si elle existe
    await this.syncProjectWithProposal(id, project);
    
    console.log('completeProjectUpdate: Successfully updated project and synced proposal');
  } catch (error: any) {
    console.error('completeProjectUpdate: Error:', error);
    throw error;
  }
}

private async syncProjectWithProposal(projectId: string, project: Partial<Project>): Promise<void> {
  try {
    const proposalRef = doc(this.firestore, `proposals/${projectId}`);
    const proposalDoc = await getDoc(proposalRef);

    if (!proposalDoc.exists()) {
      console.log('syncProjectWithProposal: No proposal found, skipping sync');
      return;
    }

    const proposalData = proposalDoc.data() as Proposal;
    const userId = this.authService.getCurrentUserId();
    const userRole = this.authService.getUserRole();

    // Vérifier les permissions pour la mise à jour de la proposition
    if (userRole === 'alternant' && 
        proposalData.createdBy !== userId && 
        proposalData.requestedBy !== userId && 
        proposalData.studentId !== userId) {
      console.log('syncProjectWithProposal: User not authorized to update proposal, skipping');
      return;
    }

    // Données à synchroniser
    const syncData: any = {
      title: project.title,
      description: project.description,
      technologies: project.technologies,
      domain: project.domain,
      milestones: project.milestones,
      progress: project.progress,
      defenseDate: project.defenseDate,
      updatedAt: new Date()
    };

    // Synchroniser le statut uniquement si l'utilisateur est autorisé et si le statut est modifiable
    if (project.status && (userRole === 'responsable' || ['draft', 'submitted', 'requested'].includes(proposalData.status))) {
      syncData.status = project.status;
    }

    await updateDoc(proposalRef, syncData);
    console.log('syncProjectWithProposal: Proposal synced successfully');
  } catch (error: any) {
    console.error('syncProjectWithProposal: Error syncing proposal:', error);
    // Ne pas bloquer l'update du projet
  }
}
// Méthode pour mettre à jour les propositions
async updateProposal(id: string, proposal: Partial<Proposal>): Promise<void> {
  try {
    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      throw new Error('Utilisateur non authentifié');
    }

    const proposalRef = doc(this.firestore, `proposals/${id}`);
    const proposalDoc = await getDoc(proposalRef);
    if (!proposalDoc.exists()) {
      console.log('Proposal not found, skipping update');
      return;
    }

    const proposalData = proposalDoc.data() as Proposal;
    const userRole = this.authService.getUserRole();

    // Vérification des permissions
    if (userRole !== 'responsable' && 
        proposalData.createdBy !== userId && 
        proposalData.requestedBy !== userId) {
      console.error('updateProposal: Unauthorized');
      return; // Just skip if not authorized for proposal update
    }

    await updateDoc(proposalRef, {
      title: proposal.title,
      description: proposal.description,
      technologies: proposal.technologies,
      domain: proposal.domain,
      milestones: proposal.milestones,
      progress: proposal.progress,
      updatedAt: new Date()
    });

    console.log('updateProposal: Successfully updated proposal, ID:', id);
  } catch (error: any) {
    console.error('updateProposal: Error:', error);
    // Ne pas throw pour ne pas bloquer l'update du projet principal
    console.log('Proposal update failed but continuing with project update');
  }
}
  
}