
import { Component, OnInit } from '@angular/core';
import { ProposalService } from '../../services/proposal.service';
import { Proposal } from '../../models/proposal.model';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';


@Component({
  selector: 'app-proposals-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './proposals-list.component.html',
  styleUrls: ['./proposals-list.component.css']
})
export class ProposalsListComponent implements OnInit {
  proposals: Proposal[] = [];
  filteredProposals: Proposal[] = [];
  searchQuery: string = '';
  statusFilter: string = 'all';

  constructor(private proposalService: ProposalService) {}

  ngOnInit(): void {
    this.loadProposals();
  }

  loadProposals(): void {
    this.proposalService.getProposals().subscribe(proposals => {
      this.proposals = proposals;
      this.filteredProposals = [...proposals];
    });
  }

  searchProposals(): void {
    if (this.searchQuery.trim() === '') {
      this.filteredProposals = [...this.proposals];
    } else {
      this.proposalService.searchProposals(this.searchQuery).subscribe(results => {
        this.filteredProposals = results;
      });
    }
  }

  filterByStatus(): void {
    if (this.statusFilter === 'all') {
      this.filteredProposals = [...this.proposals];
    } else {
      this.filteredProposals = this.proposals.filter(p => p.status === this.statusFilter);
    }
  }

  approveProposal(proposalId: string | undefined): void {
  if (!proposalId) return;
  this.proposalService.updateProposalStatus(proposalId, 'approved').then(() => {
    this.loadProposals();
  });
}

rejectProposal(proposalId: string | undefined): void {
  if (!proposalId) return;
  this.proposalService.updateProposalStatus(proposalId, 'rejected').then(() => {
    this.loadProposals();
  });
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
} 