import "./obsidian-extensions";
import { setIcon } from "obsidian";

import { WidgetDragController, updateOpenSide } from "./widget-drag";

export type Position = { left: number; top: number };

export interface FloatingWidgetOptions {
    /** Used for CSS classes: kodann-<name>-widget, -toggle, -panel */
    name: string;
    /** Lucide icon shown on the toggle */
    icon: string;
    openLabel: string;
    closeLabel: string;
}

export abstract class FloatingWidget {
    readonly element: HTMLDivElement;
    protected panel: HTMLDivElement;
    protected toggleButton: HTMLButtonElement;
    protected isOpen = false;
    private drag?: WidgetDragController;

    private handleOutsideClick = (event: MouseEvent): void => {
        if (this.isOpen && event.target instanceof Node && !this.element.contains(event.target)) {
            this.setOpen(false);
        }
    };

    private handleKeydown = (event: KeyboardEvent): void => {
        if (this.isOpen && event.key === "Escape") {
            this.setOpen(false);
            this.toggleButton.focus();
        }
    };

    protected constructor(
        private options: FloatingWidgetOptions,
        private savePosition: (position: Position) => Promise<void>,
    ) {
        const { name } = options;

        this.element = document.createElement("div");
        this.element.className = `kodann-theme-widget kodann-${name}-widget`;

        this.panel = document.createElement("div");
        this.panel.className = `kodann-theme-widget-panel kodann-${name}-widget-panel`;

        this.toggleButton = document.createElement("button");
        this.toggleButton.className = `kodann-theme-widget-toggle kodann-${name}-widget-toggle`;
        this.toggleButton.type = "button";
        this.toggleButton.setAttribute("aria-expanded", "false");
        setIcon(this.toggleButton, options.icon);
        this.setLabel(this.toggleButton, options.openLabel);
    }

    /** Call at the end of the subclass constructor, after filling this.panel. */
    protected mount(position: Position | null): void {
        // --i / --n let the CSS place each button on the arc
        Array.from(this.panel.children).forEach((child, i) =>
            (child as HTMLElement).style.setProperty("--i", String(i)),
        );
        this.element.style.setProperty("--n", String(this.panel.children.length));

        this.element.append(this.panel, this.toggleButton);
        document.body.append(this.element);

        this.drag = new WidgetDragController(this.element, this.toggleButton, this.savePosition);
        this.toggleButton.addEventListener("click", (event) => {
            if (this.drag?.shouldIgnoreClick()) {
                event.preventDefault();
                return;
            }
            this.setOpen(!this.isOpen);
        });
        document.addEventListener("click", this.handleOutsideClick);
        document.addEventListener("keydown", this.handleKeydown);

        if (position) {
            this.setPosition(position);
            this.drag.clamp();
        }
        updateOpenSide(this.element);
        this.update();
    }

    remove(): void {
        document.removeEventListener("click", this.handleOutsideClick);
        document.removeEventListener("keydown", this.handleKeydown);
        this.drag?.dispose();
        this.element.remove();
    }

    resetPosition(): void {
        for (const side of ["left", "top", "right", "bottom"]) {
            this.element.style.removeProperty(side);
        }
        updateOpenSide(this.element);
    }

    protected setOpen(open: boolean): void {
        this.isOpen = open;
        this.update();
    }

    protected createAction(icon: string, label: string, action: () => void): HTMLButtonElement {
        const button = document.createElement("button");
        button.className = `kodann-theme-widget-action kodann-${this.options.name}-widget-action`;
        button.type = "button";
        setIcon(button, icon);
        this.setLabel(button, label);
        button.addEventListener("click", action);
        return button;
    }

    /**
     * Labels an element for the hover caption (data-label) and for screen readers
     * (hidden text). Deliberately avoids aria-label and title, because Obsidian and
     * the browser turn those into extra tooltips.
     * Call again after setIcon(), which clears the element's children.
     */
    protected setLabel(el: HTMLElement, label: string): void {
        el.dataset.label = label;
        let hidden = el.querySelector<HTMLElement>(":scope > .kodann-sr-only");
        if (!hidden) {
            hidden = document.createElement("span");
            hidden.className = "kodann-sr-only";
            el.append(hidden);
        }
        hidden.textContent = label;
    }

    /** Subclasses can refresh their own state whenever the widget updates. */
    protected onUpdate(): void {}

    protected update(): void {
        if (this.isOpen) updateOpenSide(this.element);
        this.element.classList.toggle("is-open", this.isOpen);
        this.toggleButton.setAttribute("aria-expanded", String(this.isOpen));
        this.setLabel(
            this.toggleButton,
            this.isOpen ? this.options.closeLabel : this.options.openLabel,
        );
        this.onUpdate();
    }

    private setPosition(position: Position): void {
        this.element.style.left = `${position.left}px`;
        this.element.style.top = `${position.top}px`;
        this.element.style.right = "auto";
        this.element.style.bottom = "auto";
    }
}
