import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TopicRequestService } from '../../services/topic-request.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatDialogContent, MatDialogModule } from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";

@Component({
  selector: 'app-request-topic',
  templateUrl: './request-topic-dialog.component.html',
  styleUrls: ['./request-topic-dialog.component.css'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatDialogContent,
    MatDialogModule,
    MatIconModule
]
})
export class RequestTopicComponent {
  requestForm: FormGroup;
  domains = ['IA', 'Web', 'Mobile', 'Cloud', 'Cybersécurité', 'IoT'];
  technologies = ['Angular', 'React', 'Node.js', 'Python', 'Java', 'Flutter'];
submitting = false;
  constructor(
    private fb: FormBuilder,
    private topicRequestService: TopicRequestService,
    private snackBar: MatSnackBar
  ) {
    this.requestForm = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      domain: ['', Validators.required],
      technologies: [[], Validators.required],
      additionalNotes: ['']
    });
  }

 async submitRequest(): Promise<void> {
  if (this.requestForm.invalid) return;

  this.submitting = true;
  try {
    await this.topicRequestService.submitRequest(this.requestForm.value);
    this.snackBar.open('Demande envoyée avec succès', 'Fermer', { duration: 3000 });
    this.requestForm.reset();
  } catch (error) {
    console.error(error);
    this.snackBar.open('Erreur lors de l\'envoi de la demande', 'Fermer', { duration: 3000 });
  } finally {
    this.submitting = false;
  }
}
}