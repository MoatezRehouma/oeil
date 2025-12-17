import {Point} from "./Point";
import {CameraDto} from "./CameraDto";

export interface InputOutputDto {
    id?: number;
    name: string;
    points: Point[];
    pointsCamera: Point[];
    type?: 'IN' | 'OUT';
    cameraId?: number;
    camera?: CameraDto;
}
