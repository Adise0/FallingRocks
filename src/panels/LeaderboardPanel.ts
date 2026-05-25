import { BasePanel } from "./BasePanel";
import { MainMenu } from "../scenes/MainMenu";

export class LeaderboardPanel extends BasePanel {
  constructor(scene: MainMenu) {
    super(scene);
  }

  protected build(): void {
    const scene = this.scene as MainMenu;
    const { width } = scene.scale;
    const cx = width / 2;

    const title = scene.add
      .text(cx, 100, "LEADERBOARD", {
        fontSize: "32px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Placeholder scores — will be replaced with real data later
    const scores = [
      { name: "AAA", score: 9999 },
      { name: "BBB", score: 7500 },
      { name: "CCC", score: 5000 },
    ];

    const rows = scores.map((entry, i) =>
      scene.add
        .text(cx, 200 + i * 50, `${i + 1}.  ${entry.name}  —  ${entry.score}`, {
          fontSize: "20px",
          color: "#a8dadc",
        })
        .setOrigin(0.5),
    );

    const backBtn = scene.add
      .text(cx, 520, "← BACK", {
        fontSize: "22px",
        color: "#e94560",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on("pointerover", () => backBtn.setColor("#ffffff"))
      .on("pointerout", () => backBtn.setColor("#e94560"))
      .on("pointerdown", () => scene.showPanel("main"));

    this.add([title, ...rows, backBtn]);
  }
}
