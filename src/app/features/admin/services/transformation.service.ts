import {Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Observable} from 'rxjs';
import {environment} from "../../../../environments/environment";

@Injectable({
  providedIn: 'root'
})
export class TransformationService {
  private readonly TRANSFORMATION_URL = `${environment.API_IA}`;

  constructor(
    private readonly http: HttpClient,
  ) {
  }

  calculateTransformationMatrix(payload: any): Observable<{ homography_matrix: number[][] }> {
    return this.http
      .post<{ homography_matrix: number[][] }>(
        `${this.TRANSFORMATION_URL}calculate_transformation_metric`,
        payload);
  }

  applyTestProjection(payload: any): Observable<{ transformed_points: number[][] }> {
    return this.http
      .post<{ transformed_points: number[][] }>(
        `${this.TRANSFORMATION_URL}apply_metric`,
        payload,
      );
  }
}
