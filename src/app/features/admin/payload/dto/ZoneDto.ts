import {Point} from "./Point";

export interface ZoneDto {
  id?: number;
  name: string;
  type: string;
  color?: string;
  points: Point[];
}
