import { Component, OnInit } from "@angular/core";
import { io, Socket } from "socket.io-client";
import { HttpClient } from "@angular/common/http";
import { environment } from "../../../../environments/environment";

@Component({
  selector: "app-test-camera",
  standalone: true,
  templateUrl: "./test-camera.component.html",
  styleUrl: "./test-camera.component.css",
})
export class TestCameraComponent implements OnInit {
  frameSource = "";
  private readonly socket: Socket;

  constructor() {
    this.socket = io(environment.API_IA, {
        path: "/ia-map/socket.io",
    });
  }

  ngOnInit(): void {
    this.startStream();
  }

  private startStream(): void {
    this.socket.on(`frame-cam1`, (data: any) => {
      if (data.image) {
        this.frameSource = "data:image/jpeg;base64," + data.image;
      }
    });
  }
}
