import {
  AfterViewInit,
  Directive,
  ElementRef,
  OnDestroy,
  Optional,
  Renderer2,
  Self,
} from "@angular/core";
import { NgControl } from "@angular/forms";
import { Subscription } from "rxjs";

/**
 * Ô tìm kiếm có chữ → hiện nút × bên phải; bấm 1 lần xóa hết chữ.
 * Xóa bằng sự kiện "input" nên ngModel / (ngModelChange) chạy như khi người dùng gõ.
 */
@Directive({
  selector: "input[jhiClearInput]",
  standalone: true,
})
export class ClearInputDirective implements AfterViewInit, OnDestroy {
  private button?: HTMLButtonElement;
  private sub?: Subscription;
  private unlisten: Array<() => void> = [];

  constructor(
    private el: ElementRef<HTMLInputElement>,
    private renderer: Renderer2,
    @Optional() @Self() private ngControl: NgControl | null,
  ) {}

  ngAfterViewInit(): void {
    const r = this.renderer;
    const input = this.el.nativeElement;

    // Bọc input để đặt nút × đè lên mép phải
    const wrap = r.createElement("span") as HTMLSpanElement;
    r.setStyle(wrap, "position", "relative");
    r.setStyle(wrap, "display", "block");
    r.setStyle(wrap, "width", "100%");
    r.insertBefore(r.parentNode(input), wrap, input);
    r.appendChild(wrap, input);
    // Input vốn được flex cha kéo giãn — sau khi bọc phải tự lấp đầy lớp bọc
    r.setStyle(input, "width", "100%");
    r.setStyle(input, "box-sizing", "border-box");
    r.setStyle(input, "padding-right", "22px");

    const btn = r.createElement("button") as HTMLButtonElement;
    btn.type = "button";
    btn.tabIndex = -1;
    btn.textContent = "×";
    r.setAttribute(btn, "aria-label", "Xóa nội dung tìm kiếm");
    r.setAttribute(btn, "title", "Xóa");
    const style: Record<string, string> = {
      position: "absolute",
      right: "4px",
      top: "50%",
      transform: "translateY(-50%)",
      border: "none",
      background: "transparent",
      color: "#9ca3af",
      cursor: "pointer",
      "font-size": "16px",
      "line-height": "1",
      padding: "0 4px",
    };
    Object.entries(style).forEach(([k, v]) => r.setStyle(btn, k, v));
    r.appendChild(wrap, btn);
    this.button = btn;

    this.unlisten.push(
      // Giữ focus ở ô nhập khi bấm ×
      r.listen(btn, "mousedown", (e: Event) => e.preventDefault()),
      r.listen(btn, "click", (e: Event) => {
        // Không để click lan lên header (sort) / dòng (expand)
        e.stopPropagation();
        input.value = "";
        input.dispatchEvent(new Event("input"));
        input.focus();
        this.update();
      }),
      r.listen(input, "input", () => this.update()),
    );
    // Giá trị đổi từ code (vd khôi phục bộ lọc) → cập nhật nút
    this.sub = this.ngControl?.valueChanges?.subscribe(() => this.update());
    this.update();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.unlisten.forEach((off) => off());
  }

  private update(): void {
    if (this.button) {
      this.button.style.display = this.el.nativeElement.value ? "" : "none";
    }
  }
}
