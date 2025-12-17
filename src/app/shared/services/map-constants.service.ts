import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class MapConstantsService {
  readonly COLORS = {
    SVG_BACKGROUND: '#222',
    LINE: '#00bfff',
    POINT: '#ff4d4d',
    CAMERA: '#00ff00',
    PROJECTION: '#d1d1d1',
    ZONE: 'rgba(0,0,0,0)',
    ZONE_STROKE: '#ff0000',
    VIDEO_POINT: '#000000',
    IO_ZONE: 'rgba(255,215,0,0)'
  };
  readonly VIEWBOX_WIDTH = 100;
  readonly VIEWBOX_HEIGHT = 100;
  readonly POINT_RADIUS = 0.5;
  readonly LINE_WIDTH = 0.1;
  readonly PREVIEW_OPACITY = 0;
  readonly POINT_REGEX = /^(?:\d+\.\d+|\d+|\.\d+)$/;

  getSvgCoordinates(event: MouseEvent): { x: number; y: number } {
    const svg = (event.target as HTMLElement).closest('svg');
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * this.VIEWBOX_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * this.VIEWBOX_HEIGHT
    };
  }
}
