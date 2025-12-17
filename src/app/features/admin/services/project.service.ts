import {Injectable} from '@angular/core';
import {HttpClient, HttpParams} from '@angular/common/http';
import {Observable} from 'rxjs';
import {environment} from '../../../../environments/environment';
import {Page} from '../../../shared/payload/dto/Page';
import {PSPageDto} from '../payload/dto/PSPageDto';

@Injectable({
  providedIn: 'root'
})
export class ProjectService {

  private readonly PROJECT_URL = `${environment.API_MAP}/projects`;

  constructor(private readonly http: HttpClient) {
  }

  getProjectsByAdmin(
    adminId: number,
    page = 0,
    size = 10,
  ): Observable<Page<PSPageDto>> {
    const params = new HttpParams()
      .set('pageNumber', page.toString())
      .set('size', size.toString());
    return this.http.get<Page<PSPageDto>>(
      `${this.PROJECT_URL}/admin/${adminId}`,
      {params},
    );
  }

  createProject(adminId: number, projectData: any): Observable<any> {
    return this.http.post(`${this.PROJECT_URL}/admin/${adminId}`, projectData);
  }

  getProjectById(id: number): Observable<any> {
    return this.http.get(`${this.PROJECT_URL}/${id}`);
  }

  updateProject(projectId: number, projectData: any): Observable<any> {
    return this.http.put(`${this.PROJECT_URL}/${projectId}`, projectData);
  }

  deleteProject(projectId: number): Observable<void> {
    return this.http.delete<void>(`${this.PROJECT_URL}/${projectId}`);
  }
}
