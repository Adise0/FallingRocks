import * as Phaser from "phaser";
import { MainPanel } from "../panels/MainPanel";
import { LeaderboardPanel } from "../panels/LeaderboardPanel";

type PanelName = "main" | "leaderboard";

export class MainMenu extends Phaser.Scene {
  private panels!: Record<PanelName, MainPanel | LeaderboardPanel>;

  constructor() {
    super({ key: "MenuScene" });
  }

  create(): void {
    this.panels = {
      main: new MainPanel(this),
      leaderboard: new LeaderboardPanel(this),
    };

    this.showPanel("main");
  }

  showPanel(name: PanelName): void {
    Object.values(this.panels).forEach((p) => p.hide());
    this.panels[name].show();
  }
}
