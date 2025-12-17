import {Injectable} from '@angular/core';
import {environment} from "../../../../environments/environment";
import {HttpClient} from "@angular/common/http";
import {ShelvesWithCamerasRequest} from "../payload/dto/ShelvesWithCamerasRequest";
import {Observable} from "rxjs";
import {ShelvesDto} from "../payload/dto/ShelvesDto";

@Injectable({
    providedIn: 'root'
})
export class ShelvesService {

    private readonly PROJECT_URL = `${environment.API_MAP}/shelves`;

    constructor(private readonly http: HttpClient) {
    }


    createShelfWithCamerasWithBatch(requests: ShelvesWithCamerasRequest[]): Observable<ShelvesDto[]> {
        return this.http.post<ShelvesDto[]>(`${this.PROJECT_URL}/with-cameras/batch`, requests);
    }// Nouveau : List par mapId
    getShelvesByMapId(mapId: number): Observable<ShelvesDto[]> {
        return this.http.get<ShelvesDto[]>(`${this.PROJECT_URL}/map/${mapId}`);
    }

    // Nouveau : Get by ID
    getShelfById(id: number): Observable<ShelvesDto> {
        return this.http.get<ShelvesDto>(`${this.PROJECT_URL}/${id}`);
    }

    // Nouveau : Update
    updateShelf(id: number, request: ShelvesWithCamerasRequest): Observable<ShelvesDto> {
        return this.http.put<ShelvesDto>(`${this.PROJECT_URL}/${id}`, request);
    }

    // Optionnel : Delete
    deleteShelf(id: number | undefined): Observable<void> {
        return this.http.delete<void>(`${this.PROJECT_URL}/${id}`);
    }
}
