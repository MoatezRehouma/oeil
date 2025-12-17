import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { environment } from "../../../environments/environment";
import { Emotion } from "../../features/admin/payload/dto/EmotionDto";

@Injectable({
  providedIn: "root",
})
export class EmotionApiService {
  private baseUrl = `${environment.API_IA_EMOTION}emotion`;

  constructor(private http: HttpClient) {}

  startDetection(userId: string, simulate = false): Observable<any> {
    const payload = { user_id: userId, simulate };
    return this.http.post(`${this.baseUrl}/start`, payload);
  }

  stopDetection(userId: string): Observable<{ emotion_durations: Emotion[] }> {
    const payload = { user_id: userId };
    return this.http.post<{ emotion_durations: Emotion[] }>(
      `${this.baseUrl}/stop`,
      payload
    );
  }
}
