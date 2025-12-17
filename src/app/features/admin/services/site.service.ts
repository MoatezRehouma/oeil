import {Injectable} from '@angular/core';
import {environment} from '../../../../environments/environment';
import {HttpClient} from '@angular/common/http';
import {Observable} from 'rxjs';
import {Page} from '../../../shared/payload/dto/Page';
import {PSPageDto} from '../payload/dto/PSPageDto';

@Injectable({
  providedIn: 'root'
})
export class SiteService {

  private readonly SITE_URL = `${environment.API_MAP}/sites`;

  constructor(private readonly http: HttpClient) {
  }

  getSitesByProject(
    projectId: number,
    page: number,
    size: number,
  ): Observable<Page<PSPageDto>> {
    return this.http.get<Page<PSPageDto>>(
      `${this.SITE_URL}/project/${projectId}?pageNumber=${page}&size=${size}`,
    );
  }

  createSite(projectId: number, siteData: any): Observable<any> {
    return this.http.post(`${this.SITE_URL}/save/${projectId}`, siteData);
  }

  getSiteById(siteId: number): Observable<any> {
    return this.http.get(`${this.SITE_URL}/${siteId}`);
  }

  updateSite(siteId: number, siteData: any): Observable<any> {
    return this.http.put(`${this.SITE_URL}/${siteId}`, siteData);
  }

  deleteSite(siteId: number): Observable<void> {
    return this.http.delete<void>(`${this.SITE_URL}/${siteId}`);
  }
}
