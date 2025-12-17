import {Point} from "./Point";
import {ShelvesDto} from "./ShelvesDto";
import {CameraDto} from "./CameraDto";

export interface CameraShelves {

    id: number;
    shelves: ShelvesDto;
    points: Point[];
    camera?: CameraDto;


}