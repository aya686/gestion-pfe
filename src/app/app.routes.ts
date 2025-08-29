import { Routes } from '@angular/router';
import { adminGuard } from './guards/admin.guard';
import { responsableGuard } from './guards/responsable.guard';
import { etudiantGuard } from './guards/etudiant.guard';
import { AcademicDashboardComponent } from './pages/responsable/dashboardR';
import { ProposalsListComponent } from './pages/responsable/proposals-list.component';
import { ProposalDetailsComponent } from './pages/responsable/proposal-details.component';
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';


export const routes: Routes = [
   
  { path: 'login', loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent) },
  { 
    path: 'etudiant', 
    loadComponent: () => import('./pages/etudiant/etudiant').then(m => m.Etudiant),
    canActivate: [etudiantGuard]
  },
  { 
    path: 'admin', 
    loadComponent: () => import('./pages/dashboard/dashboard').then(m => m.Dashboard),
    canActivate: [adminGuard]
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
  
  
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' }
];