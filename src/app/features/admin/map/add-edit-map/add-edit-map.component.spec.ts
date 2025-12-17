import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddEditMapComponent } from './add-edit-map.component';

describe('AddEditMapComponent', () => {
  let component: AddEditMapComponent;
  let fixture: ComponentFixture<AddEditMapComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AddEditMapComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddEditMapComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
