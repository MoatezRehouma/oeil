import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { EmotionsComponent } from "./emotions.component";

const routes: Routes = [
  {
    path: "",
    component: EmotionsComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class EmotionsRoutingModule {}
