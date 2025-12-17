import {Point} from "./Point";

export interface ShelvesWithCamerasRequest {
    name: string;
    description: string;
    cameraPoints: { [cameraId: number]: Point[] };
    notifications?: string[];
}