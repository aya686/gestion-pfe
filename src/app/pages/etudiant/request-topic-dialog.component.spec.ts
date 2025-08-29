import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RequestTopicDialogComponent } from './request-topic-dialog.component';

describe('RequestTopicDialogComponent', () => {
  let component: RequestTopicDialogComponent;
  let fixture: ComponentFixture<RequestTopicDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RequestTopicDialogComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RequestTopicDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
