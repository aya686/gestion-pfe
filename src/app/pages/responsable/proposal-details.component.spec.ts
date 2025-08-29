// proposal-details.component.ts
import { Component, OnInit } from '@angular/core';
import { ProposalService } from '../../services/proposal.service';
import { Proposal } from '../../models/proposal.model';
import { ActivatedRoute } from '@angular/router';
import { UserService } from '../../services/user.service';
import { User } from '../../models/user.model';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCardHeader, MatCardModule } from "@angular/material/card";

@Component({
  selector: 'app-proposal-details',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatIconModule,
    MatButtonModule,
    MatCardHeader,
    MatCardModule
],
  templateUrl: './proposal-details.component.html',
  styleUrls: ['./proposal-details.component.css']
})
export class ProposalDetailsComponent implements OnInit {
  proposal!: Proposal;
  proposalId: string = '';
  students: User[] = [];
  selectedStudent: string = '';
  selectedMilestone: any = null;
  newFeedback: string = '';
  defenseDate: string = '';

  constructor(
    private route: ActivatedRoute,
    private proposalService: ProposalService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.proposalId = this.route.snapshot.params['id'];
    this.loadProposal();
    this.loadStudents();
  }

  loadProposal(): void {
    this.proposalService.getProposalById(this.proposalId).subscribe(proposal => {
      this.proposal = proposal;
    });
  }

  loadStudents(): void {
    this.userService.getStudents().subscribe(students => {
      this.students = students;
    });
  }

  assignProposal(): void {
    if (this.selectedStudent) {
      this.proposalService.assignProposal(this.proposalId, this.selectedStudent).then(() => {
        this.loadProposal();
      });
    }
  }

  downloadDocument(url: string | undefined): void {
    if (url) {
      window.open(url, '_blank');
    }
  }

  getStatusLabel(status: string): string {
    const statusMap: Record<string, string> = {
      'pending': 'En attente',
      'approved': 'Approuvé',
      'rejected': 'Rejeté',
      'assigned': 'Assigné',
      'completed': 'Terminé'
    };
    return statusMap[status] || status;
  }

  getGlobalStatus(progress: number): string {
    if (progress >= 100) return 'Terminé';
    if (progress >= 75) return 'Bien avancé';
    if (progress >= 50) return 'En cours';
    if (progress >= 25) return 'Débuté';
    return 'Non commencé';
  }

  setSelectedMilestone(milestone: any): void {
    this.selectedMilestone = this.selectedMilestone === milestone ? null : milestone;
    this.newFeedback = milestone.feedback || '';
  }

  validateMilestone(milestone: any): void {
    // Implementation for validating a milestone
  }

  rejectMilestone(milestone: any): void {
    // Implementation for rejecting a milestone
  }

  saveFeedback(milestone: any): void {
    // Implementation for saving feedback
  }

  scheduleDefense(): void {
    // Implementation for scheduling defense
  }

  formatDate(date: string): string {
    // Implementation for formatting date
    return new Date(date).toLocaleDateString();
  }
}