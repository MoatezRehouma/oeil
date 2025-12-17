import {CameraShelves} from "./CameraShelves";

export interface ShelvesDto {
    id?: number;
    name: string;
    description: string;
    cameraShelves?: CameraShelves[];
}