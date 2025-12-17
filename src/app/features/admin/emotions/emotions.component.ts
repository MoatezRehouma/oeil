import { Component, ElementRef, OnDestroy, ViewChild } from "@angular/core";
import { io, Socket } from "socket.io-client";
import { environment } from "../../../../environments/environment";
import { Emotion } from "../payload/dto/EmotionDto";
import { EmotionApiService } from "../../../shared/services/emotion.service";

@Component({
  selector: "app-emotions",
  standalone: false,
  templateUrl: "./emotions.component.html",
})
export class EmotionsComponent implements OnDestroy {
    breadcrumbPath = ['Dashboard', 'Project', 'Sites'];
  isRunning = false;
  isStopped = false;
  @ViewChild("video") videoRef!: ElementRef<HTMLVideoElement>;
  emotionsData: Emotion[] = [
    {
      emotion: "Neutral",
      end_time: "00:01",
      start_time: "00:00",
    },
  ];
  private socket: Socket | null = null;
  private socketResult: Socket | null = null;
  private stream: MediaStream | null = null;
  private captureIntervalId: any;
  private timerIntervalId: any;

  timer = 0;
  userId = "";
  isCapturing = false;

  constructor(private emotionApi: EmotionApiService) {}

  async startCamera() {
    try {
      this.connectToWebSocket();
      this.userId = "user_" + Math.random().toString(36).substring(2, 9);

      await this.emotionApi.startDetection(this.userId).toPromise();

      this.stream = await navigator.mediaDevices.getUserMedia({ video: true });
      this.videoRef.nativeElement.srcObject = this.stream;

      this.startTimer();
      this.startCaptureFrames();

      this.isRunning = true;
      this.isStopped = false;
    } catch (err) {}
  }

  async stopCamera() {
    this.isCapturing = false;
    this.stopTimer();
    this.stopCaptureFrames();

    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.videoRef?.nativeElement) {
      this.videoRef.nativeElement.srcObject = null;
    }

    if (!this.userId) {
      return;
    }

    try {
      this.emotionApi.stopDetection(this.userId).subscribe((res) => {
        this.emotionsData = res.emotion_durations;
        this.isStopped = true;
      });
    } catch (err) {}

    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    this.isRunning = false;
  }

  private startTimer() {
    this.stopTimer();
    this.timer = 0;
    this.timerIntervalId = setInterval(() => this.timer++, 1000);
  }

  private stopTimer() {
    if (this.timerIntervalId) {
      clearInterval(this.timerIntervalId);
      this.timerIntervalId = null;
    }
  }

  private startCaptureFrames() {
    if (!this.videoRef.nativeElement) return;
    this.isCapturing = true;
    const video = this.videoRef.nativeElement;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    const FPS = 15;
    const interval = 1000 / FPS;

    const sendFrame = () => {
      if (!this.isCapturing || !this.socket || !video.videoWidth) return;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frame = canvas.toDataURL("image/jpeg").split(",")[1];
      this.socket.emit(`frame-facial-emotion-${this.userId}`, { frame });
    };

    this.captureIntervalId = setInterval(sendFrame, interval);
  }

  private stopCaptureFrames() {
    if (this.captureIntervalId) {
      clearInterval(this.captureIntervalId);
      this.captureIntervalId = null;
    }
  }

  private connectToWebSocket() {
    this.socket = io(environment.DNS_IA, {
      path: "/ia-emotion/socket.io",
    });

    this.socket!.on("connect", () => {

      // Écoute des événements de résultat
      this.socket!.on(`frame-facial-emotion-${this.userId}-result`, (data) => {
        const emotion: Emotion = data;

        if (emotion.end_time === emotion.start_time) {
          emotion.end_time = this.addSecond(emotion.end_time);
        }

        this.emotionsData = [...this.emotionsData, emotion];
      });
    });

    this.socket!.on("disconnect", () => {
      console.log("Socket disconnected");
    });
  }

  addSecond(timeStr: string): string {
    const parts = timeStr.split(":").map(Number);

    let minutes = parts[0];
    let seconds = parts[1];

    seconds += 1;

    if (seconds >= 60) {
      seconds = 0;
      minutes += 1;
    }

    const mm = String(minutes).padStart(2, "0");
    const ss = String(seconds).padStart(2, "0");

    return `${mm}:${ss}`;
  }

  ngOnDestroy() {
    this.stopCamera();
  }

  reset() {
    this.isStopped = false;
    this.isRunning = false;
    this.emotionsData = [
      { emotion: "Neutral", start_time: "00:00", end_time: "00:01" },
    ];
  }
}
