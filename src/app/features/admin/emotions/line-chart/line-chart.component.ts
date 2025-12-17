import {
  Component,
  ElementRef,
  Input,
  ViewChild,
  OnChanges,
  SimpleChanges,
} from "@angular/core";
import { ChartConfiguration } from "chart.js";
import { BaseChartDirective } from "ng2-charts";
import { Emotion } from "../../payload/dto/EmotionDto";

@Component({
  selector: "app-line-chart",
  standalone: false,
  templateUrl: "./line-chart.component.html",
  styleUrl: "./line-chart.component.css",
})
export class LineChartComponent implements OnChanges {
  @Input() emotionsData: Emotion[] = [];
  @ViewChild(BaseChartDirective) chart?: BaseChartDirective;
  @ViewChild("scrollContainer") scrollContainer!: ElementRef;
  @ViewChild("chartWrapper") chartWrapper!: ElementRef;

  // Mapping émotion → nombre
  private emotionMap: Record<string, number> = {
    Happiness: 1,
    Neutral: 2,
    Sadness: 3,
    Anger: 4,
    Surprise: 5,
    Disgust: 6,
    Fear: 7,
  };

  // Mapping nombre → label
  private numberToEmotion: Record<number, string> = {
    1: "Happiness",
    2: "Neutral",
    3: "Sadness",
    4: "Anger",
    5: "Surprise",
    6: "Disgust",
    7: "Fear",
  };

  public lineChartData: ChartConfiguration<"line">["data"] = {
    labels: [],
    datasets: [
      {
        label: "Évolution des émotions",
        data: [],
        borderColor: "#8B5CF6",
        backgroundColor: (context: any) => {
          const ctx = context.chart.ctx;
          const gradient = ctx.createLinearGradient(0, 0, 0, 250);
          gradient.addColorStop(0, "rgba(139, 92, 246, 0.3)");
          gradient.addColorStop(1, "rgba(139, 92, 246, 0.05)");
          return gradient;
        },
        fill: true,
        tension: 0.4,
        pointBackgroundColor: "#8B5CF6",
        pointBorderColor: "#ffffff",
        pointBorderWidth: 2,
        pointRadius: 3,
        pointHoverRadius: 6,
      },
    ],
  };

  public lineChartOptions: ChartConfiguration<"line">["options"] = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 800,
      easing: "easeOutCubic",
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(30,30,30,0.85)",
        titleColor: "#F9FAFB",
        bodyColor: "#E2E8F0",
        cornerRadius: 6,
        callbacks: {
          label: (context: any) => {
            const val = context.parsed.y;
            return this.numberToEmotion[val]
              ? `Emotion: ${this.numberToEmotion[val]}`
              : "";
          },
        },
      },
    },
    scales: {
      x: {
        title: { display: true, text: "Temps (s)", color: "#E2E8F0" },
        ticks: { color: "#E2E8F0" },
        grid: { color: "rgba(255,255,255,0.1)" },
      },
      y: {
        position: "right", // ← labels à droite
        min: 0,
        max: 7,
        ticks: {
          stepSize: 1,
          color: "#E2E8F0",
          callback: (value: any) => this.numberToEmotion[value] || "",
        },
        grid: { color: "rgba(255,255,255,0.1)" },
      },
    },
    layout: { padding: { top: 10, bottom: 10, left: 10, right: 10 } },
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["emotionsData"] && this.emotionsData.length > 0) {
      this.updateChartData();
    }
  }

  private updateChartData(): void {
    const labels: string[] = [];
    const data: number[] = [];

    labels.push(this.emotionsData[0].start_time);
    data.push(this.emotionMap[this.emotionsData[0].emotion]);

    this.emotionsData.forEach((d) => {
      labels.push(d.end_time);
      data.push(this.emotionMap[d.emotion]);
    });

    this.lineChartData.labels = labels;
    this.lineChartData.datasets[0].data = data;

    this.chart?.update();

    setTimeout(() => {
      if (this.scrollContainer) {
        const container = this.scrollContainer.nativeElement as HTMLElement;
        container.scrollLeft = container.scrollWidth; 
      }
    }, 100);
  }
}
