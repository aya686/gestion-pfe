import { TestBed } from '@angular/core/testing';

import { ProposalModel } from './proposal.model';

describe('ProposalModel', () => {
  let service: ProposalModel;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ProposalModel);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
