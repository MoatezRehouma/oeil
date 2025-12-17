import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { EmotionsRoutingModule } from "./emotions-routing.module";
import { PaginationComponent } from "../../../shared/components/pagination/pagination.component";
import { BreadcrumbComponent } from "../../../shared/components/breadcrumb/breadcrumb.component";
import { ReactiveFormsModule } from "@angular/forms";
import { EmotionsComponent } from "./emotions.component";
import {
  provideCharts,
  withDefaultRegisterables,
  BaseChartDirective,
} from "ng2-charts";
import { LineChartComponent } from './line-chart/line-chart.component';
import { PieChartComponent } from './pie-chart/pie-chart.component';
@NgModule({
  declarations: [EmotionsComponent, LineChartComponent, PieChartComponent],
  imports: [
    CommonModule,
    EmotionsRoutingModule,
    PaginationComponent,
    BreadcrumbComponent,
    ReactiveFormsModule,
    BaseChartDirective,
  ],
  providers: [provideCharts(withDefaultRegisterables())],
})
export class EmotionsModule {}
