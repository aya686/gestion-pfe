// services/user.service.ts
import { Injectable,inject } from '@angular/core';
import { Firestore, collection, collectionData, doc, setDoc, deleteDoc, updateDoc, query, where, docData, getDoc } from '@angular/fire/firestore';
import { Auth, createUserWithEmailAndPassword } from '@angular/fire/auth';
import { User } from '../models/user.model';
import { Observable, from } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class UserService {
  private firestore = inject(Firestore);
  private auth = inject(Auth);
  constructor(
    
  
  ) {}

  getUsers(): Observable<User[]> {
    const usersRef = collection(this.firestore, 'users');
    return collectionData(usersRef, { idField: 'id' }) as Observable<User[]>;
  }

  // Dans user.service.ts
getStudents(): Observable<User[]> {
  const usersRef = collection(this.firestore, 'users');
  const q = query(usersRef, where('role', '==', 'alternant')); // Vérifiez que le rôle est bien 'alternant'
  return collectionData(q, { idField: 'id' }) as Observable<User[]>;
}

  addUser(user: User, password: string) {
    return from(
      createUserWithEmailAndPassword(this.auth, user.email, password)
        .then(credential => {
          const userDoc = doc(this.firestore, `users/${credential.user.uid}`);
          return setDoc(userDoc, {
            ...user,
            id: credential.user.uid
          });
        })
    );
  }

  updateUser(id: string, user: Partial<User>) {
    const userDoc = doc(this.firestore, `users/${id}`);
    return from(updateDoc(userDoc, user));
  }

  deleteUser(id: string) {
    const userDoc = doc(this.firestore, `users/${id}`);
    return from(deleteDoc(userDoc));
  }
  getUserById(id: string): Observable<User> {
    const userDoc = doc(this.firestore, `users/${id}`);
    return docData(userDoc, { idField: 'id' }) as Observable<User>;
  }
  // services/user.service.ts
async getUserEmail(userId: string): Promise<string> {
    try {
      const userDoc = doc(this.firestore, `users/${userId}`);
      const userSnapshot = await getDoc(userDoc);
      
      if (!userSnapshot.exists()) {
        throw new Error(`User with ID ${userId} not found`);
      }

      const userData = userSnapshot.data() as User;
      if (!userData.email) {
        throw new Error(`Email not found for user with ID ${userId}`);
      }
      
      return userData.email;
    } catch (error) {
      console.error('Error getting user email:', error);
      throw error;
    }
  }
}