import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ZoneInOutCreationComponent } from './zone-in-out-creation.component';

describe('ZoneInOutCreationComponent', () => {
  let component: ZoneInOutCreationComponent;
  let fixture: ComponentFixture<ZoneInOutCreationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ZoneInOutCreationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ZoneInOutCreationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
