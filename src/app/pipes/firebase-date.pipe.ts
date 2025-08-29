// src/app/pipes/firebase-date.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';
import { Timestamp } from '@angular/fire/firestore';

@Pipe({
  name: 'firebaseDate',
  standalone: true
})
export class FirebaseDatePipe implements PipeTransform {
  transform(value: Timestamp | Date | undefined, format: string = 'dd/MM/yyyy'): string {
    if (!value) return '';
    
    const date = value instanceof Timestamp ? value.toDate() : value;
    return new Date(date).toLocaleDateString('fr-FR');
  }
}