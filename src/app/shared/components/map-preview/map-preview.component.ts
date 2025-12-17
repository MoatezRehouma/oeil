import {Component, EventEmitter, Input, Output} from '@angular/core';
import {NgFor, NgIf} from '@angular/common';
import {MapConstantsService} from '../../services/map-constants.service';
import {MapDto} from '../../../features/admin/payload/dto/MapDto';
import {Point} from '../../../features/admin/payload/dto/Point';
import {ZoneDto} from '../../../features/admin/payload/dto/ZoneDto';
import {InputOutputDto} from '../../../features/admin/payload/dto/InputOutputDto';


@Component({
  selector: 'app-map-preview',
  templateUrl: './map-preview.component.html',
  styleUrls: ['./map-preview.component.css'],
  imports: [NgIf, NgFor],
  standalone: true
})
export class MapPreviewComponent {
  @Input() previewMap!: MapDto | null;
  @Input() svgPoints: { point: Point; color: string; isTestPoint?: boolean }[] = [];
  @Input() hideTitle = false;
  @Output() svgClick = new EventEmitter<{ x: string; y: string }>();

  constructor(private readonly mapConstants: MapConstantsService) {
  }

  get colors() {
    return this.mapConstants.COLORS;
  }

  get viewBox() {
    return `0 0 ${this.mapConstants.VIEWBOX_WIDTH} ${this.mapConstants.VIEWBOX_HEIGHT}`;
  }

  get viewBoxWidth() {
    return this.mapConstants.VIEWBOX_WIDTH;
  }

  get viewBoxHeight() {
    return this.mapConstants.VIEWBOX_HEIGHT;
  }

  get pointRadius() {
    return this.mapConstants.POINT_RADIUS;
  }

  get lineWidth() {
    return this.mapConstants.LINE_WIDTH;
  }

  onSvgClick(event: MouseEvent): void {
    const coords = this.mapConstants.getSvgCoordinates(event);
    this.svgClick.emit({
      x: Number(coords.x).toFixed(3),
      y: Number(coords.y).toFixed(3)
    });
  }

  getPolylinePoints(points: Point[] | undefined): string {
    if (!points?.length) return '';
    const pointsStr = points.map(p => `${p.x},${p.y}`).join(' ');
    return points.length > 1 ? `${pointsStr} ${points[0].x},${points[0].y}` : pointsStr;
  }

  getPolygonPoints(points: Point[] | undefined): string {
    return points?.length ? points.map(p => `${p.x},${p.y}`).join(' ') : '';
  }

  hasValidPointsForPolyline(map: { points: Point[] }): boolean {
    return !!map?.points?.length && map.points.length > 1;
  }

  hasValidPointsForPolygon(zone: ZoneDto | InputOutputDto | null): boolean {
    return !!zone?.points && zone.points.length > 2;
  }

  trackByPoint(index: number): number {
    return index;
  }

  trackByZone(index: number): number {
    return index;
  }

  trackByIOZone(index: number): number {
    return index;
  }

  trackByCamera(index: number): number {
    return index;
  }

  trackBySvgPoint(index: number): number {
    return index;
  }
}
