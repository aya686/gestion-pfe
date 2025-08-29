import { Injectable } from '@angular/core';
import { 
  Firestore, 
  doc, 
  updateDoc, 
  arrayUnion 
} from '@angular/fire/firestore'; // Importez depuis @angular/fire/firestore

@Injectable({
  providedIn: 'root'
})
export class DocumentService {
  private MAX_FILE_SIZE = 1 * 1024 * 1024; // 1MB (limite pour Firestore)
  
  // Utilisez le constructeur au lieu de inject() pour la compatibilité
  constructor(private firestore: Firestore) {}

  async uploadSmallFile(file: File, projectId: string, type: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (file.size > this.MAX_FILE_SIZE) {
        reject(new Error('La taille du fichier dépasse la limite de 1MB'));
        return;
      }

      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const base64Data = (e.target?.result as string).split(',')[1];
          
          // Mettre à jour le projet
          const projectDoc = doc(this.firestore, `projects/${projectId}`);
          await updateDoc(projectDoc, {
            documents: arrayUnion({
              type,
              data: base64Data,
              fileName: file.name,
              contentType: file.type,
              uploadedAt: new Date()
            })
          });

          // Mettre à jour la proposition correspondante
          const proposalDoc = doc(this.firestore, `proposals/${projectId}`);
          await updateDoc(proposalDoc, {
            [`${type}Url`]: base64Data,
            [`${type}Name`]: file.name
          });

          resolve();
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  }
}