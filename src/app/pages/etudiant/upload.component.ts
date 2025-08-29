import { Component, OnInit, inject  } from '@angular/core';
import { AngularFireStorage } from '@angular/fire/compat/storage';
import { Firestore, doc, updateDoc, getDoc, arrayUnion } from '@angular/fire/firestore';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { Project } from '../../models/project.model';
import { Storage, ref, uploadBytesResumable, getDownloadURL } from '@angular/fire/storage';
import { DocumentService } from '../../services/document.service';
@Component({
  selector: 'app-document-upload',
  templateUrl: './upload.component.html',
  styleUrls: ['./upload.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    MatExpansionModule,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
    RouterModule
]
})
export class DocumentUploadComponent implements OnInit {
  
  selectedFiles: {
    chargeBook?: File;
    report?: File;
    presentation?: File;
    video?: File;
  } = {};
  uploadProgress = 0;
  isUploading = false;
  uploadMessage = '';
  uploadSuccess = false;
  projectId: string | null = null;
  isProjectApproved = false;
  errorMessage: string | null = null;
private storage: Storage = inject(Storage);
 private documentService: DocumentService = inject(DocumentService);
  private firestore: Firestore = inject(Firestore);
  private snackBar: MatSnackBar = inject(MatSnackBar);
  private route: ActivatedRoute = inject(ActivatedRoute);
 
  async ngOnInit(): Promise<void> {
    this.projectId = this.route.snapshot.paramMap.get('projectId');
    if (this.projectId) {
      await this.checkProjectStatus();
    } else {
      this.errorMessage = 'Aucun projet spécifié.';
      this.snackBar.open(this.errorMessage, 'Fermer', { duration: 3000 });
    }
  }

  async checkProjectStatus(): Promise<void> {
    if (!this.projectId) return;
    try {
      const projectDoc = doc(this.firestore, `projects/${this.projectId}`);
      const projectSnapshot = await getDoc(projectDoc);
      if (projectSnapshot.exists()) {
        const project = projectSnapshot.data() as Project;
        this.isProjectApproved = project.status === 'approved';
        if (!this.isProjectApproved) {
          this.errorMessage = 'Le téléversement de documents est uniquement autorisé pour les projets approuvés.';
          this.snackBar.open(this.errorMessage, 'Fermer', { duration: 3000 });
        }
      } else {
        this.errorMessage = 'Projet non trouvé.';
        this.snackBar.open(this.errorMessage, 'Fermer', { duration: 3000 });
      }
    } catch (error) {
      console.error('checkProjectStatus: Error checking project status:', error);
      this.errorMessage = 'Erreur lors de la vérification du statut du projet.';
      this.snackBar.open(this.errorMessage, 'Fermer', { duration: 3000 });
    }
  }

  onFileSelected(event: any, type: string): void {
    if (!this.isProjectApproved) {
      this.snackBar.open('Le projet doit être approuvé pour téléverser des documents.', 'Fermer', { duration: 3000 });
      return;
    }
    this.selectedFiles[type as keyof typeof this.selectedFiles] = event.target.files[0];
  }

   async uploadFile(type: string): Promise<void> {
  if (!this.isProjectApproved || !this.projectId) return;
  const file = this.selectedFiles[type as keyof typeof this.selectedFiles];
  if (!file) return;

  this.isUploading = true;
  this.uploadProgress = 100; // Simulation pour UI
  this.uploadMessage = 'Téléversement en cours...';

  try {
    await this.documentService.uploadSmallFile(file, this.projectId, type);
    this.handleUploadSuccess(type);
  } catch (error) {
    this.handleUploadError(error);
  } finally {
    this.isUploading = false;
  }
}

  private handleUploadSuccess(type: string): void {
    this.uploadSuccess = true;
    this.uploadMessage = 'Document téléversé avec succès';
    this.isUploading = false;
    this.selectedFiles[type as keyof typeof this.selectedFiles] = undefined;
    this.snackBar.open('Fichier téléversé avec succès', 'Fermer', { duration: 3000 });
  }

  private handleUploadError(error: any): void {
    console.error('Upload error:', error);
    this.uploadSuccess = false;
    this.uploadMessage = 'Erreur lors du téléversement';
    this.isUploading = false;
    this.snackBar.open('Erreur lors du téléversement', 'Fermer', { duration: 3000 });
  }


  async saveDocumentUrl(type: string, url: string): Promise<void> {
    if (!this.projectId) return;
    try {
      const projectDoc = doc(this.firestore, `projects/${this.projectId}`);
      await updateDoc(projectDoc, {
        documents: arrayUnion({
          type,
          url,
          uploadedAt: new Date()
        })
      });
      console.log(`saveDocumentUrl: Saved document URL for type ${type} in project ${this.projectId}`);
    } catch (error) {
      console.error('saveDocumentUrl: Error saving document URL:', error);
      throw error;
    }
  }
}