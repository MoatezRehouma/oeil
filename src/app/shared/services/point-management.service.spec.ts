import { TestBed } from '@angular/core/testing';

import { PointManagementService } from './point-management.service';

describe('PointManagementService', () => {
  let service: PointManagementService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PointManagementService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
