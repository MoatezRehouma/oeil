import {
  Component,
  EventEmitter,
  Input,
  numberAttribute,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
} from "@angular/core";
import { io, Socket } from "socket.io-client";
import { HttpClient } from "@angular/common/http";
import { environment } from "../../../../environments/environment";

@Component({
  selector: "app-camera-stream",
  templateUrl: "./camera-stream.component.html",
  styleUrls: ["./camera-stream.component.css"],
  standalone: true,
})
export class CameraStreamComponent implements OnInit, OnChanges {
  @Input({ transform: numberAttribute }) cameraId!: number;
  @Input() cameraUrl?: string;
  @Input() cameraName = "Camera";
  @Output() imageFrame = new EventEmitter<string>(); // Data URL du frame
  frameSource = "";
  private readonly serverUrl = environment.API_IA;
  private socket: Socket;
  private pipelineId?: string;
  private websocketChannel?: string;

  constructor(private readonly http: HttpClient) {
      this.socket = io(environment.API_IA, {
          path: "/ia-map/socket.io",
          transports: ["websocket"],  // Utilisation du transport WebSocket
          secure: true,                // Assurer une connexion sécurisée
          rejectUnauthorized: false   // Accepter les connexions même si le certificat SSL est invalide
      });
  }

  ngOnInit(): void {
    this.startStream();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["cameraId"] && !changes["cameraId"].isFirstChange()) {
      this.resetComponent();
    }
  }

  /** Initialise ou relance le flux vidéo */
  private startStream(): void {
    if (!this.cameraUrl || !this.cameraId) return;

    const body = [
      {
        url: this.cameraUrl,
        camera_id: "cam" + this.cameraId.toString(),
        features: [],
      },
    ];

    this.http
      .post<any>(`${this.serverUrl}stream`, body, {
        headers: { "Content-Type": "application/json" },
      })
      .subscribe({
        next: (res) => this.handleStreamResponse(res),
        error: (err) => console.error("Stream error:", err),
      });
  }

  /** Gère la réponse d'initialisation du flux */
  private handleStreamResponse(response: any): void {
    this.pipelineId = response.pipeline_id;
    this.websocketChannel = response.streams[0]?.websocket_channel;

    if (!this.websocketChannel) {
      console.error("No websocket channel received");
      return;
    }
      console.log(this.websocketChannel);
    this.socket.on(this.websocketChannel, (data: any) => {

        console.log(this.websocketChannel+" = "+data);
      if (data.image) {
        this.frameSource = `data:image/jpeg;base64,${data.image}`;
        this.imageFrame.emit(`data:image/jpeg;base64,${data.image}`);
        this.stopStream(); // Stop après réception si c’est voulu
        this.socket.disconnect();
      }
    });
  }

  /** Stoppe le flux vidéo */
  private stopStream(): void {
    if (!this.pipelineId) return;

    this.http
      .get(`${this.serverUrl}stop?pipeline_id=${this.pipelineId}`)
      .subscribe({
        error: (err) => console.error("Stop stream error:", err),
      });
  }

  /** Réinitialise complètement le composant */
  private resetComponent(): void {
    // Arrêter le flux actuel
    this.stopStream();

    // Déconnecter et supprimer les écouteurs WebSocket
    if (this.websocketChannel) {
      this.socket.off(this.websocketChannel); // Supprime les écouteurs pour l'ancien canal
    }
    this.socket.disconnect(); // Déconnecte l'ancienne connexion WebSocket

    // Réinitialiser les propriétés
    this.frameSource = "";
    this.pipelineId = undefined;
    this.websocketChannel = undefined;

    // Créer une nouvelle connexion WebSocket
    this.socket = io(environment.API_IA, {
        path: "/ia-map/socket.io",
    });
    // Relancer le flux
    this.startStream();
  }
}
