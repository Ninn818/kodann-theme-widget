import { App, Notice, setIcon } from "obsidian";

import { FloatingWidget, Position } from "./floating-widget";

export class AppearanceWidget extends FloatingWidget {
    private themeSelect: HTMLSelectElement;
    private picker: HTMLDivElement;
    private modeIcon?: string;
    private modeButton: HTMLButtonElement;
    private selectedTheme?: string;

    constructor(
        private app: App,
        position: Position | null,
        savePosition: (position: Position) => Promise<void>,
    ) {
        super(
            {
                name: "appearance",
                icon: "palette",
                openLabel: "Open appearance controls",
                closeLabel: "Close appearance controls",
            },
            savePosition,
        );

        this.modeButton = this.createAction("sun", "Switch appearance mode", () =>
            this.toggleMode(),
        );
        this.modeButton.classList.add("kodann-theme-widget-mode");

        const picker = document.createElement("div");
        this.picker = picker;
        picker.className = "kodann-theme-widget-theme-picker";
        const pickerIcon = document.createElement("span");
        pickerIcon.className = "kodann-theme-widget-picker-icon";
        pickerIcon.setAttribute("aria-hidden", "true");
        setIcon(pickerIcon, "swatch-book"); // use "palette" if your Obsidian version lacks this icon
        this.themeSelect = document.createElement("select");
        this.themeSelect.className = "kodann-theme-widget-theme";
        this.themeSelect.addEventListener("change", () => void this.setTheme(this.themeSelect.value));
        picker.append(pickerIcon, this.themeSelect);
        this.setLabel(picker, "Choose theme");
        const pickerLabel = picker.querySelector(":scope > .kodann-sr-only");
        if (pickerLabel) {
            pickerLabel.id = "kodann-theme-select-label";
            this.themeSelect.setAttribute("aria-labelledby", pickerLabel.id);
        }

        const styleSettingsButton = this.createAction("settings-2", "Open Style Settings", () =>
            this.openStyleSettings(),
        );
        styleSettingsButton.classList.add("kodann-theme-widget-style-settings");

        this.panel.append(this.modeButton, picker, styleSettingsButton);
        this.mount(position);
    }

    protected onUpdate(): void {
        this.refreshThemes();
        const isDark = document.body.classList.contains("theme-dark");
        const label = isDark ? "Switch to light mode" : "Switch to dark mode";
        const icon = isDark ? "sun" : "moon";
        if (icon !== this.modeIcon) {
            // remove the old icon explicitly so icons can never pile up
            this.modeButton.querySelectorAll("svg").forEach((svg) => svg.remove());
            setIcon(this.modeButton, icon);
            this.modeIcon = icon;
        }
        this.setLabel(this.modeButton, label);
    }

    private themes(): string[] {
        const installed = this.app.customCss.themes;
        return Array.isArray(installed) ? [...installed] : Object.keys(installed);
    }

    private refreshThemes(): void {
        const activeFromObsidian = this.app.customCss.enabledTheme;
        this.selectedTheme ??= activeFromObsidian ?? "";
        const active = this.selectedTheme ?? activeFromObsidian ?? "";
        const themes = this.themes();
        if (active && !themes.includes(active)) themes.push(active);

        this.themeSelect.replaceChildren();
        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Obsidian (default)";
        this.themeSelect.append(defaultOption);
        for (const theme of themes) {
            const option = document.createElement("option");
            option.value = theme;
            option.textContent = theme;
            this.themeSelect.append(option);
        }
        this.themeSelect.value = active;
        this.setLabel(this.picker, `Theme: ${active || "Obsidian (default)"}`);
    }

    private async setTheme(name: string): Promise<void> {
        this.themeSelect.disabled = true;
        try {
            await this.app.customCss.setTheme(name);
            this.selectedTheme = name;
        } catch (error) {
            console.error("Failed to switch Obsidian theme.", error);
            new Notice("Could not switch theme.");
        } finally {
            this.themeSelect.disabled = false;
            this.update();
        }
    }

    private openStyleSettings(): void {
        this.app.setting.open();
        this.app.setting.openTabById("obsidian-style-settings");
    }

    private toggleMode(): void {
        const success =
            this.app.commands.executeCommandById("theme:toggle-light-dark") ||
            this.app.commands.executeCommandById("app:toggle-light-dark");
        if (!success) {
            new Notice("Could not switch appearance mode.");
            return;
        }
        this.modeButton.classList.remove("is-spinning");
        void this.modeButton.offsetWidth; // restart the animation
        this.modeButton.classList.add("is-spinning");
        window.setTimeout(() => {
            this.update();
        }, 100);
    }
}
