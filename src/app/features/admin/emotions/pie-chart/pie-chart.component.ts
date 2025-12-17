import { Component, Input, OnChanges, SimpleChanges, ViewChild } from "@angular/core";
import { BaseChartDirective } from "ng2-charts";
import { ChartConfiguration } from "chart.js";
import { Emotion } from "../../payload/dto/EmotionDto";

@Component({
  selector: "app-pie-chart",
  standalone: false,
  templateUrl: "./pie-chart.component.html",
  styleUrls: ["./pie-chart.component.css"],
})
export class PieChartComponent implements OnChanges {
  @Input() emotionsData: Emotion[] = [];
  @ViewChild(BaseChartDirective) chart?: BaseChartDirective;

  public pieChartData: ChartConfiguration<"pie">["data"] = {
    labels: [],
    datasets: [
      {
        data: [],
        backgroundColor: [
          "rgba(139, 92, 246, 0.8)",
          "rgba(16, 185, 129, 0.8)",
          "rgba(239, 68, 68, 0.8)",
          "rgba(245, 158, 11, 0.8)",
        ],
        borderColor: "#ffffff",
        borderWidth: 2,
        hoverOffset: 10,
      },
    ],
  };

  public pieChartOptions: ChartConfiguration<"pie">["options"] = {
    responsive: true,
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          color: "#E2E8F0",
          font: { size: 13 },
        },
      },
    },
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["emotionsData"] && this.emotionsData.length > 0) {
      this.updateChartData();
    }
  }

  private updateChartData(): void {
    const emotionCounts = this.emotionsData.reduce<Record<string, number>>(
      (acc, d) => {
        acc[d.emotion] = (acc[d.emotion] || 0) + 1;
        return acc;
      },
      {}
    );

    this.pieChartData.labels = Object.keys(emotionCounts);
    this.pieChartData.datasets[0].data = Object.values(emotionCounts);

    this.chart?.update();
  }
}
