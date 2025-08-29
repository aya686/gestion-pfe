import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Proposal } from '../../models/proposal.model';
import { CommonModule } from '@angular/common';
import { ProposalService } from '../../services/proposal.service';
import { MatIconModule } from "@angular/material/icon";
import { MatList } from "@angular/material/list";
@Component({
  selector: 'app-proposal-requests-dialog.component',
  imports: [],
  templateUrl: './proposal-requests-dialog.component.html',
  styleUrl: './proposal-requests-dialog.component.css'
})
export class ProposalRequestsDialogComponent {
}