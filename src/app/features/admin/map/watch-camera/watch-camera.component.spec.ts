import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WatchCameraComponent } from './watch-camera.component';

describe('WatchCameraComponent', () => {
  let component: WatchCameraComponent;
  let fixture: ComponentFixture<WatchCameraComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [WatchCameraComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WatchCameraComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
