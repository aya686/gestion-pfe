import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AvailableProposals } from './available-proposals';

describe('AvailableProposals', () => {
  let component: AvailableProposals;
  let fixture: ComponentFixture<AvailableProposals>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AvailableProposals]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AvailableProposals);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
