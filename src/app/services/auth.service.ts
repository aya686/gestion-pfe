import { Injectable, computed, signal } from '@angular/core';
import { Auth, signInWithEmailAndPassword, onAuthStateChanged } from '@angular/fire/auth';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { Router } from '@angular/router';
import { User } from '../models/user.model';
import { BehaviorSubject } from 'rxjs';
import { delay } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private user = signal<User | null>(null);
  private userSubject = new BehaviorSubject<User | null>(null);
  user$ = this.userSubject.asObservable().pipe(delay(500));

  constructor(
    private auth: Auth,
    private firestore: Firestore,
    private router: Router
  ) {
    this.initAuthState();
  }

  getCurrentUserId(): string {
    const userId = this.auth.currentUser?.uid || '';
    console.log('getCurrentUserId: Returning userId:', userId);
    return userId;
  }

  getCurrentUserName(): string {
    const user = this.user();
    return user ? `${user.firstName} ${user.lastName}` : 'Alternant';
  }

  private initAuthState() {
    console.log('initAuthState: Setting up onAuthStateChanged listener');
    onAuthStateChanged(this.auth, async (user) => {
      console.log('onAuthStateChanged: User state changed:', user);
      if (user) {
        try {
          await this.loadUserData(user.uid);
        } catch (error) {
          console.error('initAuthState: Failed to load user data:', error);
          this.user.set(null);
          this.userSubject.next(null);
          this.router.navigate(['/login']);
        }
      } else {
        console.log('onAuthStateChanged: No user, clearing user data');
        this.user.set(null);
        this.userSubject.next(null);
        this.router.navigate(['/login']);
      }
    });
  }

  private async loadUserData(uid: string) {
    try {
      console.log('loadUserData: Fetching user data for UID:', uid);
      if (!uid) {
        throw new Error('No UID provided');
      }
      const userDocRef = doc(this.firestore, 'users', uid);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        const userData = userDoc.data() as User;
        console.log('loadUserData: User data loaded:', userData);
        if (!userData['role']) {
          throw new Error('User role is missing');
        }
        this.user.set({ ...userData, id: uid });
        this.userSubject.next({ ...userData, id: uid });
      } else {
        console.error('loadUserData: User document does not exist for UID:', uid);
        throw new Error('User document does not exist');
      }
    } catch (error) {
      console.error('loadUserData: Error loading user data:', error);
      throw error;
    }
  }

  async login(email: string, password: string) {
    try {
      console.log('login: Attempting login with email:', email);
      const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
      await this.loadUserData(userCredential.user.uid);
      this.redirectBasedOnRole();
    } catch (error) {
      console.error('login: Login error:', error);
      throw error;
    }
  }

  private redirectBasedOnRole() {
    const role = this.getUserRole();
    console.log('redirectBasedOnRole: User role:', role);
    switch (role) {
      case 'responsable':
        this.router.navigate(['/responsable/dashboardR']);
        break;
      case 'admin':
        this.router.navigate(['/admin']);
        break;
      case 'alternant':
        this.router.navigate(['/etudiant']);
        break;
      default:
        console.warn('redirectBasedOnRole: Unknown role, redirecting to login');
        this.router.navigate(['/login']);
    }
  }

  isLoggedIn(): boolean {
    return !!this.user();
  }

getUserRole(): string {
  return this.user()?.role || ''; // Retourne une string vide au lieu de null
}

  async logout() {
    try {
      console.log('logout: Signing out user');
      await this.auth.signOut();
      this.user.set(null);
      this.userSubject.next(null);
      this.router.navigate(['/login']);
    } catch (error) {
      console.error('logout: Logout error:', error);
    }
  }
}