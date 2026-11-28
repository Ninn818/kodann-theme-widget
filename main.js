"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => KodannThemeWidget
});
module.exports = __toCommonJS(main_exports);
var import_obsidian7 = require("obsidian");

// src/appearance-widget.ts
var import_obsidian4 = require("obsidian");

// src/obsidian-extensions.ts
var import_obsidian = require("obsidian");

// src/floating-widget.ts
var import_obsidian3 = require("obsidian");

// src/widget-drag.ts
var import_obsidian2 = require("obsidian");
function updateOpenSide(widget) {
  const rect = widget.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const edge = 200;
  widget.classList.toggle("opens-left", centerX > window.innerWidth / 2);
  widget.classList.toggle("opens-up", centerY > window.innerHeight - edge);
  widget.classList.toggle("opens-down", centerY < edge);
}
var WidgetDragController = class {
  constructor(widget, handle, savePosition) {
    this.widget = widget;
    this.handle = handle;
    this.savePosition = savePosition;
    this.ignoreNextClick = false;
    /** Keeps a dragged/saved position on screen. Default CSS placement needs no clamping. */
    this.clamp = () => {
      if (!this.widget.style.left || !this.widget.style.top) return;
      const bounds = this.widget.getBoundingClientRect();
      this.applyPosition(bounds.left, bounds.top);
      updateOpenSide(this.widget);
    };
    this.start = (event) => {
      if (event.button !== 0) return;
      const bounds = this.widget.getBoundingClientRect();
      this.drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        initialLeft: bounds.left,
        initialTop: bounds.top,
        moved: false
      };
      this.handle.setPointerCapture(event.pointerId);
    };
    this.move = (event) => {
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
    this.finish = (event) => {
      const drag = this.drag;
      if (!drag || drag.pointerId !== event.pointerId) return;
      this.drag = void 0;
      this.widget.classList.remove("is-dragging");
      if (!drag.moved) return;
      const bounds = this.widget.getBoundingClientRect();
      this.ignoreNextClick = true;
      window.setTimeout(() => {
        this.ignoreNextClick = false;
      }, 0);
      void this.savePosition({ left: bounds.left, top: bounds.top }).catch((error) => {
        console.error("Failed to save widget position.", error);
        new import_obsidian2.Notice("Could not save widget position.");
      });
    };
    handle.addEventListener("pointerdown", this.start);
    document.addEventListener("pointermove", this.move);
    document.addEventListener("pointerup", this.finish);
    document.addEventListener("pointercancel", this.finish);
    window.addEventListener("resize", this.clamp);
  }
  dispose() {
    this.handle.removeEventListener("pointerdown", this.start);
    document.removeEventListener("pointermove", this.move);
    document.removeEventListener("pointerup", this.finish);
    document.removeEventListener("pointercancel", this.finish);
    window.removeEventListener("resize", this.clamp);
  }
  shouldIgnoreClick() {
    if (!this.ignoreNextClick) return false;
    this.ignoreNextClick = false;
    return true;
  }
  applyPosition(left, top) {
    const maxLeft = Math.max(0, window.innerWidth - this.widget.offsetWidth);
    const maxTop = Math.max(0, window.innerHeight - this.widget.offsetHeight);
    this.widget.style.left = `${Math.min(Math.max(0, left), maxLeft)}px`;
    this.widget.style.top = `${Math.min(Math.max(0, top), maxTop)}px`;
    this.widget.style.right = "auto";
    this.widget.style.bottom = "auto";
  }
};

// src/floating-widget.ts
var FloatingWidget = class {
  constructor(options, savePosition) {
    this.options = options;
    this.savePosition = savePosition;
    this.isOpen = false;
    this.handleOutsideClick = (event) => {
      if (this.isOpen && event.target instanceof Node && !this.element.contains(event.target)) {
        this.setOpen(false);
      }
    };
    this.handleKeydown = (event) => {
      if (this.isOpen && event.key === "Escape") {
        this.setOpen(false);
        this.toggleButton.focus();
      }
    };
    const { name } = options;
    this.element = document.createElement("div");
    this.element.className = `kodann-theme-widget kodann-${name}-widget`;
    this.panel = document.createElement("div");
    this.panel.className = `kodann-theme-widget-panel kodann-${name}-widget-panel`;
    this.toggleButton = document.createElement("button");
    this.toggleButton.className = `kodann-theme-widget-toggle kodann-${name}-widget-toggle`;
    this.toggleButton.type = "button";
    this.toggleButton.setAttribute("aria-expanded", "false");
    (0, import_obsidian3.setIcon)(this.toggleButton, options.icon);
    this.setLabel(this.toggleButton, options.openLabel);
  }
  /** Call at the end of the subclass constructor, after filling this.panel. */
  mount(position) {
    Array.from(this.panel.children).forEach(
      (child, i) => child.style.setProperty("--i", String(i))
    );
    this.element.style.setProperty("--n", String(this.panel.children.length));
    this.element.append(this.panel, this.toggleButton);
    document.body.append(this.element);
    this.drag = new WidgetDragController(this.element, this.toggleButton, this.savePosition);
    this.toggleButton.addEventListener("click", (event) => {
      var _a;
      if ((_a = this.drag) == null ? void 0 : _a.shouldIgnoreClick()) {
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
  remove() {
    var _a;
    document.removeEventListener("click", this.handleOutsideClick);
    document.removeEventListener("keydown", this.handleKeydown);
    (_a = this.drag) == null ? void 0 : _a.dispose();
    this.element.remove();
  }
  resetPosition() {
    for (const side of ["left", "top", "right", "bottom"]) {
      this.element.style.removeProperty(side);
    }
    updateOpenSide(this.element);
  }
  setOpen(open) {
    this.isOpen = open;
    this.update();
  }
  createAction(icon, label, action) {
    const button = document.createElement("button");
    button.className = `kodann-theme-widget-action kodann-${this.options.name}-widget-action`;
    button.type = "button";
    (0, import_obsidian3.setIcon)(button, icon);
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
  setLabel(el, label) {
    el.dataset.label = label;
    let hidden = el.querySelector(":scope > .kodann-sr-only");
    if (!hidden) {
      hidden = document.createElement("span");
      hidden.className = "kodann-sr-only";
      el.append(hidden);
    }
    hidden.textContent = label;
  }
  /** Subclasses can refresh their own state whenever the widget updates. */
  onUpdate() {
  }
  update() {
    if (this.isOpen) updateOpenSide(this.element);
    this.element.classList.toggle("is-open", this.isOpen);
    this.toggleButton.setAttribute("aria-expanded", String(this.isOpen));
    this.setLabel(
      this.toggleButton,
      this.isOpen ? this.options.closeLabel : this.options.openLabel
    );
    this.onUpdate();
  }
  setPosition(position) {
    this.element.style.left = `${position.left}px`;
    this.element.style.top = `${position.top}px`;
    this.element.style.right = "auto";
    this.element.style.bottom = "auto";
  }
};

// src/appearance-widget.ts
var AppearanceWidget = class extends FloatingWidget {
  constructor(app, position, savePosition) {
    super(
      {
        name: "appearance",
        icon: "palette",
        openLabel: "Open appearance controls",
        closeLabel: "Close appearance controls"
      },
      savePosition
    );
    this.app = app;
    this.modeButton = this.createAction(
      "sun",
      "Switch appearance mode",
      () => this.toggleMode()
    );
    this.modeButton.classList.add("kodann-theme-widget-mode");
    const picker = document.createElement("div");
    this.picker = picker;
    picker.className = "kodann-theme-widget-theme-picker";
    const pickerIcon = document.createElement("span");
    pickerIcon.className = "kodann-theme-widget-picker-icon";
    pickerIcon.setAttribute("aria-hidden", "true");
    (0, import_obsidian4.setIcon)(pickerIcon, "swatch-book");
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
    const styleSettingsButton = this.createAction(
      "settings-2",
      "Open Style Settings",
      () => this.openStyleSettings()
    );
    styleSettingsButton.classList.add("kodann-theme-widget-style-settings");
    this.panel.append(this.modeButton, picker, styleSettingsButton);
    this.mount(position);
  }
  onUpdate() {
    this.refreshThemes();
    const isDark = document.body.classList.contains("theme-dark");
    const label = isDark ? "Switch to light mode" : "Switch to dark mode";
    const icon = isDark ? "sun" : "moon";
    if (icon !== this.modeIcon) {
      this.modeButton.querySelectorAll("svg").forEach((svg) => svg.remove());
      (0, import_obsidian4.setIcon)(this.modeButton, icon);
      this.modeIcon = icon;
    }
    this.setLabel(this.modeButton, label);
  }
  themes() {
    const installed = this.app.customCss.themes;
    return Array.isArray(installed) ? [...installed] : Object.keys(installed);
  }
  refreshThemes() {
    var _a, _b, _c;
    const activeFromObsidian = this.app.customCss.enabledTheme;
    (_a = this.selectedTheme) != null ? _a : this.selectedTheme = activeFromObsidian != null ? activeFromObsidian : "";
    const active = (_c = (_b = this.selectedTheme) != null ? _b : activeFromObsidian) != null ? _c : "";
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
  async setTheme(name) {
    this.themeSelect.disabled = true;
    try {
      await this.app.customCss.setTheme(name);
      this.selectedTheme = name;
    } catch (error) {
      console.error("Failed to switch Obsidian theme.", error);
      new import_obsidian4.Notice("Could not switch theme.");
    } finally {
      this.themeSelect.disabled = false;
      this.update();
    }
  }
  openStyleSettings() {
    this.app.setting.open();
    this.app.setting.openTabById("obsidian-style-settings");
  }
  toggleMode() {
    const success = this.app.commands.executeCommandById("theme:toggle-light-dark") || this.app.commands.executeCommandById("app:toggle-light-dark");
    if (!success) {
      new import_obsidian4.Notice("Could not switch appearance mode.");
      return;
    }
    this.modeButton.classList.remove("is-spinning");
    void this.modeButton.offsetWidth;
    this.modeButton.classList.add("is-spinning");
    window.setTimeout(() => {
      this.update();
    }, 100);
  }
};

// src/utility-widget.ts
var import_obsidian5 = require("obsidian");
var UtilityWidget = class extends FloatingWidget {
  constructor(app, position, savePosition) {
    super(
      {
        name: "utility",
        icon: "plus",
        openLabel: "Open Obsidian shortcuts",
        closeLabel: "Close Obsidian shortcuts"
      },
      savePosition
    );
    this.app = app;
    this.panel.append(
      this.createAction(
        "file-plus",
        "Create new note",
        () => this.runCommand("file-explorer:new-file", "Could not create a new note.")
      ),
      this.createAction(
        "orbit",
        "Open graph view",
        () => this.runCommand("graph:open", "Could not open graph view.")
      ),
      this.createAction("focus", "Open local graph for current note", () => {
        if (!this.app.workspace.getActiveFile()) {
          new import_obsidian5.Notice("Open a note first to view its local graph.");
          return;
        }
        this.runCommand("graph:open-local", "Could not open the local graph.");
      }),
      this.createAction(
        "search",
        "Search vault",
        () => this.runCommand("global-search:open", "Could not open search.")
      ),
      this.createAction(
        "files",
        "Quick switcher",
        () => this.runCommand("switcher:open", "Could not open the quick switcher.")
      ),
      this.createAction(
        "command",
        "Open command palette",
        () => this.runCommand("command-palette:open", "Could not open the command palette.")
      )
    );
    this.mount(position);
  }
  runCommand(commandId, failureMessage) {
    if (!this.app.commands.executeCommandById(commandId)) {
      new import_obsidian5.Notice(failureMessage);
      return;
    }
    this.setOpen(false);
  }
};

// src/settings.ts
var import_obsidian6 = require("obsidian");
var DEFAULT_SETTINGS = {
  widgetEnabled: true,
  widgetPosition: null,
  utilityWidgetEnabled: true,
  utilityWidgetPosition: null
};
var KodannThemeWidgetSettingTab = class extends import_obsidian6.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    new import_obsidian6.Setting(containerEl).setName("Enable floating widget").setDesc("Show or hide the floating appearance controls.").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.widgetEnabled).onChange(async (enabled) => {
        const previousValue = this.plugin.settings.widgetEnabled;
        try {
          await this.plugin.setWidgetEnabled(enabled);
        } catch (error) {
          console.error("Failed to save widget setting.", error);
          new import_obsidian6.Notice("Could not save widget setting.");
          toggle.setValue(previousValue);
        }
      })
    );
    new import_obsidian6.Setting(containerEl).setName("Enable utility widget").setDesc("Show shortcuts for notes, graph views, search, and navigation.").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.utilityWidgetEnabled).onChange(async (enabled) => {
        const previousValue = this.plugin.settings.utilityWidgetEnabled;
        try {
          await this.plugin.setUtilityWidgetEnabled(enabled);
        } catch (error) {
          console.error("Failed to save utility widget setting.", error);
          new import_obsidian6.Notice("Could not save utility widget setting.");
          toggle.setValue(previousValue);
        }
      })
    );
  }
};

// src/main.ts
var KodannThemeWidget = class extends import_obsidian7.Plugin {
  constructor() {
    super(...arguments);
    this.layoutReady = false;
  }
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new KodannThemeWidgetSettingTab(this.app, this));
    this.addCommand({
      id: "reset-widget-positions",
      name: "Reset widget positions",
      callback: () => void this.resetWidgetPositions()
    });
    this.addRibbonIcon(
      "rotate-ccw",
      "Reset widget positions",
      () => void this.resetWidgetPositions()
    );
    this.app.workspace.onLayoutReady(() => {
      this.layoutReady = true;
      this.syncWidgets();
    });
  }
  onunload() {
    var _a, _b;
    (_a = this.appearanceWidget) == null ? void 0 : _a.remove();
    (_b = this.utilityWidget) == null ? void 0 : _b.remove();
    this.appearanceWidget = void 0;
    this.utilityWidget = void 0;
  }
  async loadSettings() {
    this.settings = Object.assign(
      {},
      DEFAULT_SETTINGS,
      await this.loadData()
    );
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  async setWidgetEnabled(enabled) {
    await this.updateSetting("widgetEnabled", enabled);
    if (this.layoutReady) this.syncAppearanceWidget();
  }
  async setUtilityWidgetEnabled(enabled) {
    await this.updateSetting("utilityWidgetEnabled", enabled);
    if (this.layoutReady) this.syncUtilityWidget();
  }
  async resetWidgetPositions() {
    var _a, _b;
    const previousAppearancePosition = this.settings.widgetPosition;
    const previousUtilityPosition = this.settings.utilityWidgetPosition;
    this.settings.widgetPosition = null;
    this.settings.utilityWidgetPosition = null;
    try {
      await this.saveSettings();
    } catch (error) {
      this.settings.widgetPosition = previousAppearancePosition;
      this.settings.utilityWidgetPosition = previousUtilityPosition;
      console.error("Failed to reset widget positions.", error);
      new import_obsidian7.Notice("Could not reset widget positions.");
      return;
    }
    (_a = this.appearanceWidget) == null ? void 0 : _a.resetPosition();
    (_b = this.utilityWidget) == null ? void 0 : _b.resetPosition();
    new import_obsidian7.Notice("Widget positions reset.");
  }
  async updateSetting(key, value) {
    const previousValue = this.settings[key];
    this.settings[key] = value;
    try {
      await this.saveSettings();
    } catch (error) {
      this.settings[key] = previousValue;
      throw error;
    }
  }
  syncWidgets() {
    this.syncAppearanceWidget();
    this.syncUtilityWidget();
  }
  syncAppearanceWidget() {
    if (this.settings.widgetEnabled && !this.appearanceWidget) {
      this.appearanceWidget = new AppearanceWidget(
        this.app,
        this.settings.widgetPosition,
        (position) => this.savePosition("widgetPosition", position)
      );
    } else if (!this.settings.widgetEnabled && this.appearanceWidget) {
      this.appearanceWidget.remove();
      this.appearanceWidget = void 0;
    }
  }
  syncUtilityWidget() {
    if (this.settings.utilityWidgetEnabled && !this.utilityWidget) {
      this.utilityWidget = new UtilityWidget(
        this.app,
        this.settings.utilityWidgetPosition,
        (position) => this.savePosition("utilityWidgetPosition", position)
      );
    } else if (!this.settings.utilityWidgetEnabled && this.utilityWidget) {
      this.utilityWidget.remove();
      this.utilityWidget = void 0;
    }
  }
  async savePosition(key, position) {
    this.settings[key] = position;
    await this.saveSettings();
  }
};
