import { Notice } from "obsidian";

type Position = { left: number; top: number };

/**
 * Points the radial fan toward the side with more room:
 * - opens-left: fan opens leftward when the widget is on the right half
 * - opens-up / opens-down: tilts the fan away from the top or bottom edge
 */
export function updateOpenSide(widget: HTMLElement): void {
    const rect = widget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const edge = 200;
    widget.classList.toggle("opens-left", centerX > window.innerWidth / 2);
    widget.classList.toggle("opens-up", centerY > window.innerHeight - edge);
    widget.classList.toggle("opens-down", centerY < edge);
}

export class WidgetDragController {
    private drag?: {
        pointerId: number;
        startX: number;
        startY: number;
        initialLeft: number;
        initialTop: number;
        moved: boolean;
    };
    private ignoreNextClick = false;

    constructor(
        private widget: HTMLDivElement,
        private handle: HTMLButtonElement,
        private savePosition: (position: Position) => Promise<void>,
    ) {
        handle.addEventListener("pointerdown", this.start);
        document.addEventListener("pointermove", this.move);
        document.addEventListener("pointerup", this.finish);
        document.addEventListener("pointercancel", this.finish);
        window.addEventListener("resize", this.clamp);
    }

    dispose(): void {
        this.handle.removeEventListener("pointerdown", this.start);
        document.removeEventListener("pointermove", this.move);
        document.removeEventListener("pointerup", this.finish);
        document.removeEventListener("pointercancel", this.finish);
        window.removeEventListener("resize", this.clamp);
    }

    shouldIgnoreClick(): boolean {
        if (!this.ignoreNextClick) return false;
        this.ignoreNextClick = false;
        return true;
    }

    /** Keeps a dragged/saved position on screen. Default CSS placement needs no clamping. */
    clamp = (): void => {
        if (!this.widget.style.left || !this.widget.style.top) return;
        const bounds = this.widget.getBoundingClientRect();
        this.applyPosition(bounds.left, bounds.top);
        updateOpenSide(this.widget);
    };

    private start = (event: PointerEvent): void => {
        if (event.button !== 0) return;
        const bounds = this.widget.getBoundingClientRect();
        this.drag = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            initialLeft: bounds.left,
            initialTop: bounds.top,
            moved: false,
        };
        this.handle.setPointerCapture(event.pointerId);
    };

    private move = (event: PointerEvent): void => {
        const drag = this.drag;
        if (!drag || drag.pointerId !== event.pointerId) return;

        const left = drag.initialLeft + event.clientX - drag.startX;
        const top = drag.initialTop + event.clientY - drag.startY;
        if (!drag.moved && Math.hypot(left - drag.initialLeft, top - drag.initialTop) < 4) return;

        if (!drag.moved) this.widget.classList.add("is-dragging");
        drag.moved = true;
        this.applyPosition(left, top);
        updateOpenSide(this.widget);
        event.preventDefault();
    };

    private finish = (event: PointerEvent): void => {
        const drag = this.drag;
        if (!drag || drag.pointerId !== event.pointerId) return;
        this.drag = undefined;
        this.widget.classList.remove("is-dragging");
        if (!drag.moved) return;

        const bounds = this.widget.getBoundingClientRect();
        this.ignoreNextClick = true;
        window.setTimeout(() => {
            this.ignoreNextClick = false;
        }, 0);
        void this.savePosition({ left: bounds.left, top: bounds.top }).catch((error: unknown) => {
            console.error("Failed to save widget position.", error);
            new Notice("Could not save widget position.");
        });
    };

    private applyPosition(left: number, top: number): void {
        const maxLeft = Math.max(0, window.innerWidth - this.widget.offsetWidth);
        const maxTop = Math.max(0, window.innerHeight - this.widget.offsetHeight);
        this.widget.style.left = `${Math.min(Math.max(0, left), maxLeft)}px`;
        this.widget.style.top = `${Math.min(Math.max(0, top), maxTop)}px`;
        this.widget.style.right = "auto";
        this.widget.style.bottom = "auto";
    }
}
