import {Injectable} from '@angular/core';
import {environment} from '../../../../environments/environment';
import {HttpClient, HttpParams} from '@angular/common/http';
import {Observable} from 'rxjs';
import {Page} from '../../../shared/payload/dto/Page';
import {AdminPageDto} from '../payload/dto/AdminPageDto';

@Injectable({
  providedIn: 'root'
})
export class UsersAdminService {
  private readonly USER_URL = `${environment.API_MAP}/admins`;

  constructor(private readonly http: HttpClient) {
  }

  getPageAdmin(
    page = 0,
    size = 10,
  ): Observable<Page<AdminPageDto>> {
    const params = new HttpParams()
      .set('pageNumber', page.toString())
      .set('size', size.toString());
    return this.http.get<Page<AdminPageDto>>(
      `${this.USER_URL}`,
      {params},
    );
  }

  createAdmin(adminDto: any): Observable<any> {
    return this.http.post(`${this.USER_URL}/save`, adminDto);
  }
}
