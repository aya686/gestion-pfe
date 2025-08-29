import { Component } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { RequestTopicComponent } from './request-topic-dialog.component';
import { AuthService } from '../../services/auth.service';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ProposalService } from '../../services/proposal.service';

@Component({
  selector: 'app-alternant-dashboard',
  templateUrl: './etudiant.html',
  styleUrls: ['./etudiant.css'],
  imports: [
    CommonModule,
    MatSidenavModule,
    MatListModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatBadgeModule,
    MatTooltipModule,
    RouterModule
  ]
})
export class Etudiant {
  notificationsCount = 3;
 currentUser: any;
  constructor(
    private dialog: MatDialog,
    private router: Router,
    private authService: AuthService,
    private proposalService: ProposalService 
  ) { this.authService.user$.subscribe(user => {
      if (user) {
        this.currentUser = user;
      }
    });}

  openRequestTopicDialog(): void {
    this.dialog.open(RequestTopicComponent, {
      width: '600px'
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
   requestProposal(proposalId: string): void {
    if (this.currentUser) {
      this.proposalService.requestProposal(
        proposalId, 
        this.currentUser.uid, 
        `${this.currentUser.firstName} ${this.currentUser.lastName}`
      ).then(() => {
        // Afficher un message de confirmation
      });
    }
  }
}