import {Injectable} from '@angular/core';
import {MapConstantsService} from './map-constants.service';
import {Point} from '../../features/admin/payload/dto/Point';
import {MapDto} from '../../features/admin/payload/dto/MapDto';
import {UpdateMapZonesRequest} from '../../features/admin/payload/dto/UpdateMapZonesRequest';


@Injectable({
  providedIn: 'root'
})
export class NormalizeService {
  constructor(private readonly mapConstants: MapConstantsService) {
  }

  normalizeX(value: number): number {
    return value / this.mapConstants.VIEWBOX_WIDTH; // Normalize to 0-1 range
  }

  normalizeY(value: number): number {
    return value / this.mapConstants.VIEWBOX_HEIGHT; // Normalize to 0-1 range
  }

  denormalizeX(value: number): number {
    return value * this.mapConstants.VIEWBOX_WIDTH; // Denormalize to 0-VIEWBOX_WIDTH
  }

  denormalizeY(value: number): number {
    return value * this.mapConstants.VIEWBOX_HEIGHT; // Denormalize to 0-VIEWBOX_HEIGHT
  }

  normalizePoint(point: Point): Point {
    return {
      x: this.normalizeX(point.x),
      y: this.normalizeY(point.y)
    };
  }

  denormalizePoint(point: Point): Point {
    return {
      x: this.denormalizeX(point.x),
      y: this.denormalizeY(point.y)
    };
  }

  normalizeMap(map: MapDto): MapDto {
    return {
      ...map,
      points: map.points.map(p => this.normalizePoint(p)),
      zones: map.zones.map(z => ({
        ...z,
        points: z.points.map(p => this.normalizePoint(p))
      })),
      cameras: map.cameras.map(c => ({
        ...c,
        points: c.points ? this.normalizePoint(c.points) : undefined
      })),
      inputOutputs: map.inputOutputs?.map(io => ({
        ...io,
        points: io.points.map(p => this.normalizePoint(p))
      }))
    };
  }

  denormalizeMap(map: MapDto): MapDto {
    return {
      ...map,
      points: map.points.map(p => this.denormalizePoint(p)),
      zones: map.zones.map(z => ({
        ...z,
        points: z.points.map(p => this.denormalizePoint(p))
      })),
      cameras: map.cameras.map(c => ({
        ...c,
        points: c.points ? this.denormalizePoint(c.points) : undefined
      })),
      inputOutputs: map.inputOutputs?.map(io => ({
        ...io,
        points: io.points.map(p => this.denormalizePoint(p))
      }))
    };
  }

  normalizeZones(zones: UpdateMapZonesRequest): UpdateMapZonesRequest {
    return {
      zoneIn: zones.zoneIn ? {
        ...zones.zoneIn,
        points: zones.zoneIn.points.map(p => this.normalizePoint(p)),
        pointsCamera: zones.zoneIn.pointsCamera.map(p => this.normalizePoint(p))
      } : null,
      zoneOut: zones.zoneOut ? {
        ...zones.zoneOut,
        points: zones.zoneOut.points.map(p => this.normalizePoint(p)),
        pointsCamera: zones.zoneOut.pointsCamera.map(p => this.normalizePoint(p))
      } : null
    };
  }


}
