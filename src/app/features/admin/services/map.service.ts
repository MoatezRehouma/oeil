import {Injectable} from '@angular/core';
import {environment} from "../../../../environments/environment";
import {HttpClient, HttpParams} from "@angular/common/http";
import {Observable} from "rxjs";
import {map} from 'rxjs/operators';
import {Page} from '../../../shared/payload/dto/Page';
import {MapDto} from '../payload/dto/MapDto';
import {UpdateMapZonesRequest} from '../payload/dto/UpdateMapZonesRequest';
import {NormalizeService} from '../../../shared/services/normalize.service';


@Injectable({
  providedIn: 'root'
})
export class MapService {
  private readonly MAP_URL = `${environment.API_MAP}/maps`;

  constructor(
    private readonly http: HttpClient,
    private readonly normalizeService: NormalizeService
  ) {
  }

  getPageMapBySite(
    siteId: number,
    page = 0,
    size = 10,
  ): Observable<Page<MapDto>> {
    const params = new HttpParams()
      .set('pageNumber', page.toString())
      .set('size', size.toString());
    return this.http.get<Page<MapDto>>(
      `${this.MAP_URL}/site/${siteId}`,
      {params}
    ).pipe(
      map(page => ({
        ...page,
        content: page.content.map(map => this.normalizeService.denormalizeMap(map))
      }))
    );
  }

  getMapById(mapId: number | undefined): Observable<MapDto> {
    return this.http.get<MapDto>(`${this.MAP_URL}/${mapId}`).pipe(
      map(map => this.normalizeService.denormalizeMap(map))
    );
  }

  createMap(siteId: number, mapData: Partial<MapDto>): Observable<MapDto> {
    const normalizedMapData = this.normalizeService.normalizeMap(mapData as MapDto);
    return this.http.post<MapDto>(`${this.MAP_URL}/site/${siteId}`, normalizedMapData).pipe(
      map(map => this.normalizeService.denormalizeMap(map))
    );
  }

  updateMapZones(mapId: number, zonesData: UpdateMapZonesRequest): Observable<MapDto> {
    const normalizedZonesData = this.normalizeService.normalizeZones(zonesData);
    return this.http.put<MapDto>(`${this.MAP_URL}/${mapId}/zones`, normalizedZonesData).pipe(
      map(map => this.normalizeService.denormalizeMap(map))
    );
  }

  updateMap(mapId: number | undefined, mapData: Partial<MapDto>): Observable<MapDto> {
    if (!mapId) {
      throw new Error('Map ID is required for update');
    }
    const normalizedMapData = this.normalizeService.normalizeMap(mapData as MapDto);
    return this.http.put<MapDto>(`${this.MAP_URL}/${mapId}`, normalizedMapData).pipe(
      map(map => this.normalizeService.denormalizeMap(map))
    );
  }

  deleteMap(mapId: number): Observable<void> {
    return this.http.delete<void>(`${this.MAP_URL}/${mapId}`);
  }
}
