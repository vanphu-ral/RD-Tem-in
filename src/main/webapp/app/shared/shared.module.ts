import { NgModule } from "@angular/core";
import { MatToolbarModule } from "@angular/material/toolbar";
import { MatIconModule } from "@angular/material/icon";
import { MatButtonModule } from "@angular/material/button";
import { SharedLibsModule } from "./shared-libs.module";
import { AlertComponent } from "./alert/alert.component";
import { AlertErrorComponent } from "./alert/alert-error.component";
import { HasAnyAuthorityDirective } from "./auth/has-any-authority.directive";
import { NotViewOnlyDirective } from "./auth/not-view-only.directive";
import { DurationPipe } from "./date/duration.pipe";
import { FormatMediumDatetimePipe } from "./date/format-medium-datetime.pipe";
import { FormatMediumDatePipe } from "./date/format-medium-date.pipe";
import { SortByDirective } from "./sort/sort-by.directive";
import { SortDirective } from "./sort/sort.directive";
import { MatSnackBarModule } from "@angular/material/snack-bar";
import { ItemCountComponent } from "./pagination/item-count.component";
import { ReactiveFormsModule } from "@angular/forms";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatSelectModule } from "@angular/material/select";
import { MatInputModule } from "@angular/material/input";
import { MatChipsModule } from "@angular/material/chips";
import { FilterPipe } from "./filter/filter.pipe";
import { MatPaginatorModule } from "@angular/material/paginator";
import { TimestampToDatePipe } from "./pipes/timestamp-to-date";
import { StatusLabelPipe } from "./pipes/status-label.pipe";
import { LayoutModule } from "@angular/cdk/layout";
import { ResponsiveService } from "./responsive/responsive.service";
import { MatSortModule } from "@angular/material/sort";

// import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

@NgModule({
  imports: [
    SharedLibsModule,
    MatSelectModule,
    MatChipsModule,
    MatInputModule,
    MatSnackBarModule,
    MatToolbarModule,
    MatIconModule,
    LayoutModule,
    MatButtonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatPaginatorModule,
    TimestampToDatePipe,
    StatusLabelPipe,
    MatSortModule,
    NotViewOnlyDirective,
    // BrowserAnimationsModule,
  ],
  declarations: [
    AlertComponent,
    AlertErrorComponent,
    HasAnyAuthorityDirective,
    DurationPipe,
    FilterPipe,
    FormatMediumDatetimePipe,
    FormatMediumDatePipe,
    SortByDirective,
    SortDirective,
    ItemCountComponent,
  ],
  providers: [ResponsiveService],
  exports: [
    SharedLibsModule,
    AlertComponent,
    AlertErrorComponent,
    HasAnyAuthorityDirective,
    NotViewOnlyDirective,
    DurationPipe,
    FormatMediumDatetimePipe,
    FormatMediumDatePipe,
    SortByDirective,
    LayoutModule,
    TimestampToDatePipe,
    StatusLabelPipe,
    SortDirective,
    ItemCountComponent,
    FilterPipe,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatSelectModule,
    MatChipsModule,
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatPaginatorModule,
    MatSortModule,
    // BrowserAnimationsModule,
  ],
})
export class SharedModule {}
