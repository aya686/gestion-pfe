import { Component, OnInit } from '@angular/core';
import { ProposalService } from '../../services/proposal.service';
import { ProjectMilestone, Proposal } from '../../models/proposal.model';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Stats } from '../../models/stats.model';
import { AuthService } from '../../services/auth.service';
import { ProposalDetailsComponent } from '../responsable/proposal-details.component';
import { MatDialog } from '@angular/material/dialog';
import { FirebaseDatePipe } from '../../pipes/firebase-date.pipe';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ReactiveFormsModule } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatSelectModule } from '@angular/material/select';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { UserService } from '../../services/user.service';
import { AddProposalDialogComponent } from './add-proposal-dialog.component';
import { AssignStudentDialogComponent } from './assign-student-dialog.component';
import { Firestore, doc, updateDoc } from '@angular/fire/firestore';
import { ProjectService } from '../../services/project.service';
import { MatSnackBar } from '@angular/material/snack-bar';
@Component({
  selector: 'app-dashboard-r',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatSidenavModule,
    MatListModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatBadgeModule,
    MatTooltipModule,
    MatFormFieldModule,
    MatInputModule,
    FirebaseDatePipe,
    ReactiveFormsModule,
    MatDatepickerModule,
    MatSelectModule,
    MatNativeDateModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './dashboardR.html',
  styleUrls: ['./dashboardR.css']
})
export class AcademicDashboardComponent implements OnInit {
  stats: Stats = {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    assigned: 0,
    completed: 0,
    available: 0,
    requested: 0
  };
  searchDebounceTimer: any;
  isSearching = false;
  showAllProposals = false;
  recentProposals: Proposal[] = [];
  searchQuery: string = '';
  statusFilter: string = 'all';
  // Dans AcademicDashboardComponent
statCards: { key: keyof Stats; label: string; class: string }[] = [
  { key: 'total', label: 'Total des propositions', class: 'total' },
  { key: 'pending', label: 'En attente', class: 'pending' },
  { key: 'approved', label: 'Approuvés', class: 'approved' },
  { key: 'rejected', label: 'Rejetés', class: 'rejected' },
  { key: 'assigned', label: 'Assignés', class: 'assigned' },
  { key: 'completed', label: 'Terminés', class: 'completed' },
  { key: 'available', label: 'Disponibles', class: 'available' },
  { key: 'requested', label: 'Demandées', class: 'requested' }
];
  currentUser = { firstName: 'Responsable', lastName: 'Nom' };
  notificationsCount = 0;

  constructor(
    private proposalService: ProposalService,
    private authService: AuthService,
    private router: Router,
     private userService: UserService, 
      private snackBar: MatSnackBar ,
    private dialog: MatDialog,
     private projectService: ProjectService,
    private firestore: Firestore // Ajoutez cette injection
  ) {}

 // Dans AcademicDashboardComponent
ngOnInit(): void {
  this.authService.user$.subscribe(user => {
    if (user) {
      this.currentUser = {
        firstName: user.firstName || 'Responsable',
        lastName: user.lastName || 'Nom'
      };
    }
  });
  
  this.loadStats();
  this.loadRecentProposals();
  
  // Écouter les changements en temps réel
  this.proposalService.getProposals().subscribe(proposals => {
    this.recentProposals = proposals.sort((a, b) => {
      const dateA = a.createdAt instanceof Date ? a.createdAt : a.createdAt.toDate();
      const dateB = b.createdAt instanceof Date ? b.createdAt : b.createdAt.toDate();
      return dateB.getTime() - dateA.getTime();
    });
  });
}

// Dans AcademicDashboardComponent
loadStats(): void {
  this.proposalService.getProposals().subscribe(proposals => {
    this.stats = {
      total: proposals.length,
      pending: proposals.filter(p => p.status === 'pending').length,
      approved: proposals.filter(p => p.status === 'approved').length,
      rejected: proposals.filter(p => p.status === 'rejected').length,
      assigned: proposals.filter(p => p.status === 'assigned').length,
      completed: proposals.filter(p => p.status === 'completed').length,
      available: proposals.filter(p => p.status === 'available').length,
      requested: proposals.filter(p => p.status === 'requested').length
    };
  });
}

  loadRecentProposals(): void {
    this.proposalService.getProposals().subscribe(proposals => {
      this.recentProposals = proposals.sort((a, b) => {
        const dateA = a.createdAt instanceof Date ? a.createdAt : a.createdAt.toDate();
        const dateB = b.createdAt instanceof Date ? b.createdAt : b.createdAt.toDate();
        return dateB.getTime() - dateA.getTime();
      });
    });
  }
  filterProposals(): void {
    if (this.statusFilter === 'all') {
      this.loadRecentProposals();
    } else {
      this.proposalService.getProposals().subscribe(proposals => {
        this.recentProposals = proposals.filter(p => p.status === this.statusFilter);
      });
    }
  }

  searchProposals(): void {
    clearTimeout(this.searchDebounceTimer);
    this.isSearching = true;
    this.searchDebounceTimer = setTimeout(() => {
      if (this.searchQuery.trim()) {
        this.proposalService.searchProposals(this.searchQuery).subscribe(results => {
          this.recentProposals = results;
          this.isSearching = false;
        });
      } else {
        this.loadRecentProposals();
        this.isSearching = false;
      }
    }, 500);
  }

  

  getStatusLabel(status: string): string {
    const statusMap: Record<string, string> = {
      'pending': 'En attente',
      'approved': 'Commencé',
      'rejected': 'Rejeté',
      'assigned': 'Assigné',
      'completed': 'Terminé'
    };
    return statusMap[status] || status;
  }

  getStatValue(key: keyof Stats): number {
    return this.stats[key as keyof typeof this.stats];
  }

  logout(): void {
    this.authService.logout();
  }

  showDetails(proposal: Proposal): void {
  this.router.navigate(['/responsable/proposals', proposal.id]);
}

openAddProposalDialog(): void {
  const dialogRef = this.dialog.open(AddProposalDialogComponent, {
    width: '600px'
  });

  dialogRef.afterClosed().subscribe(result => {
    if (result) {
      this.loadStats();
      this.loadRecentProposals();
    }
  });
}

// Ajoutez cette méthode pour affecter une proposition
assignProposal(proposal: Proposal): void {
  const dialogRef = this.dialog.open(AssignStudentDialogComponent, {
    width: '500px',
    data: { proposal }
  });

  dialogRef.afterClosed().subscribe(result => {
    if (result) {
      this.loadStats();
      this.loadRecentProposals();
    }
  });
}
// Ajoutez ces méthodes
approveRequest(proposal: Proposal): void {
  if (!proposal.id || !proposal.requestedBy) return;
  
  // Affecter directement à l'étudiant qui a demandé
  this.proposalService.assignProposal(
    proposal.id, 
    proposal.requestedBy, 
    proposal.requestedByName || 'Étudiant'
  ).then(() => {
    this.loadStats();
    this.loadRecentProposals();
  });
}

rejectRequest(proposalId: string | undefined): void {
  if (!proposalId) return;
  
  // Rejeter la demande et remettre le statut à disponible
  this.proposalService.updateProposalStatus(proposalId, 'available').then(() => {
    // Effacer les informations de demande
    const proposalDoc = doc(this.firestore, `proposals/${proposalId}`);
    updateDoc(proposalDoc, {
      requestedBy: null,
      requestedByName: null
    }).then(() => {
      this.loadStats();
      this.loadRecentProposals();
    });
  });
}
// Modifiez la méthode getGlobalStatus pour gérer les nouveaux statuts
getGlobalStatus(proposal: Proposal): string {
  if (proposal.status === 'rejected') return '🟥 Rejeté';
  if (proposal.status === 'pending') return '🟡 En attente';
  if (proposal.status === 'available') return '🟢 Disponible';
  if (proposal.status === 'requested') return '🟠 Demandé';
  if (proposal.status === 'assigned') return '🔵 Assigné';
  if (proposal.status === 'completed') return '✅ Terminé';
  if (proposal.status === 'approved') return '✅ Approuvé';

  // Pour la progression des projets en cours
  if (proposal.progress === 0) return '🟥 Non commencé';
  if (proposal.progress > 0 && proposal.progress < 50) return '🟠 Commencé';
  if (proposal.progress >= 50 && proposal.progress < 100) return '🟡 En progression';
  if (proposal.progress === 100) return '✅ Terminé';

  return 'Inconnu';
}
// Ajoutez cette méthode pour récupérer le nom du créateur
getCreatorName(proposal: Proposal): string {
  if (proposal.createdBy === 'responsible') {
    return 'Responsable';
  } else if (proposal.studentName) {
    return proposal.studentName;
  } else if (proposal.createdByName) {
    return proposal.createdByName;
  }
  return 'N/A';
}

// Modifiez la méthode approveProposal pour gérer l'approbation
async approveProposal(proposalId: string | undefined): Promise<void> {
  if (!proposalId) return;
  
  try {
    // Récupérer la proposition actuelle
    const proposal = await this.proposalService.getProposalById(proposalId).toPromise();
    
    // Si le statut est déjà approved, on ne fait rien
    if (proposal?.status === 'approved') return;
    
    // Mettre à jour le statut
    await this.proposalService.updateProposalStatus(proposalId, 'approved');
    this.loadStats();
    this.loadRecentProposals();
    
    this.snackBar.open('Proposition approuvée avec succès', 'Fermer', { duration: 3000 });
  } catch (error) {
    console.error('Erreur lors de l\'approbation:', error);
    this.snackBar.open('Erreur lors de l\'approbation', 'Fermer', { duration: 3000 });
  }
}

// Modifiez la méthode rejectProposal pour gérer le rejet
async rejectProposal(proposalId: string | undefined): Promise<void> {
  if (!proposalId) return;
  
  try {
    // Récupérer la proposition actuelle
    const proposal = await this.proposalService.getProposalById(proposalId).toPromise();
    
    // Si le statut est déjà rejected, on ne fait rien
    if (proposal?.status === 'rejected') return;
    
    // Mettre à jour le statut
    await this.proposalService.updateProposalStatus(proposalId, 'rejected');
    this.loadStats();
    this.loadRecentProposals();
    
    this.snackBar.open('Proposition rejetée avec succès', 'Fermer', { duration: 3000 });
  } catch (error) {
    console.error('Erreur lors du rejet:', error);
    this.snackBar.open('Erreur lors du rejet', 'Fermer', { duration: 3000 });
  }
}}