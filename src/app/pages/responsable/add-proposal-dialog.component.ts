// add-proposal-dialog.component.ts
import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogContent, MatDialogModule } from '@angular/material/dialog';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ProposalService } from '../../services/proposal.service';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-add-proposal-dialog',
    templateUrl: './add-proposal-dialog.component.html',
  styleUrl: './add-proposal-dialog.component.css',
  imports: [MatDialogContent, MatInputModule, MatDialogModule ,CommonModule,
    ReactiveFormsModule, 
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule]
})
export class AddProposalDialogComponent {
  proposalForm: FormGroup;

  constructor(
    public dialogRef: MatDialogRef<AddProposalDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private fb: FormBuilder,
    private proposalService: ProposalService
  ) {
    this.proposalForm = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      technologies: [''],
      domain: ['']
    });
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onSubmit(): void {
    if (this.proposalForm.valid) {
      const formValue = this.proposalForm.value;
      const proposal = {
        title: formValue.title,
        description: formValue.description,
        studentId: '',
        studentName: '',
        createdBy: 'responsible',
        status: 'available',
        createdAt: new Date(),
        milestones: [],
        progress: 0,
        technologies: formValue.technologies ? formValue.technologies.split(',').map((t: string) => t.trim()) : [],
        domain: formValue.domain
      };
      
      this.proposalService.createProposal(proposal as any).then(() => {
        this.dialogRef.close(true);
      });
    }
  }
}