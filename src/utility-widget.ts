import { App, Notice } from "obsidian";

import { FloatingWidget, Position } from "./floating-widget";

export class UtilityWidget extends FloatingWidget {
    constructor(
        private app: App,
        position: Position | null,
        savePosition: (position: Position) => Promise<void>,
    ) {
        super(
            {
                name: "utility",
                icon: "plus",
                openLabel: "Open Obsidian shortcuts",
                closeLabel: "Close Obsidian shortcuts",
            },
            savePosition,
        );

        this.panel.append(
            this.createAction("file-plus", "Create new note", () =>
                this.runCommand("file-explorer:new-file", "Could not create a new note."),
            ),
            this.createAction("orbit", "Open graph view", () =>
                this.runCommand("graph:open", "Could not open graph view."),
            ),
            this.createAction("focus", "Open local graph for current note", () => {
                if (!this.app.workspace.getActiveFile()) {
                    new Notice("Open a note first to view its local graph.");
                    return;
                }
                this.runCommand("graph:open-local", "Could not open the local graph.");
            }),
            this.createAction("search", "Search vault", () =>
                this.runCommand("global-search:open", "Could not open search."),
            ),
            this.createAction("files", "Quick switcher", () =>
                this.runCommand("switcher:open", "Could not open the quick switcher."),
            ),
            this.createAction("command", "Open command palette", () =>
                this.runCommand("command-palette:open", "Could not open the command palette."),
            ),
        );

        this.mount(position);
    }

    private runCommand(commandId: string, failureMessage: string): void {
        if (!this.app.commands.executeCommandById(commandId)) {
            new Notice(failureMessage);
            return;
        }
        this.setOpen(false);
    }
}
