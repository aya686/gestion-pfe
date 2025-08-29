import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ProjectService } from '../../services/project.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Project, ProjectStatus, DocumentType, ProjectMilestone } from '../../models/project.model';
import { getDoc, setDoc, Timestamp, updateDoc } from '@angular/fire/firestore';
import { Firestore, collection, doc } from '@angular/fire/firestore';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { CommonModule } from '@angular/common';
import { MatDialogModule } from '@angular/material/dialog';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-project-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatIconModule,
    MatChipsModule,
    MatDialogModule
  ],
  templateUrl: './project-form.html',
  styleUrls: ['./project-form.css']
})
export class ProjectFormComponent implements OnInit {
  projectForm: FormGroup;
  isEditMode = false;
  statusOptions: ProjectStatus[] = [
    'draft',
    'submitted',
    'under_review',
    'approved',
    'in_progress',
    'completed',
    'defended'
  ];
  documentTypes: DocumentType[] = [
    'charge_book',
    'report',
    'presentation',
    'video',
    'other'
  ];
  technologies: string[] = [
    'Angular',
    'React',
    'Node.js',
    'Python',
    'Java',
    'Spring',
    'Docker',
    'AWS'
  ];

  constructor(
    private authService: AuthService,
    private fb: FormBuilder,
    private projectService: ProjectService,
    private snackBar: MatSnackBar,
    public dialogRef: MatDialogRef<ProjectFormComponent>,
    private firestore: Firestore,
    @Inject(MAT_DIALOG_DATA) public data: { project?: Project }
  ) {
    this.projectForm = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      status: ['draft', Validators.required],
      defenseDate: [null],
      technologies: [[]],
      domain: [''],
      documents: this.fb.array([])
    });
  }

  ngOnInit(): void {
    if (this.data?.project) {
      this.isEditMode = true;
      this.initFormWithProjectData(this.data.project);
    }
  }

  private initFormWithProjectData(project: Project): void {
  const defenseDate = project.defenseDate instanceof Timestamp
    ? project.defenseDate.toDate()
    : project.defenseDate;

  this.projectForm.patchValue({
    title: project.title,
    description: project.description,
    status: project.status,
    defenseDate: defenseDate,
    technologies: project.technologies || [],
    domain: project.domain || ''
  });
  
  // Stocker createdBy pour l'utiliser plus tard
  this.projectForm.addControl('createdBy', this.fb.control(project.createdBy));
}
// project-form.component.ts
async onSubmit(): Promise<void> {
  this.projectForm.markAllAsTouched();
  if (this.projectForm.invalid) {
    this.snackBar.open('Veuillez remplir tous les champs obligatoires', 'Fermer', { duration: 3000 });
    return;
  }

  try {
    const userId = this.authService.getCurrentUserId();
    const userRole = this.authService.getUserRole();
    const formValue = this.projectForm.value;

    // GÉNÉRER UN ID UNIQUE SI C'EST UN NOUVEAU PROJET
    let projectId: string;
    if (this.isEditMode && this.data.project?.id) {
      projectId = this.data.project.id;
      console.log('Editing existing project, ID:', projectId);
    } else {
      projectId = this.generateId();
      console.log('Creating new project, generated ID:', projectId);
    }

    const status = userRole === 'responsable' ? (formValue.status || 'approved') : 
                  (formValue.status === 'draft' ? 'draft' : 'submitted');
    
    const projectData: Project = {
      id: projectId, // UTILISER L'ID CORRECT
      title: formValue.title,
      description: formValue.description,
      status: status,
      defenseDate: formValue.defenseDate,
      technologies: formValue.technologies || [],
      domain: formValue.domain || '',
      studentId: userId,
      studentName: this.authService.getCurrentUserName(),
      createdBy: userId,
      createdAt: this.isEditMode ? this.data.project?.createdAt || new Date() : new Date(),
      updatedAt: new Date(),
      progress: this.calculateProgress(status),
      milestones: this.isEditMode ? this.data.project?.milestones || this.getDefaultMilestones() : this.getDefaultMilestones(),
      documents: this.isEditMode ? this.data.project?.documents || [] : []
    };

    console.log('Project data to save:', projectData);

    if (this.isEditMode) {
      await this.projectService.completeProjectUpdate(projectId, projectData);
      this.snackBar.open('Projet mis à jour avec succès', 'Fermer', { duration: 3000 });
    } else {
      await this.projectService.createProjectAndProposal(projectData);
      this.snackBar.open('Projet créé avec succès', 'Fermer', { duration: 3000 });
    }
    
    this.dialogRef.close(true);
  } catch (error: any) {
    console.error('onSubmit: Error:', error);
    this.snackBar.open('Erreur: ' + error.message, 'Fermer', { duration: 5000 });
  }
}

async saveAsDraft(): Promise<void> {
  try {
    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      throw new Error('Utilisateur non authentifié');
    }

    const formValue = this.projectForm.value;
    
    const projectData: Project = {
      id: this.isEditMode ? this.data.project?.id || this.generateId() : this.generateId(),
      title: formValue.title,
      description: formValue.description,
      status: 'draft',
      defenseDate: formValue.defenseDate,
      technologies: formValue.technologies || [],
      domain: formValue.domain || '',
      studentId: userId, // Doit être l'UID de l'utilisateur connecté
      studentName: this.authService.getCurrentUserName(),
      createdBy: userId, // Doit être l'UID de l'utilisateur connecté
      createdAt: this.isEditMode ? this.data.project?.createdAt || new Date() : new Date(),
      updatedAt: new Date(),
      progress: this.calculateProgress('draft'),
      milestones: this.isEditMode ? this.data.project?.milestones || this.getDefaultMilestones() : this.getDefaultMilestones(),
      documents: this.isEditMode ? this.data.project?.documents || [] : []
    };

    if (this.isEditMode && this.data.project?.id) {
      await this.projectService.completeProjectUpdate(this.data.project.id, projectData);
    } else {
      await this.projectService.createProjectAndProposal(projectData);
    }
    
    this.snackBar.open('Brouillon enregistré avec succès', 'Fermer', { duration: 3000 });
    this.dialogRef.close(true);
  } catch (error) {
    console.error('saveAsDraft: Error:', error);
    this.snackBar.open('Erreur lors de l\'enregistrement du brouillon', 'Fermer', { duration: 3000 });
  }
}
async submitProject(): Promise<void> {
  try {
    if (this.isEditMode && this.data.project?.id && this.data.project.status === 'draft') {
      // Si c'est un brouillon existant, utiliser submitDraft
      await this.projectService.submitDraft(this.data.project.id);
      this.snackBar.open('Projet soumis avec succès', 'Fermer', { duration: 3000 });
    } else {
      // Sinon, procéder normalement mais avec le bon statut
      const userRole = this.authService.getUserRole();
      const status = userRole === 'alternant' ? 'submitted' : this.projectForm.value.status;
      this.projectForm.patchValue({ status: status });
      await this.onSubmit();
    }
    this.dialogRef.close(true);
  } catch (error: any) {
    console.error('submitProject: Error:', error);
    this.snackBar.open('Erreur lors de la soumission: ' + error.message, 'Fermer', { duration: 5000 });
  }
}

  async updateAsDraft(): Promise<void> {
    this.projectForm.patchValue({ status: 'draft' });
    console.log('updateAsDraft: Updating project as draft');
    await this.onSubmit();
  }



  private generateId(): string {
    return doc(collection(this.firestore, '_')).id;
  }

  private calculateProgress(status: ProjectStatus): number {
    const statusWeights: Record<ProjectStatus, number> = {
      'assigned':0,
      'draft': 0,
      'submitted': 20,
      'under_review': 30,
      'approved': 50,
      'in_progress': 70,
      'completed': 90,
      'defended': 100,
      rejected: 0
    };
    return statusWeights[status] || 0;
  }

  private getDefaultMilestones(): ProjectMilestone[] {
    return [
      { name: 'Cahier des charges', status: 'not_started' },
      { name: 'Rapport intermédiaire', status: 'not_started' },
      { name: 'Rapport final', status: 'not_started' },
      { name: 'Soutenance', status: 'not_started' }
    ];
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }
  

  getStatusLabel(status: ProjectStatus): string {
    const statusLabels: Record<ProjectStatus, string> = {
      'assigned':'assigné',
      'draft': 'Brouillon',
      'submitted': 'Soumis',
      'under_review': 'En revue',
      'approved': 'Approuvé',
      'in_progress': 'En cours',
      'completed': 'Terminé',
      'defended': 'Soutenu',
      rejected: ''
    };
    return statusLabels[status] || status;
  }
async submitDraft(projectId: string): Promise<void> {
  try {
    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      throw new Error('Utilisateur non authentifié');
    }

    const userRole = this.authService.getUserRole();
    
    if (userRole === 'alternant') {
      // Pour l'alternant: transformer le brouillon en proposition
      const projectRef = doc(this.firestore, `projects/${projectId}`);
      const projectDoc = await getDoc(projectRef);
      
      if (!projectDoc.exists()) {
        throw new Error('Projet non trouvé');
      }

      const projectData = projectDoc.data() as Project;

      // Mettre à jour le statut du projet
      await updateDoc(projectRef, {
        status: 'submitted',
        updatedAt: new Date()
      });

      // Créer la proposition (maintenant visible pour le responsable)
      const proposalRef = doc(this.firestore, `proposals/${projectId}`);
      await setDoc(proposalRef, {
        title: projectData.title,
        description: projectData.description,
        id: projectId,
        studentId: userId,
        studentName: projectData.studentName,
        status: 'requested',
        requestedBy: userId,
        createdBy: userId,
        createdAt: new Date(),
        milestones: projectData.milestones || [],
        progress: projectData.progress || 0,
        technologies: projectData.technologies || [],
        domain: projectData.domain || '',
        defenseDate: projectData.defenseDate || null
      });

      console.log('Alternant submitted draft to proposal, ID:', projectId);
    }
    
  } catch (error: any) {
    console.error('submitDraft: Error:', error);
    throw new Error(`Failed to submit draft: ${error.message}`);
  }
}

}