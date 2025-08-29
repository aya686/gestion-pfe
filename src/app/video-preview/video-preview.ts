import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
@Component({
  selector: 'app-video-preview',
  imports: [MatDialogModule],
  templateUrl: './video-preview.html',
  styleUrl: './video-preview.css'
})
export class VideoPreview {
   constructor(@Inject(MAT_DIALOG_DATA) public data: { videoUrl: string }) {}

}
