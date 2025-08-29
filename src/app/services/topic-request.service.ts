import { Injectable } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';

@Injectable({
  providedIn: 'root'
})
export class TopicRequestService {
  constructor(private firestore: AngularFirestore) {}

  submitRequest(requestData: any): Promise<void> {
    const id = this.firestore.createId();
    return this.firestore.collection('topicRequests').doc(id).set({
      ...requestData,
      id,
      submittedAt: new Date(),
      status: 'pending'
    });
  }
}