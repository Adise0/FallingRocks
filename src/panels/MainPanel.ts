import * as Phaser from "phaser";
import { BasePanel } from "./BasePanel";
import { MainMenu } from "../scenes/MainMenu";

export class MainPanel extends BasePanel {
  constructor(scene: MainMenu) {
    super(scene);
  }

  protected build(): void {
    const scene = this.scene as MainMenu;
    const { width } = scene.scale;
    const cx = width / 2;

    const title = scene.add
      .text(cx, 160, "FALLING ROCKS", {
        fontSize: "40px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    const playBtn = this.makeButton(scene, cx, 340, "PLAY", () => {
      scene.scene.start("Game");
    });

    const lbBtn = this.makeButton(scene, cx, 420, "LEADERBOARD", () => {
      scene.showPanel("leaderboard");
    });

    this.add([title, playBtn, lbBtn]);
  }

  private makeButton(
    scene: Phaser.Scene,
    x: number,
    y: number,
    label: string,
    onClick: () => void,
  ): Phaser.GameObjects.Text {
    const btn = scene.add
      .text(x, y, label, {
        fontSize: "24px",
        color: "#e94560",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on("pointerover", () => btn.setColor("#ffffff"))
      .on("pointerout", () => btn.setColor("#e94560"))
      .on("pointerdown", onClick);

    return btn;
  }
}
