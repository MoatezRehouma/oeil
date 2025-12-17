import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CameraProjectionComponent } from './camera-projection.component';

describe('CameraProjectionComponent', () => {
  let component: CameraProjectionComponent;
  let fixture: ComponentFixture<CameraProjectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [CameraProjectionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CameraProjectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
