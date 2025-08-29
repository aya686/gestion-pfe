import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { ProjectService } from '../../services/project.service';
import { ProposalService } from '../../services/proposal.service';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ProjectFormComponent } from '../etudiant/project-form';
import { Project, ProjectStatus, ProjectDocument } from '../../models/project.model';
import { Proposal } from '../../models/proposal.model';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { firstValueFrom, Subscription, combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CommonModule } from '@angular/common';
import { Firestore, collection, query, where, collectionData, Timestamp } from '@angular/fire/firestore';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-project-management',
  templateUrl: './projects.component.html',
  styleUrls: ['./projects.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule
  ]
})
export class ProjectManagementComponent implements OnInit, OnDestroy {
  items: (Project | Proposal)[] = [];
  loading = true;
  hasProjects = false;
  errorMessage: string | null = null;
  isResponsable = false;
  private projectService = inject(ProjectService);
  private proposalService = inject(ProposalService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  private authService = inject(AuthService);
  private router = inject(Router);
  private firestore = inject(Firestore);
  private userSubscription: Subscription | null = null;
  private refreshSubscription: Subscription | null = null;

  ngOnInit(): void {
    console.log('ProjectManagementComponent: ngOnInit');
    this.userSubscription = this.authService.user$.subscribe(user => {
      console.log('AuthService user$ emitted:', user);
      this.isResponsable = user?.role === 'responsable';
      if (user && this.authService.getCurrentUserId()) {
        console.log('User authenticated, loading projects/proposals for UID:', this.authService.getCurrentUserId());
        this.loadProjectsAndProposals();
        this.setupRealTimeUpdates();
      } else {
        console.log('No user authenticated or no userId, resetting list');
        this.loading = false;
        this.items = [];
        this.hasProjects = false;
        this.errorMessage = 'Veuillez vous connecter pour voir vos projets.';
      }
    });
  }

  ngOnDestroy(): void {
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
    }
    if (this.refreshSubscription) {
      this.refreshSubscription.unsubscribe();
    }
  }

loadProjectsAndProposals(): void {
  this.loading = true;
  this.errorMessage = null;
  const userId = this.authService.getCurrentUserId();
  console.log('loadProjectsAndProposals: Fetching for user ID:', userId);

  if (!userId) {
    console.warn('loadProjectsAndProposals: No userId, cannot fetch');
    this.loading = false;
    this.errorMessage = 'Utilisateur non authentifié. Veuillez vous reconnecter.';
    return;
  }

  if (this.isResponsable) {
    // POUR LE RESPONSABLE: voir seulement les propositions (pas les brouillons d'alternants)
    const proposalsQuery = query(
      collection(this.firestore, 'proposals'),
      where('status', 'in', ['available', 'assigned', 'requested'])
    );

    collectionData(proposalsQuery, { idField: 'id' }).pipe(
      map(data => data as Proposal[])
    ).subscribe({
      next: (proposals) => {
        this.items = proposals;
        this.hasProjects = this.items.length > 0;
        this.loading = false;
        console.log('Responsable loaded proposals only (no drafts):', this.items);
      },
      error: (err) => {
        console.error('Error loading responsable data:', err);
        this.loading = false;
        this.errorMessage = 'Erreur lors du chargement';
      }
    });
  } else {
    // POUR L'ALTERNANT: voir ses projets (y compris brouillons) ET ses propositions
    combineLatest([
      this.projectService.getStudentProjects(),
      this.projectService.getStudentProposals()
    ]).pipe(
      map(([projects, proposals]) => {
        // Filtrer pour éviter les doublons: si un projet existe, ne pas montrer la proposition correspondante
        const projectIds = projects.map(p => p.id);
        const filteredProposals = proposals.filter(proposal => 
          !projectIds.includes(proposal.id)
        );
        return [...projects, ...filteredProposals] as (Project | Proposal)[];
      })
    ).subscribe({
      next: (items) => {
        this.items = items;
        this.hasProjects = items.length > 0;
        this.loading = false;
        console.log('Alternant loaded (projects + proposals):', items);
      },
      error: (err) => {
        console.error('Error loading alternant data:', err);
        this.loading = false;
        this.errorMessage = 'Erreur lors du chargement';
      }
    });
  }
}
  openAddProjectDialog(): void {
    this.loading = true;
    const dialogRef = this.dialog.open(ProjectFormComponent, {
      width: '600px'
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        console.log('openAddProjectDialog: New project/proposal added, reloading');
        this.loadProjectsAndProposals();
      } else {
        this.loading = false;
      }
    });
  }

  editProject(item: Project | Proposal): void {
  this.loading = true;
  const dialogRef = this.dialog.open(ProjectFormComponent, {
    width: '600px',
    data: { project: item, isEdit: true }
  });
  dialogRef.afterClosed().subscribe(updated => {
    if (updated) {
      console.log('editProject: Updated, reloading');
      this.loadProjectsAndProposals();
    } else {
      this.loading = false;
    }
  });
}


  

  // projects.component.ts
async confirmDelete(item: Project | Proposal): Promise<void> {
  const dialogRef = this.dialog.open(ConfirmDialogComponent, {
    data: {
      title: 'Confirmer la suppression',
      message: 'Êtes-vous sûr de vouloir supprimer cet élément?'
    }
  });

  const confirmed = await firstValueFrom(dialogRef.afterClosed());
  if (confirmed && item.id) {
    this.loading = true;
    try {
      if ('milestones' in item && 'documents' in item) {
        // Project
        await this.projectService.deleteProject(item.id);
        console.log('confirmDelete: Project deleted, ID:', item.id);
      } else {
        // Proposal
        await this.proposalService.deleteProposal(item.id);
        console.log('confirmDelete: Proposal deleted, ID:', item.id);
      }
      this.snackBar.open('Élément supprimé avec succès', 'Fermer', { duration: 3000 });
      this.loadProjectsAndProposals(); // Refresh the list
    } catch (error: any) {
      console.error('confirmDelete: Error:', error);
      this.snackBar.open(error.message || 'Erreur lors de la suppression', 'Fermer', { duration: 5000 });
      this.loading = false;
    }
  }
}
  navigateToUpload(item: Project | Proposal): void {
    if (!item.id) return;
    const baseUrl = window.location.origin;
    window.location.href = `${baseUrl}/alternant/upload/${item.id}`;
  }

  

  getStatusLabel(status: string): string {
    const statusMap: Record<string, string> = {
      draft: 'Brouillon',
      submitted: 'Soumis',
      under_review: 'En revue',
      approved: 'Approuvé',
      in_progress: 'En cours',
      completed: 'Terminé',
      defended: 'Soutenu',
      rejected: 'Rejeté',
      requested: 'En attente',
      available: 'Disponible'
    };
    return statusMap[status] || status;
  }

  getMilestoneIcon(name: string): string {
    const iconMap: Record<string, string> = {
      'Cahier des charges': 'description',
      'Rapport': 'article',
      'Présentation': 'slideshow',
      'Vidéo': 'videocam',
      'Soutenance': 'school',
      'charge_book': 'description',
      'report': 'article',
      'presentation': 'slideshow',
      'video': 'videocam',
      'other': 'attach_file'
    };
    return iconMap[name] || 'help_outline';
  }

  viewDocument(url: string): void {
    if (url) {
      window.open(url, '_blank');
    }
  }

  formatDate(date: Date | Timestamp): Date {
    return date instanceof Timestamp ? date.toDate() : date;
  }

  formatFirebaseDate(date: Date | Timestamp): Date {
    return date instanceof Timestamp ? date.toDate() : date;
  }

  hasDocuments(item: Project | Proposal): boolean {
    return 'documents' in item && Array.isArray(item.documents) && item.documents.length > 0;
  }

  getCurrentUserId(): string | null {
    return this.authService.getCurrentUserId();
  }

private setupRealTimeUpdates(): void {
  const userId = this.authService.getCurrentUserId();
  if (userId) {
    if (this.isResponsable) {
      // Pour le responsable: surveiller seulement les propositions
      const proposalsQuery = query(
        collection(this.firestore, 'proposals'),
        where('status', 'in', ['available', 'assigned', 'requested'])
      );
      
      this.refreshSubscription = collectionData(proposalsQuery, { idField: 'id' }).subscribe({
        next: (proposals) => {
          this.items = proposals as Proposal[];
          this.hasProjects = this.items.length > 0;
          this.loading = false;
          console.log('Real-time update: Responsable proposals loaded:', this.items);
        },
        error: (err) => {
          console.error('setupRealTimeUpdates: Error:', err);
          this.loading = false;
          this.errorMessage = 'Erreur lors de la mise à jour en temps réel.';
        }
      });
    } else {
      // Pour l'alternant: surveiller projets et propositions
      const projectsQuery = query(collection(this.firestore, 'projects'), where('studentId', '==', userId));
      const proposalsQuery = query(collection(this.firestore, 'proposals'), where('studentId', '==', userId));
      
      this.refreshSubscription = combineLatest([
        collectionData(projectsQuery, { idField: 'id' }).pipe(map(data => data as Project[])),
        collectionData(proposalsQuery, { idField: 'id' }).pipe(map(data => data as Proposal[]))
      ]).pipe(
        map(([projects, proposals]) => {
          // Filtrer les doublons
          const projectIds = projects.map(p => p.id);
          const filteredProposals = proposals.filter(proposal => 
            !projectIds.includes(proposal.id)
          );
          return [...projects, ...filteredProposals];
        })
      ).subscribe({
        next: (items) => {
          this.items = items;
          this.hasProjects = items.length > 0;
          this.loading = false;
          console.log('Real-time update: Alternant items loaded:', this.items);
        },
        error: (err) => {
          console.error('setupRealTimeUpdates: Error:', err);
          this.loading = false;
          this.errorMessage = 'Erreur lors de la mise à jour en temps réel.';
        }
      });
    }
  }
}
 // Dans ProjectManagementComponent, ajoutez ces méthodes :

canEdit(item: Project | Proposal): boolean {
  if (this.isResponsable) {
    // Le responsable peut modifier dans tous les statuts
    return true;
  } else {
    // L'alternant peut modifier dans tous les statuts aussi
    return this.isOwner(item);
  }
}

canDelete(item: Project | Proposal): boolean {
  if (this.isResponsable) {
    // Le responsable peut supprimer dans tous les statuts
    return true;
  } else {
    // L'alternant peut supprimer seulement dans certains statuts
    const deletableStatuses = ['draft', 'requested', 'submitted', 'rejected'];
    return this.isOwner(item) && deletableStatuses.includes(item.status);
  }
}

canUploadDocuments(item: Project | Proposal): boolean {
  // Activer le téléversement seulement pour les projets assignés/approuvés/en cours
  const uploadableStatuses = ['approved', 'assigned', 'in_progress', 'completed'];
  return uploadableStatuses.includes(item.status);
}

// Modifiez la méthode isOwner pour mieux gérer les deux types
isOwner(item: Project | Proposal): boolean {
  const userId = this.authService.getCurrentUserId();
  if (!userId) return false;
  
  if (this.isProject(item)) {
    // Pour les projets: vérifier studentId OU createdBy (pour le responsable)
    return item.studentId === userId || item.createdBy === userId;
  } else {
    // Pour les propositions: vérifier createdBy OU requestedBy
    const proposal = item as Proposal;
    return proposal.createdBy === userId || proposal.requestedBy === userId;
  }
}

// Méthode utilitaire pour distinguer les projets des propositions
isProject(item: Project | Proposal): item is Project {
  return 'milestones' in item && 'documents' in item;
}
}