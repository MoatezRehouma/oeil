import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {environment} from "../../../../environments/environment";

@Injectable({
  providedIn: 'root'
})
export class CameraService {

  private readonly CAMERA_URL = `${environment.API_MAP}/cameras`;

  constructor(private readonly http: HttpClient) {
  }

  saveCameraTransformation(cameraId: number, matrix: number[][]): Observable<void> {
    const payload = {homographyMatrix: matrix};
    return this.http
      .put<void>(
        `${this.CAMERA_URL}/tran-metric/${cameraId}`,
        payload);
  }
}
