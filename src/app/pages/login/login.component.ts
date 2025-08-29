// src/app/pages/login/login.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
   templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'] 
})
export class LoginComponent {
  email = '';
  
  password = '';
  error = '';

  constructor(private authService: AuthService, private router: Router) {}

  login() {
  this.authService.login(this.email, this.password)
    .then(() => {
      // On ne fait rien ici, car la redirection est faite dans le service
    })
    .catch((err: any) => this.error = err.message);
}

}
