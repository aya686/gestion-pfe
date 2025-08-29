import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProposalRequestsDialogComponent } from './proposal-requests-dialog.component';

describe('ProposalRequestsDialogComponent', () => {
  let component: ProposalRequestsDialogComponent;
  let fixture: ComponentFixture<ProposalRequestsDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProposalRequestsDialogComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProposalRequestsDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
