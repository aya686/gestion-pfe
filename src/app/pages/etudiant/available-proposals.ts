import { Component } from '@angular/core';
import { ProposalService } from '../../services/proposal.service';
import { Etudiant } from './etudiant';
import { Proposal } from '../../models/proposal.model';
import { MatCard, MatCardModule } from "@angular/material/card";
import { MatIconModule } from "@angular/material/icon";
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Auth } from '@angular/fire/auth';

@Component({
  selector: 'app-available-proposals',
  imports: [MatCard, MatCardModule, MatIconModule, CommonModule],
  templateUrl: './available-proposals.html',
  styleUrl: './available-proposals.css'
})
export class AvailableProposals {
proposals: Proposal[] = [];
  currentUser: any;
  isRequesting = false;
currentUserId: string = '';
  constructor(
    private proposalService: ProposalService,
    private authService: AuthService,
    private snackBar: MatSnackBar,
     private auth: Auth, 
  ) {}

 ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.currentUser = user;
      this.currentUserId = this.auth.currentUser?.uid || '';
      this.loadAvailableProposals();
    });
  }
  loadAvailableProposals(): void {
    this.proposalService.getProposals().subscribe(proposals => {
      this.proposals = proposals.filter(p => p.status === 'available' || 
        (p.status === 'requested' && p.currentRequest === this.currentUserId));
    });
  }
canRequest(proposal: Proposal): boolean {
    // Vérifiez si l'étudiant peut faire une demande
    if (!this.currentUserId) return false;
    
    // Si déjà refusé
    if (proposal.rejectedRequests?.includes(this.currentUserId)) {
      return false;
    }
    
    // Si déjà une demande en cours (par quelqu'un d'autre)
    if (proposal.currentRequest && proposal.currentRequest !== this.currentUserId) {
      return false;
    }
    
    return proposal.status === 'available' || 
           (proposal.status === 'requested' && proposal.currentRequest === this.currentUserId);
  }

  getRequestStatus(proposal: Proposal): string {
    if (!this.currentUserId) return '';

    if (proposal.rejectedRequests?.includes(this.currentUserId)) {
      return 'refused';
    }
    
    if (proposal.currentRequest === this.currentUserId) {
      return 'pending';
    }
    
    if (proposal.currentRequest && proposal.currentRequest !== this.currentUserId) {
      return 'occupied';
    }
    
    return 'available';
  }

  requestProposal(proposalId: string): void {
    const currentAuthUser = this.auth.currentUser;
    
    if (currentAuthUser && this.currentUser) {
      this.isRequesting = true;
      
      const studentId = currentAuthUser.uid;
      const studentName = `${this.currentUser.firstName || ''} ${this.currentUser.lastName || ''}`.trim();
      
      this.proposalService.requestProposal(
        proposalId, 
        studentId, 
        studentName
      ).then(() => {
        this.snackBar.open('Demande envoyée avec succès! En attente de réponse.', 'Fermer', { duration: 3000 });
        this.loadAvailableProposals();
        this.isRequesting = false;
      }).catch(error => {
        console.error('Erreur lors de la demande:', error);
        this.snackBar.open(error.message || 'Erreur lors de l\'envoi de la demande', 'Fermer', { duration: 3000 });
        this.isRequesting = false;
      });
    }
  }

  cancelRequest(proposalId: string): void {
    const studentId = this.auth.currentUser?.uid;
    
    if (studentId) {
      this.proposalService.cancelRequest(proposalId, studentId)
        .then(() => {
          this.snackBar.open('Demande annulée avec succès', 'Fermer', { duration: 3000 });
          this.loadAvailableProposals();
        })
        .catch(error => {
          console.error('Erreur lors de l\'annulation:', error);
          this.snackBar.open(error.message || 'Erreur lors de l\'annulation', 'Fermer', { duration: 3000 });
        });
    }
  }
  // Dans available-proposals.component.ts
getStatusText(proposal: Proposal): string {
  const status = this.getRequestStatus(proposal);
  switch (status) {
    case 'refused': return 'Demande refusée';
    case 'pending': return 'En attente';
    case 'occupied': return 'Occupé';
    default: return 'Disponible';
  }
}
}