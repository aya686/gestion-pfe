// src/app/components/project-progress.component.ts
import { Component, Input, Output, EventEmitter } from '@angular/core';

import { CommonModule } from '@angular/common';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { ProjectMilestone, Proposal } from '../../models/proposal.model';

@Component({
  selector: 'app-project-progress',
  standalone: true,
  imports: [CommonModule, MatProgressBarModule, MatIconModule, MatButtonModule],
  templateUrl: './project-progress.component.html',
  styleUrls: ['./project-progress.component.css']
})
export class ProjectProgressComponent {
  @Input() proposal!: Proposal;
  @Output() milestoneValidated = new EventEmitter<ProjectMilestone>();

  getStatusIcon(status: string): string {
    switch(status) {
      case 'completed': return 'check_circle';
      case 'pending': return 'pending';
      case 'rejected': return 'warning';
      default: return 'radio_button_unchecked';
    }
  }

  downloadFile(url: string | undefined): void {
    if (url) {
      window.open(url, '_blank');
    }
  }

  validateMilestone(milestone: ProjectMilestone): void {
    this.milestoneValidated.emit(milestone);
  }
}