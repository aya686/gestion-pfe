import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogTitle } from '@angular/material/dialog';
import { UserService } from '../../services/user.service';
import { User } from '../../models/user.model';
import { ProposalService } from '../../services/proposal.service';
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from "@angular/material/icon";

@Component({
  selector: 'app-assign-student-dialog',
  standalone: true, // Ajoutez cette ligne
  imports: [
    CommonModule,
    FormsModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatIconModule
],
  templateUrl: './assign-student-dialog.component.html',
  styleUrls: ['./assign-student-dialog.component.css'] // Correction de styleUrl à styleUrls
})
export class AssignStudentDialogComponent implements OnInit {
  students: User[] = [];
  selectedStudentId: string = '';
  isLoading = true;

  constructor(
    public dialogRef: MatDialogRef<AssignStudentDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private userService: UserService,
    private proposalService: ProposalService
  ) {}

  ngOnInit(): void {
    this.loadStudents();
  }

  loadStudents(): void {
    this.isLoading = true;
    this.userService.getStudents().subscribe({
      next: (students) => {
        this.students = students;
        this.isLoading = false;
        console.log('Étudiants chargés:', students); // Debug
      },
      error: (error) => {
        console.error('Erreur lors du chargement des étudiants:', error);
        this.isLoading = false;
      }
    });
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onAssign(): void {
    if (this.selectedStudentId) {
      const student = this.students.find(s => s.id === this.selectedStudentId);
      if (student) {
        this.proposalService.assignProposal(
          this.data.proposal.id, 
          this.selectedStudentId, 
          `${student.firstName} ${student.lastName}`
        ).then(() => {
          this.dialogRef.close(true);
        }).catch(error => {
          console.error('Erreur lors de l\'affectation:', error);
        });
      }
    }
  }
}