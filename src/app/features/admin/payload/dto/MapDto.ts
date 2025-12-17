import {Point} from "./Point";
import {CameraDto} from "./CameraDto";
import {InputOutputDto} from "./InputOutputDto";
import {ZoneDto} from "./ZoneDto";

export interface MapDto {
  id?: number;
  name: string;
  points: Point[];
  cameras: CameraDto[];
  inputOutputs?: InputOutputDto[];
  zones: ZoneDto[];
  videoPoints?: Point[];
}
