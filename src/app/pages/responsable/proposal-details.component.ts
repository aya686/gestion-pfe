import { Component, OnInit, inject } from '@angular/core';
import { ProposalService } from '../../services/proposal.service';
import { ProjectMilestone, Proposal } from '../../models/proposal.model';
import { ActivatedRoute } from '@angular/router';
import { UserService } from '../../services/user.service';
import { User } from '../../models/user.model';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MilestoneStatus } from '../../models/proposal.model';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { VideoPreview } from '../../video-preview/video-preview';
@Component({
  selector: 'app-proposal-details',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    MatFormFieldModule,
    MatSelectModule,
    MatSidenavModule,
    MatListModule,
    MatToolbarModule,
    MatBadgeModule,
    MatTooltipModule,
    RouterModule
  ],
  templateUrl: './proposal-details.component.html',
  styleUrls: ['./proposal-details.component.css']
})
export class ProposalDetailsComponent implements OnInit {
  private proposalService = inject(ProposalService);
  private userService = inject(UserService);
  private route = inject(ActivatedRoute);
  private sanitizer = inject(DomSanitizer);
  private snackBar = inject(MatSnackBar);
  proposal: Proposal = {
    title: '',
    description: '',
    studentName: '',
    studentId: '',
    status: 'pending',
    milestones: [],
    progress: 0,
    createdAt: new Date(),
    createdBy: 'student',
    
  };
  proposalId: string = '';
  students: User[] = [];
  selectedStudentId: string = '';
selectedStudentName: string = '';
  newFeedback: string = '';
  selectedMilestone?: ProjectMilestone;
  defenseDate: Date | null = null;
  newDefenseDate: string = '';
  currentUser = { firstName: 'Prénom', lastName: 'Nom' };
  notificationsCount = 3;

  ngOnInit(): void {
    this.proposalId = this.route.snapshot.params['id'];
    // Delay loading to ensure DI context is ready
    setTimeout(() => {
      this.loadProposal();
      this.loadStudents();
    }, 0);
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
 constructor(
    // ... autres injections ...
    private dialog: MatDialog // Ajoutez cette injection
  ) {}


  // Pour télécharger le fichier
  downloadFile(fileUrl: string, fileName: string): void {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileName || 'document';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }




 // Remplacez la méthode assignProposal() :
assignProposal(): void {
  if (this.selectedStudentId) { // Changez cette ligne
    this.proposalService.assignProposal(this.proposalId, this.selectedStudentId, this.selectedStudentName).then(() => {
      this.loadProposal();
    });
  }
}

  
 getStatusIcon(status: string): string {
    switch(status) {
      case 'completed': return 'check_circle';
      case 'pending': return 'pending';
      case 'rejected': return 'warning';
      default: return 'radio_button_unchecked';
    }
  }
  getStatusLabel(status: string): string {
  const statusMap: Record<string, string> = {
    'pending': 'En attente',
    'approved': 'Commencé',
    'rejected': 'Rejeté',
    'assigned': 'Assigné',
    'completed': 'Terminé'
  };
  return statusMap[status] || status;
}
close(): void {
    window.history.back();
  }
  formatDate(date: any): string {
    if (!date) return 'Non spécifiée';
    const jsDate = date.toDate ? date.toDate() : new Date(date);
    return jsDate.toLocaleDateString('fr-FR');
  }

  scheduleDefense(): void {
    if (this.defenseDate && this.proposal.id) {
      this.proposalService.scheduleDefense(this.proposal.id, this.defenseDate)
        .then(() => this.loadProposal());
    }
  }

  setSelectedMilestone(milestone: any): void {
    this.selectedMilestone = this.selectedMilestone === milestone ? null : milestone;
    this.newFeedback = milestone.feedback || '';
  }

  validateMilestone(milestone: ProjectMilestone): void {
    if (this.proposal.status === 'rejected') {
      this.snackBar.open('Le projet est rejeté. Veuillez valider le projet d\'abord.', 'Fermer', { duration: 3000 });
      return;
    }
    milestone.status = 'approved';
    this.updateProposal();
  }

  rejectMilestone(milestone: ProjectMilestone): void {
    milestone.status = 'rejected';
    milestone.feedback = this.newFeedback;
    this.updateProposal();
    this.newFeedback = '';
  }

  saveFeedback(milestone: ProjectMilestone): void {
  milestone.feedback = this.newFeedback;
  this.updateProposal();
  this.selectedMilestone = undefined; // <-- correction ici
  this.newFeedback = '';
}

  private updateProposal(): void {
  const validStatuses: MilestoneStatus[] = ['completed', 'approved'];
  const completed = this.proposal.milestones.filter(m => validStatuses.includes(m.status)).length;
  this.proposal.progress = Math.round(
    (completed / this.proposal.milestones.length) * 100
  );
  this.proposalService.updateProposal(this.proposal).then(() => {
    this.loadProposal();
  });
}
  getGlobalStatus(progress: number): string {
    if (progress === 0) return '🟥 Non commencé';
    if (progress > 0 && progress < 50) return '🟠 Commencé';
    if (progress >= 50 && progress < 100) return '🟡 En progression';
    if (progress === 100) return '✅ Terminé';
    return 'Inconnu';
  }
   getSafeVideoUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  // Méthode pour prévisualiser la présentation
 

async updateDefenseDate(): Promise<void> {
    if (this.newDefenseDate) {
      try {
        // Convertir la chaîne en Date
        const defenseDate = new Date(this.newDefenseDate);
        await this.proposalService.scheduleDefense(this.proposalId, defenseDate);
        this.snackBar.open('Date de soutenance mise à jour', 'Fermer', { duration: 3000 });
        this.loadProposal();
      } catch (error) {
        console.error('Erreur lors de la mise à jour de la date', error);
        this.snackBar.open('Erreur lors de la mise à jour', 'Fermer', { duration: 3000 });
      }
    }
  }
openFile(event: Event, fileUrl: string): void {
    event.preventDefault();
    window.open(fileUrl, '_blank');
  }

  // Pour télécharger le fichier
  logout() {
  // Logique de déconnexion
}
rejectProposal(proposalId: string): void {
  this.proposalService.getProposalById(proposalId).subscribe(proposal => {
    proposal.status = 'rejected';
    proposal.progress = 0;
    // Optionnel : remettre tous les milestones à 'pending' ou 'rejected'
    proposal.milestones.forEach(m => m.status = 'pending');
    this.proposalService.updateProposal(proposal).then(() => {
      this.loadProposal();
      this.snackBar.open('Projet rejeté. Progression remise à zéro.', 'Fermer', { duration: 3000 });
    });
  });
}
getDocumentUrl(type: string): string | undefined {
  switch(type) {
    case 'chargeBook': return this.proposal.chargeBookUrl;
    case 'report': return this.proposal.reportUrl;
    case 'presentation': return this.proposal.presentationUrl;
    case 'video': return this.proposal.videoUrl;
    default: return undefined;
  }
}

getDocumentName(type: string): string | undefined {
  switch(type) {
    case 'chargeBook': return this.proposal.chargeBookName;
    case 'report': return this.proposal.reportName;
    case 'presentation': return this.proposal.presentationName;
    case 'video': return this.proposal.videoName;
    default: return undefined;
  }
}

hasDocument(type: string): boolean {
  return !!this.getDocumentUrl(type);
}

 previewPresentation(url: string | undefined): void {
    if (!url) {
      this.snackBar.open('Aucune présentation disponible', 'Fermer', { duration: 3000 });
      return;
    }
    window.open(url, '_blank');
  }

  previewVideo(url: string | undefined): void {
    if (!url) {
      this.snackBar.open('Aucune vidéo disponible', 'Fermer', { duration: 3000 });
      return;
    }
    this.dialog.open(VideoPreview, {
      width: '80%',
      data: { videoUrl: url }
    });
  }

  downloadDocument(url: string | undefined, name: string = 'document'): void {
    if (!url) {
      this.snackBar.open('Document non disponible', 'Fermer', { duration: 3000 });
      return;
    }
    
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
// Dans proposal-details.component.ts
// Remplacez la méthode onStudentSelect (environ ligne 306) :
onStudentSelect(studentId: string) {
  const student = this.students.find(s => s.id === studentId);
  if (student) {
    this.selectedStudentId = studentId;
    this.selectedStudentName = `${student.firstName} ${student.lastName}`;
  }
}
}
