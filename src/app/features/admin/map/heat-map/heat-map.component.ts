import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { ToastrService } from "ngx-toastr";
import { Subject, takeUntil } from "rxjs";
import { io, Socket } from "socket.io-client";
import { MapService } from "../../services/map.service";
import { MapDto } from "../../payload/dto/MapDto";
import { environment } from "../../../../../environments/environment";
import { DomSanitizer, SafeUrl } from "@angular/platform-browser";
import { HttpClient } from "@angular/common/http";
import { PipelineService } from "../../services/pipeline.service";
import { Pipelines } from "../../payload/dto/Pipelines";

@Component({
  selector: "app-heatmap",
  templateUrl: "./heat-map.component.html",
  styleUrls: ["./heat-map.component.css"],
  standalone: false,
})
export class HeatMapComponent implements OnInit, OnDestroy {
  breadcrumbPath = ["Dashboard", "Project", "Sites", "Maps", "Heatmap"];
  previewMap!: MapDto;
  heatmapImage: string | null = null;
  refreshInterval: number = 30;
  heatmapSaveInterval: number = 120;
  canStart: boolean = true;
  canStop: boolean = false;
  public socket: Socket | null = null;
  private readonly destroy$ = new Subject<void>();
  private pipelines: {
    main?: Pipelines;
    roof?: Pipelines;
    heatMap?: Pipelines;
  } = {};

  constructor(
    private readonly mapService: MapService,
    private readonly route: ActivatedRoute,
    private readonly toastr: ToastrService,
    private readonly sanitizer: DomSanitizer,
    private readonly http: HttpClient,
    private readonly pipelineService: PipelineService
  ) {}

  ngOnInit(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe({
      next: (params) => {
        this.mapService.getMapById(+params["mapId"]).subscribe({
          next: (mapData: MapDto) => {
            this.previewMap = mapData;
            this.loadPipelinesStatus();
          },
          error: () => this.toastr.error("Failed to load map data."),
        });
      },
    });
  }

  private loadPipelinesStatus(): void {
    if (!this.previewMap.id) return;

    this.pipelineService.getLastPipelinesByType(this.previewMap.id).subscribe({
      next: (pipelines: {
        main?: Pipelines;
        roof?: Pipelines;
        heatMap?: Pipelines;
      }) => {
        this.pipelines = pipelines;
        if (this.pipelines.heatMap && !this.pipelines.heatMap.stoped) {
          this.canStart = false;
          this.canStop = true;
          this.connectToWebSocket();
          this.toastr.info("Reconnecting to existing heatmap pipeline.");
        }
      },
      error: () => {
        this.toastr.error("Failed to load pipeline status.");
      },
    });
  }

  getSafeUrl(url: string): SafeUrl {
    return this.sanitizer.bypassSecurityTrustUrl(url);
  }

  startHeatmap(): void {
    if (!this.canStart || !this.previewMap.id) return;

    const body = {
      map_id: this.previewMap.id,
      display_width: 1920,
      display_height: 1080,
      refresh_interval: this.refreshInterval,
      heatmap_save_interval: this.heatmapSaveInterval,
    };

    this.http.post(`${environment.API_IA}heatmap`, body).subscribe({
      next: (data: any) => {
        this.toastr.success("Heatmap started successfully.");
        this.canStart = false;
        this.canStop = true;
        this.connectToWebSocket();
        this.pipelineService
          .savePipeline(this.previewMap.id!, body.map_id.toString(), "heatMap")
          .subscribe({
            next: (savedPipeline) => {
              this.pipelines.heatMap = savedPipeline;
            },
            error: () => {
              // Log error but don't block UI
            },
          });
      },
      error: () => {
        this.toastr.error("Failed to start heatmap.");
      },
    });
  }

  stopHeatmap(): void {
    if (!this.canStop || !this.previewMap.id || !this.pipelines.heatMap?.id)
      return;

    // First, stop the heatmap process
    this.http
      .post(`${environment.API_IA}heatmap/stop`, { map_id: this.previewMap.id })
      .subscribe({
        next: () => {
          // Then, stop the pipeline record
          this.pipelineService
            .stopPipeline(this.pipelines.heatMap?.id)
            .subscribe({
              next: (stoppedPipeline) => {
                this.pipelines.heatMap = stoppedPipeline; // Update with stopped status
                this.toastr.success("Heatmap stopped successfully.");
                this.cleanupAfterStop();
              },
              error: () => {
                this.toastr.error("Failed to update pipeline status.");
                this.cleanupAfterStop(); // Still cleanup UI even if pipeline update fails
              },
            });
        },
        error: () => {
          this.toastr.error("Failed to stop heatmap.");
        },
      });
  }

  private cleanupAfterStop(): void {
    this.canStart = true;
    this.canStop = false;
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.heatmapImage = null;
  }

  connectToWebSocket(): void {
    this.socket = io(environment.DNS_IA, {
      path: "/ia-map/socket.io",
    });
    this.socket.on("connect", () => {
      this.toastr.info("Connected to heatmap WebSocket.");
    });
    this.socket.on(`map_${this.previewMap.id}`, (data: any) => {
      if (data.image) {
        this.heatmapImage = "data:image/jpeg;base64," + data.image;
      }
    });
    this.socket.on("disconnect", () => {
      this.toastr.info("Disconnected from heatmap WebSocket.");
    });
  }

  ngOnDestroy(): void {
    if (this.canStop && this.previewMap.id && this.pipelines.heatMap?.id) {
      // Stop heatmap process silently
      this.http
        .post(`${environment.API_IA}heatmap/stop`, {
          map_id: this.previewMap.id,
        })
        .subscribe({
          next: () => {
            // Stop pipeline record silently
            this.pipelineService
              .stopPipeline(this.pipelines.heatMap?.id)
              .subscribe({
                next: () => {
                  // Silent
                },
                error: () => {
                  // Silent
                },
              });
          },
          error: () => {
            // On error, still try to stop pipeline
            this.pipelineService
              .stopPipeline(this.pipelines.heatMap?.id)
              .subscribe({
                next: () => {
                  // Silent
                },
                error: () => {
                  // Silent
                },
              });
          },
        });
    }
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.destroy$.next();
    this.destroy$.complete();
  }
}
