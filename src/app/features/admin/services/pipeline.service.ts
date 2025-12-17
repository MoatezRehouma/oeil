// pipeline.service.ts
import {Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Observable} from 'rxjs';
import {environment} from "../../../../environments/environment";
import {Pipelines} from "../payload/dto/Pipelines";


@Injectable({
    providedIn: 'root'
})
export class PipelineService {
    private readonly apiUrl = environment.API_MAP;

    constructor(private readonly http: HttpClient) {
    }

    savePipeline(mapId: number, pipelineId: string, type: string): Observable<Pipelines> {
        return this.http.post<Pipelines>(`${this.apiUrl}/pipelines/map/${mapId}`, {uid: pipelineId, type});
    }

    stopPipeline(pipelineId: number | undefined): Observable<Pipelines> {
        return this.http.put<Pipelines>(`${this.apiUrl}/pipelines/${pipelineId}/stop`, {});
    }


    getLastPipelinesByType(mapId: number): Observable<{ [key: string]: Pipelines }> {
        return this.http.get<{ [key: string]: Pipelines }>(`${this.apiUrl}/pipelines/map/${mapId}/last-by-type`);
    }

    deleteAllPipelines(): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/pipelines/all`);
    }
}