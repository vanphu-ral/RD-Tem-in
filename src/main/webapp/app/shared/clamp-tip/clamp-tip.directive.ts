import {
  Directive,
  ElementRef,
  HostBinding,
  HostListener,
  Input,
} from "@angular/core";
import { MatTooltip } from "@angular/material/tooltip";

/**
 * Cắt chữ dài thành "..." (2 dòng, thêm class "one" = 1 dòng); chỉ khi bị cắt thì hover hiện thẻ đủ nội dung.
 * CSS: .tip-clamp / .tip-card ở global.scss.
 */
@Directive({
  selector: "[jhiClampTip]",
  standalone: true,
  hostDirectives: [MatTooltip],
})
export class ClampTipDirective {
  @HostBinding("class.tip-clamp") readonly clamp = true;
  /** Tiêu đề thẻ */
  @Input() jhiClampTip = "";
  /** Nội dung thẻ — bỏ trống thì lấy chữ của ô */
  @Input() tipText = "";

  constructor(
    private el: ElementRef<HTMLElement>,
    private tooltip: MatTooltip,
  ) {
    tooltip.tooltipClass = "tip-card";
  }

  @HostListener("mouseenter")
  show(): void {
    const e = this.el.nativeElement;
    this.tooltip.disabled = e.scrollHeight <= e.clientHeight + 1;
    this.tooltip.message = `${this.jhiClampTip}\n${this.tipText || e.innerText}`;
    this.tooltip.show(200);
  }

  @HostListener("mouseleave")
  hide(): void {
    this.tooltip.hide(0);
  }
}
