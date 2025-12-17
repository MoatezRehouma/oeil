import {Component, OnDestroy, OnInit} from "@angular/core";
import {ActivatedRoute} from "@angular/router";
import {ToastrService} from "ngx-toastr";
import {Subject, switchMap, takeUntil} from "rxjs";
import {io, Socket} from "socket.io-client";
import {MapService} from "../../services/map.service";
import {PipelineService} from "../../services/pipeline.service";
import {MapDto} from "../../payload/dto/MapDto";
import {environment} from "../../../../../environments/environment";
import {CameraDto} from "../../payload/dto/CameraDto";
import {InputOutputDto} from "../../payload/dto/InputOutputDto";
import {StreamResponse} from "../../payload/responsee/StreamResponse";
import {DomSanitizer, SafeUrl} from "@angular/platform-browser";
import {HttpClient} from "@angular/common/http";
import {Pipelines} from "../../payload/dto/Pipelines";

// MODIF: Interface pour la réponse de /first_frame (adapte selon ton DTO exact)
interface FrameResponse {
    frame_base64: string;
}

@Component({
    selector: "app-watch-camera",
    templateUrl: "./watch-camera.component.html",
    styleUrls: ["./watch-camera.component.css"],
    standalone: false,
})
export class WatchCameraComponent implements OnInit, OnDestroy { // MODIF: Ajout OnDestroy pour cleanup
    breadcrumbPath = ["Dashboard", "Project", "Sites", "Maps", "Watch"];
    previewMap!: MapDto;
    frames: { [cameraId: number]: string } = {}; // Flux live
    roofFrames: { [cameraId: number]: string } = {};
    notifications: { [cameraId: number]: string[] } = {};
    textNotifications: { [cameraId: number]: string[] } = {};
    // MODIF: Nouvelles props pour images statiques et caméra active
    staticFrames: { [cameraId: number]: string } = {}; // Images statiques initiales
    activeCameraId: number | null = null; // Seulement une caméra active
    canStart: boolean = true;
    canStop: boolean = false;
    private pipelines: { main?: Pipelines; roof?: Pipelines, heatMap?: Pipelines } = {};
    private roofCameraIds: number[] = [];
    private pipelinesLoaded = false;
    private readonly destroy$ = new Subject<void>();
    private readonly sockets: Socket[] = []; // MODIF: Géré par caméra maintenant

    // MODIF: URL de base pour les APIs emit (adapte si besoin)
    private readonly EMIT_API_BASE = environment.API_IA;

    constructor(
        private readonly mapService: MapService,
        private readonly pipelineService: PipelineService,
        private readonly route: ActivatedRoute,
        private readonly toast: ToastrService,
        private readonly sanitizer: DomSanitizer,
        private readonly http: HttpClient
    ) {}

    getSafeUrl(url: string): SafeUrl {
        return this.sanitizer.bypassSecurityTrustUrl(url);
    }

    ngOnInit(): void {
        if (this.pipelinesLoaded) return;
        this.pipelinesLoaded = true;
        this.route.params
            .pipe(
                takeUntil(this.destroy$),
                switchMap((params) => this.mapService.getMapById(+params["mapId"]))
            )
            .subscribe({
                next: (mapData: MapDto) => {
                    this.previewMap = {
                        ...mapData,
                        cameras: mapData.cameras.map((c) => ({
                            ...c,
                            hasTransformation: !!c.transformationMatrix,
                        })),
                    };
                    console.log(this.previewMap);
                    this.loadLastPipelines();
                },
                error: () =>
                    this.toast.error("Échec du chargement des données de la carte."),
            });
    }

    // MODIF: Ajout ngOnDestroy pour cleanup WebSockets et destroy$
    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.sockets.forEach((s) => s.disconnect());
        this.sockets.length = 0;
    }

    private loadLastPipelines(): void {
        // Single call to getLastPipelinesByType
        this.pipelineService.getLastPipelinesByType(this.previewMap.id!).subscribe({
            next: (pipelines) => {
                this.pipelines = {main: undefined, roof: undefined};
                Object.values(pipelines).forEach((pipeline) => {
                    if (pipeline.type === "main") this.pipelines.main = pipeline;
                    if (pipeline.type === "roof") this.pipelines.roof = pipeline;
                });
                if (this.pipelines.main && !this.pipelines.main.stoped) {
                    this.canStart = false;
                    this.canStop = true;
                    // MODIF: Charger les images statiques pour TOUTES les caméras dès que pipeline actif
                    this.previewMap.cameras.forEach((cam) => {
                        if (cam.id && cam.url) {
                            this.loadStaticFrame(cam.id, cam.url);
                        }
                    });
                    this.toast.info("Reconnexion aux flux du pipeline principal.");
                }
                if (this.pipelines.roof && !this.pipelines.roof.stoped) {
                    const roofCameras = this.previewMap.cameras.filter((cam) =>
                        cam.cameraFunction?.includes("roof_notifier")
                    );
                    this.roofCameraIds = roofCameras.map((cam) => cam.id!);
                    roofCameras.forEach((cam) => {
                        if (cam.id) {
                            const roofId = `roof${cam.id}`;
                            this.connectToWebSocket(`roof-frame-${roofId}`, cam.id, true);
                            this.connectToWebSocket(
                                `notification-${roofId}`,
                                cam.id,
                                false,
                                true
                            );
                            this.toast.info(
                                `Reconnexion aux flux roof notifier pour la caméra ${cam.id}.`
                            );
                        }
                    });
                }
                if (!this.pipelines.main && !this.pipelines.roof) {
                    this.canStart = true;
                    this.canStop = false;
                }
            },
            error: () => {
                this.pipelines.main = undefined;
                this.pipelines.roof = undefined;
                this.roofCameraIds = [];
                this.canStart = true;
                this.canStop = false;
                this.toast.error("Échec du chargement des pipelines.");
            },
        });
    }

    // MODIF: Nouvelle méthode pour charger l'image statique via /first_frame
    private loadStaticFrame(cameraId: number, cameraUrl: string): void {
        this.http.post<FrameResponse>(this.EMIT_API_BASE+"first_frame", { video_url: cameraUrl }).subscribe({
            next: (response) => {
                this.staticFrames[cameraId] = "data:image/jpeg;base64," + response.frame_base64;
                // MODIF: Délai pour resize/redraw comme dans ton exemple
                setTimeout(() => {
                    // Ici, tu peux appeler une méthode comme onStaticImageLoad() si besoin (ex. pour canvas resize)
                    console.log(`Image statique chargée pour caméra ${cameraId}`);
                }, 100);
                this.toast.info(`Image loaded for camera ${cameraId}`);
            },
            error: (err) => {
                this.toast.error(`Failed to load static image for camera ${cameraId}: ${err.message}`);
                // Optionnel : Fallback à une image par défaut
                this.staticFrames[cameraId] = "data:image/svg+xml;base64,..."; // Icône caméra grise
            }
        });
    }

    startPipeline(): void {
        // CONSERVÉ : Logique existante pour lancer /stream global
        if (!this.canStart) return;
        const mainCameras = this.previewMap.cameras.filter((cam) =>
            cam.cameraFunction?.some((f) => f !== "roof_notifier")
        );
        if (
            mainCameras.length > 0 &&
            (!this.pipelines.main || this.pipelines.main.stoped)
        ) {
            const body = this.buildPipelineBody(
                mainCameras,
                this.previewMap.inputOutputs
            );
            this.http
                .post<StreamResponse>(`${environment.API_IA}stream`, body)
                .subscribe({
                    next: (res) => {
                        if (!res.pipeline_id) {
                            this.toast.error("ID du pipeline principal non retourné.");
                            return;
                        }
                        this.pipelineService
                            .savePipeline(this.previewMap.id!, res.pipeline_id, "main")
                            .subscribe({
                                next: (savedPipeline) => {
                                    this.pipelines.main = savedPipeline;
                                    this.canStart = false;
                                    this.canStop = true;
                                    // MODIF: Charger statiques après start global
                                    mainCameras.forEach((cam) => {
                                        if (cam.id && cam.url) {
                                            this.loadStaticFrame(cam.id, cam.url);
                                        }
                                    });
                                    this.toast.success("Pipeline principal démarré.");
                                    this.updatePipelineState();
                                },
                                error: () =>
                                    this.toast.error(
                                        "Échec de l'enregistrement du pipeline principal."
                                    ),
                            });
                    },
                    error: () =>
                        this.toast.error("Échec du démarrage du pipeline principal."),
                });
        }
        // ... (logique roof inchangée)
        const roofCameras = this.previewMap.cameras.filter((cam) =>
            cam.cameraFunction?.includes("roof_notifier")
        );
        if (
            roofCameras.length > 0 &&
            (!this.pipelines.roof || this.pipelines.roof.stoped)
        ) {
            const body = roofCameras.map((cam, index) => ({
                camera_id: `roof${cam.id}`,
                url: cam.url,
                features: [
                    {
                        key: "roof_notifier",
                        params: {
                            camera_configs: [{timeout: 60.0, source_camera_id: index}],
                        },
                    },
                ],
            }));
            this.http
                .post<StreamResponse>(`${environment.API_IA}stream`, body)
                .subscribe({
                    next: (res) => {
                        if (!res.pipeline_id) {
                            this.toast.error("ID du pipeline roof notifier non retourné.");
                            return;
                        }
                        this.pipelineService
                            .savePipeline(this.previewMap.id!, res.pipeline_id, "roof")
                            .subscribe({
                                next: (savedPipeline) => {
                                    this.pipelines.roof = savedPipeline;
                                    this.roofCameraIds = roofCameras.map((c) => c.id!);
                                    roofCameras.forEach((cam) => {
                                        if (cam.id) {
                                            const roofId = `roof${cam.id}`;
                                            this.connectToWebSocket(
                                                `roof-frame-${roofId}`,
                                                cam.id,
                                                true
                                            );
                                            this.connectToWebSocket(
                                                `notification-${roofId}`,
                                                cam.id,
                                                false,
                                                true
                                            );
                                            this.toast.success(
                                                `Pipeline roof notifier démarré pour la caméra ${cam.id}.`
                                            );
                                        }
                                    });
                                    this.updatePipelineState();
                                },
                                error: () =>
                                    this.toast.error(
                                        "Échec de l'enregistrement du pipeline roof notifier."
                                    ),
                            });
                    },
                    error: () =>
                        this.toast.error("Échec du démarrage du pipeline roof notifier."),
                });
        } else if (roofCameras.length > 0) {
            this.toast.info("Pipeline roof notifier déjà en cours.");
        }
    }

    stopPipeline(): void {
        // CONSERVÉ : Logique existante pour stop global
        if (!this.canStop) return;
        // MODIF: Au stop global, stop aussi la caméra active
        if (this.activeCameraId) {
            this.stopCameraStream(this.activeCameraId);
        }
        if (this.pipelines.main && !this.pipelines.main.stoped) {
            this.http
                .get(
                    `${environment.API_IA}stop?pipeline_id=${this.pipelines.main.uid}`
                )
                .subscribe({
                    next: () => {
                        this.pipelineService
                            .stopPipeline(this.pipelines.main!.id)
                            .subscribe({
                                next: (updatedPipeline) => {
                                    this.pipelines.main = updatedPipeline;
                                    this.toast.success("Pipeline principal arrêté.");
                                    this.updatePipelineState();
                                },
                                error: () =>
                                    this.toast.error(
                                        "Échec de la mise à jour du statut du pipeline principal."
                                    ),
                            });
                    },
                    error: () =>
                        this.toast.error("Échec de l'arrêt du pipeline principal."),
                });
        }
        if (this.pipelines.roof && !this.pipelines.roof.stoped) {
            this.http
                .get(
                    `${environment.API_IA}stop?pipeline_id=${this.pipelines.roof.uid}`
                )
                .subscribe({
                    next: () => {
                        this.pipelineService
                            .stopPipeline(this.pipelines.roof!.id)
                            .subscribe({
                                next: (updatedPipeline) => {
                                    this.pipelines.roof = updatedPipeline;
                                    this.roofCameraIds = [];
                                    this.toast.success("Pipeline roof notifier arrêté.");
                                    this.updatePipelineState();
                                },
                                error: () =>
                                    this.toast.error(
                                        "Échec de la mise à jour du statut du pipeline roof notifier."
                                    ),
                            });
                    },
                    error: () =>
                        this.toast.error("Échec de l'arrêt du pipeline roof notifier."),
                });
        }
    }

    // MODIF: Nouvelle méthode pour Start d'une caméra spécifique (seulement une active)
    startCameraStream(cameraId: number): void {
        if (this.activeCameraId === cameraId) {
            this.toast.info(`Caméra ${cameraId} déjà active.`);
            return;
        }
        // Stop l'ancienne si existante
        if (this.activeCameraId) {
            this.stopCameraStream(this.activeCameraId);
        }
        // Start la nouvelle
        this.http.post(`${this.EMIT_API_BASE}emit/start`, { camera_id: cameraId }).subscribe({
            next: () => {
                this.activeCameraId = cameraId;
                // Connect WebSocket pour cette caméra (adapté des existants)
                this.previewMap.cameras
                    .filter(cam => cam.id === cameraId)
                    .forEach((cam) => {
                        this.connectToWebSocket(
                            `frame-source-${cam.id!}`,
                            cam.id!,
                            false
                        );
                        if (this.isNearShelves(cam.cameraFunction!)) {
                            this.connectToWebSocket(
                                `combined-frame-${cam.id!}`,
                                cam.id!,
                                false,
                                false,
                                true
                            );
                        }
                    });
                this.toast.success(`Stream démarré pour caméra ${cameraId}.`);
            },
            error: (err) => {
                this.toast.error(`Échec du démarrage pour caméra ${cameraId}: ${err.message}`);
            }
        });
    }

    // MODIF: Nouvelle méthode pour Stop d'une caméra spécifique
    stopCameraStream(cameraId: number): void {
        this.http.post(`${this.EMIT_API_BASE}emit/stop`, { camera_id: cameraId }).subscribe({
            next: () => {
                if (this.activeCameraId === cameraId) {
                    this.activeCameraId = null;
                    // Disconnect WebSockets pour cette caméra
                    this.sockets.forEach((socket) => {
                        // Logique de disconnect spécifique (adapte si besoin via channel)
                        socket.disconnect();
                    });
                    this.sockets.length = 0;
                    // Reset frames pour cette caméra
                    this.frames[cameraId] = '';
                    this.textNotifications[cameraId] = [];
                }
                this.toast.success(`Stream arrêté pour caméra ${cameraId}.`);
            },
            error: (err) => {
                this.toast.error(`Échec de l'arrêt pour caméra ${cameraId}: ${err.message}`);
            }
        });
    }

    private updatePipelineState(): void {
        this.canStart =
            (!this.pipelines.main || this.pipelines.main.stoped) &&
            (!this.pipelines.roof || this.pipelines.roof.stoped);
        this.canStop = !!(
            (this.pipelines.main && !this.pipelines.main.stoped) ||
            (this.pipelines.roof && !this.pipelines.roof.stoped)
        );
        if (!this.canStop) {
            this.sockets.forEach((s) => s.disconnect());
            this.sockets.length = 0;
            this.frames = {};
            this.roofFrames = {};
            this.notifications = {};
            this.textNotifications = {};
            // MODIF: Reset statiques si stop global ? Non, on les garde pour rechargement
        }
    }

    private buildPipelineBody(
        cameras: CameraDto[],
        zones: InputOutputDto[] | undefined
    ): any[] {
        // CONSERVÉ : Inchangé
        return cameras.map((cam, index) => {
            const features: any[] = [];
            const zoneInOut = zones?.filter((z) => z.camera!.id === cam.id) || [];
            if (
                cam.cameraFunction?.includes("count_people") &&
                zoneInOut.length > 0
            ) {
                features.push({
                    key: "count_people",
                    params: {
                        zone_info: [
                            [
                                zoneInOut.map((z) => ({
                                    type: z.type,
                                    pointsCamera: z.pointsCamera,
                                })),
                                index,
                                1280,
                                720,
                            ],
                        ],
                    },
                });
            }
            if (cam.cameraFunction?.includes("draw_midpoints"))
                features.push({key: "draw_midpoints", params: {}});
            if (cam.cameraFunction?.includes("draw_trajectory"))
                features.push({key: "draw_trajectory", params: {}});
            if (cam.cameraFunction?.includes("save_trajectory")) {
                features.push({
                    key: "save_trajectory",
                    params: {
                        tiler_width: 1280,
                        tiler_height: 720,
                        minute_interval: 20,
                        second_interval: 1,
                        camera_id: cam.id,
                        source_camera_id: index
                    },
                });
            }
            if (
                cam.cameraFunction?.includes("near_shelves") &&
                cam.cameraShelves &&
                cam.cameraShelves.length > 0
            ) {
                const zonesList = cam.cameraShelves.map((cs) => ({
                    id: cs.shelves.id,
                    name: cs.shelves.name,
                    coordinates: cs.points.map((p) => [p.x, p.y]),
                }));
                features.push({
                    key: "near_shelves",
                    params: {
                        camera_id: cam.id!.toString(),
                        zones_list: zonesList,
                    },
                });
            }
            return {camera_id: cam.id, url: cam.url, features};
        });
    }

    private connectToWebSocket(
        channel: string,
        cameraId: number,
        isRoof: boolean = false,
        isNotification: boolean = false,
        isTextNotification: boolean = false
    ): void {
        // CONSERVÉ : Inchangé, mais maintenant appelé seulement pour la caméra active
        const socket = io(environment.DNS_IA, {
            path: "/ia-map/socket.io",
        });
        socket.on("connect", () => {
            console.log(`WebSocket connecté pour channel ${channel}`);
        });
        socket.on(channel, (data: any) => {
            if (data.image) {
                const imageUrl = "data:image/jpeg;base64," + data.image;
                if (isNotification) {
                    if (!this.notifications[cameraId]) this.notifications[cameraId] = [];
                    this.notifications[cameraId].push(imageUrl);
                    if (this.notifications[cameraId].length > 10)
                        this.notifications[cameraId].shift();
                } else {
                    if (isRoof) this.roofFrames[cameraId] = imageUrl;
                    else this.frames[cameraId] = imageUrl;
                }
            } else if (isTextNotification && data.notification) {
                if (!this.textNotifications[cameraId])
                    this.textNotifications[cameraId] = [];
                this.textNotifications[cameraId].push(data.notification);
                if (this.textNotifications[cameraId].length > 10)
                    this.textNotifications[cameraId].shift();
            }
        });
        socket.on("disconnect", () => {
            console.log(`WebSocket déconnecté pour channel ${channel}`);
        });
        this.sockets.push(socket);
    }

    isNotif(functions: string[]): boolean {
        return functions.includes("roof_notifier");
    }

    isNearShelves(functions: string[]): boolean {
        return functions.includes("near_shelves");
    }
    deleteAllPipelines(): void {
        if (!this.canStop) {
            this.toast.info("Aucun pipeline à supprimer.");
            return;
        }

        // Confirmation simple (optionnel : remplace par une modale si besoin)
        if (!confirm("Êtes-vous sûr de vouloir supprimer TOUS les pipelines ? Cette action est irréversible.")) {
            return;
        }

        // Stop caméra active si en cours
        if (this.activeCameraId) {
            this.stopCameraStream(this.activeCameraId);
        }

        // Appel DELETE vers /api/pipelines/all
       this.pipelineService.deleteAllPipelines().subscribe({
            next: () => {
                // Reset état local
                this.pipelines = { main: undefined, roof: undefined };
                this.roofCameraIds = [];
                this.sockets.forEach((s) => s.disconnect());
                this.sockets.length = 0;
                this.frames = {};
                this.roofFrames = {};
                this.notifications = {};
                this.textNotifications = {};
                this.staticFrames = {}; // Reset images statiques pour full clean
                this.activeCameraId = null;

                // Mise à jour des boutons
                this.canStart = true;
                this.canStop = false;

                // Recharger les last pipelines pour sync avec DB
                this.loadLastPipelines();

                this.toast.success("Tous les pipelines ont été supprimés avec succès.");
            },
            error: (err) => {
                console.error("Erreur lors de la suppression des pipelines :", err);
                this.toast.error(`Échec de la suppression : ${err.message || 'Erreur serveur'}`);
            }
        });
    }
}