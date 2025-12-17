import {Point} from "./Point";
import {CameraShelves} from "./CameraShelves";

export interface CameraDto {

    id?: number;
    name: string;
    url: string;
    points?: Point;
    transformationMatrix?: number[][];
    cameraFunction?: string[];
    cameraShelves?: CameraShelves[];

    hasTransformation?: boolean;
}
