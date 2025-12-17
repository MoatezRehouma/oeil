import { TestBed } from '@angular/core/testing';

import { MapConstantsService } from './map-constants.service';

describe('MapConstantsService', () => {
  let service: MapConstantsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MapConstantsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
