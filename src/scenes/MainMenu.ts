import * as Phaser from "phaser";
import { MainPanel } from "../panels/MainPanel";
import { LeaderboardPanel } from "../panels/LeaderboardPanel";

type PanelName = "main" | "leaderboard";

export class MainMenu extends Phaser.Scene {
  private panels!: Record<PanelName, MainPanel | LeaderboardPanel>;
  private initData: { gameOver?: boolean; score?: number } = {};

  constructor() {
    super({ key: "MainMenu" });
  }

  init(data: { gameOver?: boolean; score?: number }): void {
    this.initData = data ?? {};
  }

  create(): void {
    this.panels = {
      main: new MainPanel(this),
      leaderboard: new LeaderboardPanel(this),
    };

    if (this.initData.gameOver && this.initData.score !== undefined) {
      Object.values(this.panels).forEach((p) => p.hide());
      const lb = this.panels.leaderboard as LeaderboardPanel;
      lb.show(this.initData.score);
    } else {
      this.showPanel("main");
    }
  }

  showPanel(name: PanelName): void {
    Object.values(this.panels).forEach((p) => p.hide());
    this.panels[name].show();
  }
}
