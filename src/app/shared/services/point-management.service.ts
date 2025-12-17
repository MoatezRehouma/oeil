import { Injectable } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { Point } from '../../features/admin/payload/dto/Point';
import { CameraDto } from '../../features/admin/payload/dto/CameraDto';
import { MapConstantsService } from './map-constants.service';

/**
 * Interface for camera points data structure.
 */
interface CameraPoints {
  cameraId: number;
  videoPoints: { point: Point; color: string }[];
  svgPoints: { point: Point; color: string }[];
  testVideoPoints: { point: Point; color: string }[];
  testSvgPoints: { point: Point; color: string }[];
  transformationMatrix?: number[][];
}

/**
 * Interface for point addition result.
 */
interface PointResult {
  success: boolean;
  message?: string;
}

/**
 * Manages points, colors, and canvas rendering for camera projections.
 */
@Injectable({
  providedIn: 'root',
})
export class PointManagementService {
  private cameraPointsMap: { [key: number]: CameraPoints } = {};
  private usedColors: string[] = [];
  private lastClickSource: 'canvas' | 'svg' | null = null;
  private readonly maxColorAttempts = 100;

  constructor(
    private readonly toast: ToastrService,
    private readonly mapConstants: MapConstantsService
  ) {}

  // --- Point Management ---

  /**
   * Initializes camera points for a list of cameras.
   * @param cameras List of cameras to initialize.
   */
  initializeCameraPoints(cameras: CameraDto[]): void {
    cameras.forEach((camera) => {
      if (camera.id == null) {
        this.toast.warning(`Camera "${camera.name}" has no valid ID and was skipped.`);
        return;
      }
      this.cameraPointsMap[camera.id] = {
        cameraId: camera.id,
        videoPoints: [],
        svgPoints: [],
        testVideoPoints: [],
        testSvgPoints: [],
      };
    });
  }

  /**
   * Retrieves camera points for a given camera ID.
   * @param cameraId Camera ID.
   * @returns CameraPoints object.
   */
  getCameraPoints(cameraId: number): CameraPoints {
    return (
      this.cameraPointsMap[cameraId] || {
        cameraId,
        videoPoints: [],
        svgPoints: [],
        testVideoPoints: [],
        testSvgPoints: [],
      }
    );
  }

  /**
   * Adds a video point for a camera.
   * @param cameraId Camera ID.
   * @param point Point to add.
   * @returns Result of the operation.
   */
  addVideoPoint(cameraId: number, point: Point): PointResult {
    if (this.lastClickSource === 'canvas') {
      return { success: false, message: 'You must click on the SVG before clicking on the canvas again.' };
    }
    const cameraPoints = this.getCameraPoints(cameraId);
    const lastVideoPoint = cameraPoints.videoPoints[cameraPoints.videoPoints.length - 1];
    if (lastVideoPoint && lastVideoPoint.point.x === point.x && lastVideoPoint.point.y === point.y) {
      return { success: false, message: 'Cannot add a point at the same location as the previous one.' };
    }
    const color = this.generateUniqueColor();
    cameraPoints.videoPoints.push({ point, color });
    this.lastClickSource = 'canvas';
    return { success: true };
  }

  /**
   * Adds a test video point for a camera.
   * @param cameraId Camera ID.
   * @param point Point to add.
   * @returns Result of the operation.
   */
  addTestVideoPoint(cameraId: number, point: Point): PointResult {
    const cameraPoints = this.getCameraPoints(cameraId);
    const lastVideoPoint = cameraPoints.testVideoPoints[cameraPoints.testVideoPoints.length - 1];
    if (lastVideoPoint && lastVideoPoint.point.x === point.x && lastVideoPoint.point.y === point.y) {
      return { success: false, message: 'Cannot add a test point at the same location as the previous one.' };
    }
    cameraPoints.testVideoPoints.push({ point, color: this.mapConstants.COLORS.IO_ZONE });
    return { success: true };
  }

  /**
   * Adds test SVG points for a camera.
   * @param cameraId Camera ID.
   * @param points Points to add.
   */
  addTestSvgPoints(cameraId: number, points: Point[]): void {
    const cameraPoints = this.getCameraPoints(cameraId);
    points.forEach(point => {
      cameraPoints.testSvgPoints.push({
        point: {x: parseFloat(point.x.toFixed(3)), y: parseFloat(point.y.toFixed(3))},
        color: '#FFD700',
      });
    });
  }

  /**
   * Adds an SVG point for a camera.
   * @param cameraId Camera ID.
   * @param point Point to add.
   * @returns Result of the operation.
   */
  addSvgPoint(cameraId: number, point: { x: string; y: string }): PointResult {
    const cameraPoints = this.getCameraPoints(cameraId);
    if (cameraPoints.videoPoints.length === 0) {
      return { success: false, message: 'Please click on the video first.' };
    }
    if (this.lastClickSource === 'svg') {
      return { success: false, message: 'You must click on the canvas before clicking on the SVG again.' };
    }
    const x = parseFloat(point.x);
    const y = parseFloat(point.y);
    if (isNaN(x) || isNaN(y)) {
      return { success: false, message: 'Invalid SVG point coordinates.' };
    }
    const lastSvgPoint = cameraPoints.svgPoints[cameraPoints.svgPoints.length - 1];
    if (lastSvgPoint && lastSvgPoint.point.x === x && lastSvgPoint.point.y === y) {
      return { success: false, message: 'Cannot add a point at the same location as the previous one.' };
    }
    const lastVideoPoint = cameraPoints.videoPoints[cameraPoints.videoPoints.length - 1];
    cameraPoints.svgPoints.push({
      point: { x: parseFloat(x.toFixed(3)), y: parseFloat(y.toFixed(3)) },
      color: lastVideoPoint.color,
    });
    this.lastClickSource = 'svg';
    return { success: true };
  }

  /**
   * Removes the last point added for a camera.
   * @param cameraId Camera ID.
   */
  undoLastPoint(cameraId: number): void {
    const cameraPoints = this.getCameraPoints(cameraId);
    if (cameraPoints.testVideoPoints.length > 0) {
      cameraPoints.testVideoPoints.pop();
      cameraPoints.testSvgPoints.pop();
    } else if (this.lastClickSource === 'svg') {
      cameraPoints.svgPoints.pop();
      this.lastClickSource = cameraPoints.videoPoints.length > 0 ? 'canvas' : null;
    } else if (cameraPoints.videoPoints.length > 0) {
      const removedVideoPoint = cameraPoints.videoPoints.pop();
      if (removedVideoPoint) {
        this.releaseColor(removedVideoPoint.color);
      }
      this.lastClickSource = null;
    }
  }

  /**
   * Resets all points for a camera.
   * @param cameraId Camera ID.
   */
  resetCameraPoints(cameraId: number): void {
    const cameraPoints = this.getCameraPoints(cameraId);
    cameraPoints.videoPoints = [];
    cameraPoints.svgPoints = [];
    cameraPoints.testVideoPoints = [];
    cameraPoints.testSvgPoints = [];
    this.usedColors = [];
    this.lastClickSource = null;
  }

  /**
   * Resets the camera projection, including transformation matrix.
   * @param cameraId Camera ID.
   */
  resetCameraProjection(cameraId: number): void {
    const cameraPoints = this.getCameraPoints(cameraId);
    cameraPoints.videoPoints = [];
    cameraPoints.svgPoints = [];
    cameraPoints.testVideoPoints = [];
    cameraPoints.testSvgPoints = [];
    cameraPoints.transformationMatrix = undefined;
    this.usedColors = [];
    this.lastClickSource = null;
  }

  /**
   * Updates the transformation matrix for a camera.
   * @param cameraId Camera ID.
   * @param matrix Transformation matrix.
   */
  updateTransformationMatrix(cameraId: number, matrix: number[][]): void {
    const cameraPoints = this.getCameraPoints(cameraId);
    cameraPoints.transformationMatrix = matrix;
  }

  /**
   * Prepares payload for transformation matrix calculation.
   * @param cameraPoints Camera points data.
   * @returns Source and destination points for transformation.
   */
  prepareTransformationPayload(cameraPoints: CameraPoints): { src_points: number[][]; dst_points: number[][] } {
    const normalizedVideoPoints = this.normalizePoints(cameraPoints.videoPoints.map((p) => p.point));
    const normalizedSvgPoints = this.normalizePoints(cameraPoints.svgPoints.map((p) => p.point));
    return {
      src_points: normalizedVideoPoints.map((p) => [p.x, p.y]),
      dst_points: normalizedSvgPoints.map((p) => [p.x, p.y]),
    };
  }

  /**
   * Normalizes points to SVG viewbox dimensions.
   * @param points Points to normalize.
   * @returns Normalized points.
   */
  normalizePoints(points: Point[]): Point[] {
    return points.map((point) => ({
      x: parseFloat((point.x / this.mapConstants.VIEWBOX_WIDTH).toFixed(3)),
      y: parseFloat((point.y / this.mapConstants.VIEWBOX_HEIGHT).toFixed(3)),
    }));
  }

  // --- Canvas Rendering ---

  /**
   * Converts a mouse event to a canvas point.
   * @param event Mouse event.
   * @param canvas Canvas element.
   * @returns Canvas point or null if out of bounds.
   */
  getCanvasPoint(event: MouseEvent, canvas: HTMLCanvasElement): Point | null {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (x < 0 || x > rect.width || y < 0 || y > rect.height) {
      return null;
    }

    const normalizedX = x / rect.width;
    const normalizedY = y / rect.height;
    return {
      x: parseFloat((normalizedX * this.mapConstants.VIEWBOX_WIDTH).toFixed(3)),
      y: parseFloat((normalizedY * this.mapConstants.VIEWBOX_HEIGHT).toFixed(3)),
    };
  }

  /**
   * Redraws points and zones on the canvas.
   * @param ctx Canvas rendering context.
   * @param canvas Canvas element.
   * @param cameraId Camera ID.
   * @param zonePoints Zone points.
   * @param splitZonePoints Split zone points (IN/OUT).
   */
  redrawPoints(
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    cameraId: number,
    zonePoints: Point[] = [],
    splitZonePoints: { inPoints: Point[]; outPoints: Point[] } = { inPoints: [], outPoints: [] }
  ): void {
    const cameraPoints = this.getCameraPoints(cameraId);
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw video points
    cameraPoints.videoPoints.forEach(({ point, color }) => {
      const canvasPoint = this.toCanvasPoint(point, rect);
      this.drawPoint(ctx, canvasPoint, color);
    });

    // Draw test video points
    cameraPoints.testVideoPoints.forEach(({ point, color }) => {
      const canvasPoint = this.toCanvasPoint(point, rect);
      this.drawPoint(ctx, canvasPoint, color);
    });

    // Draw zones
    if (zonePoints.length > 0) {
      this.drawZone(ctx, zonePoints, rect, this.mapConstants.COLORS.ZONE);
    }

    // Draw split zones
    if (splitZonePoints.inPoints.length > 0) {
      this.drawZone(ctx, splitZonePoints.inPoints, rect, this.mapConstants.COLORS.IO_ZONE);
    }
    if (splitZonePoints.outPoints.length > 0) {
      this.drawZone(ctx, splitZonePoints.outPoints, rect, this.mapConstants.COLORS.ZONE);
    }
  }

  /**
   * Converts a point to canvas coordinates.
   * @param point Point to convert.
   * @param rect Canvas bounding rectangle.
   * @returns Canvas coordinates.
   */
  private toCanvasPoint(point: Point, rect: DOMRect): Point {
    return {
      x: (point.x / this.mapConstants.VIEWBOX_WIDTH) * rect.width,
      y: (point.y / this.mapConstants.VIEWBOX_HEIGHT) * rect.height,
    };
  }

  /**
   * Draws a single point on the canvas.
   * @param ctx Canvas rendering context.
   * @param point Point to draw.
   * @param color Fill color.
   */
  private drawPoint(ctx: CanvasRenderingContext2D, point: Point, color: string): void {
    ctx.beginPath();
    ctx.arc(point.x, point.y, this.mapConstants.POINT_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = this.mapConstants.COLORS.VIDEO_POINT;
    ctx.stroke();
  }

  /**
   * Draws a zone on the canvas.
   * @param ctx Canvas rendering context.
   * @param points Zone points.
   * @param rect Canvas bounding rectangle.
   * @param fillColor Fill color for the zone.
   */
  private drawZone(ctx: CanvasRenderingContext2D, points: Point[], rect: DOMRect, fillColor: string): void {
    if (points.length < 1) return;

    ctx.beginPath();
    points.forEach((point, index) => {
      const canvasPoint = this.toCanvasPoint(point, rect);
      if (index === 0) {
        ctx.moveTo(canvasPoint.x, canvasPoint.y);
      } else {
        ctx.lineTo(canvasPoint.x, canvasPoint.y);
      }
    });

    if (points.length >= 3) {
      ctx.closePath();
      ctx.fillStyle = fillColor;
      ctx.fill();
    }

    ctx.strokeStyle = this.mapConstants.COLORS.ZONE_STROKE;
    ctx.stroke();

    points.forEach((point) => {
      const canvasPoint = this.toCanvasPoint(point, rect);
      this.drawPoint(ctx, canvasPoint, this.mapConstants.COLORS.ZONE_STROKE);
    });
  }

  // --- Color Management ---

  /**
   * Gets the SVG viewbox width.
   * @returns Viewbox width.
   */
  getSvgViewboxWidth(): number {
    return this.mapConstants.VIEWBOX_WIDTH;
  }

  /**
   * Gets the SVG viewbox height.
   * @returns Viewbox height.
   */
  getSvgViewboxHeight(): number {
    return this.mapConstants.VIEWBOX_HEIGHT;
  }

  /**
   * Generates a unique color.
   * @returns A unique hex color code.
   */
  private generateUniqueColor(): string {
    let color: string;
    let attempts = 0;

    do {
      const r = Math.floor(Math.random() * 200) + 55;
      const g = Math.floor(Math.random() * 200) + 55;
      const b = Math.floor(Math.random() * 200) + 55;
      color = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
      attempts++;
      if (attempts >= this.maxColorAttempts) {
        this.toast.warning('Maximum unique colors reached. Reusing colors may occur.');
        break;
      }
    } while (this.usedColors.includes(color));

    this.usedColors.push(color);
    return color;
  }

  /**
   * Releases a color from the used list.
   * @param color Color to release.
   */
  private releaseColor(color: string): void {
    const index = this.usedColors.indexOf(color);
    if (index !== -1) {
      this.usedColors.splice(index, 1);
    }
  }
}
