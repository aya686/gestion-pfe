import { provideRouter, Routes } from '@angular/router';
import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideAuth, getAuth } from '@angular/fire/auth';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';
import { LoginComponent } from './pages/login/login.component';
import { firebaseConfig } from '../environments/firebase.config';
import { Dashboard } from './pages/dashboard/dashboard';
import { Etudiant } from './pages/etudiant/etudiant';
import { ProposalDetailsComponent } from './pages/responsable/proposal-details.component';
import { provideAnimations } from '@angular/platform-browser/animations';
import { AcademicDashboardComponent } from './pages/responsable/dashboardR';
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';
import { adminGuard } from './guards/admin.guard';
import { etudiantGuard } from './guards/etudiant.guard';
import { ProposalsListComponent } from './pages/responsable/proposals-list.component';
import { importProvidersFrom } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { ProjectManagementComponent } from './pages/etudiant/projects.component';
import { DocumentUploadComponent } from './pages/etudiant/upload.component';

import { provideStorage, getStorage } from '@angular/fire/storage';
import { AvailableProposals } from './pages/etudiant/available-proposals';

export const routes: Routes = [
  { 
    path: 'login', 
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent) 
  },
  { 
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/dashboard/dashboard').then(m => m.Dashboard)
  },
  { 
    path: 'etudiant',
    canActivate: [etudiantGuard],
    loadComponent: () => import('./pages/etudiant/etudiant').then(m => m.Etudiant)
  },
  {
    path: 'responsable',
    canActivate: [AuthGuard, RoleGuard],
    data: { role: 'responsable' },
    children: [
      { path: 'dashboardR', component: AcademicDashboardComponent },
      { path: 'proposals', component: ProposalsListComponent },
      { path: 'proposals/:id', component: ProposalDetailsComponent },
      { path: '', redirectTo: 'dashboardR', pathMatch: 'full' }
    ]
  },
  {
    path: 'alternant',
    canActivate: [etudiantGuard],
    component: Etudiant,
    children: [
      { path: 'projects', component: ProjectManagementComponent },
      { path: 'upload/:projectId', component: DocumentUploadComponent },
      { path: 'available-proposals', component: AvailableProposals },
      { path: '', redirectTo: 'projects', pathMatch: 'full' }
    ]
  },
  {
    path: 'responsable/proposals/:id', 
    component: ProposalDetailsComponent,
    canActivate: [AuthGuard, RoleGuard],
    data: { role: 'responsable' }
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' }
];

export const appConfig = {
  providers: [
    provideRouter(routes),
    provideAnimations(),
    provideFirebaseApp(() => initializeApp(firebaseConfig)),
    provideAuth(() => getAuth()),
    provideFirestore(() => getFirestore()),
    provideStorage(() => getStorage()),
    importProvidersFrom([
      MatDialogModule,
      MatButtonModule,
      MatCardModule,
      MatIconModule,
    ]),
    AuthGuard,
    RoleGuard,
  ]
};