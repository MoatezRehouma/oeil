import {Point} from "./Point";

export interface PendingShelf {
    tempId: string;  // Généré pour UI key/select
    name: string;
    description: string;
    cameraPoints: Record<number, Point[]>;  // Comme avant, par caméra
}