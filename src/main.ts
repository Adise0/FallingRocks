import * as Phaser from "phaser";
import { MainMenu } from "./scenes/MainMenu";
import { Game } from "./scenes/Game";
import { Preloader } from "./scenes/Preloader";

window.addEventListener("DOMContentLoaded", () => {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    backgroundColor: "#1a1a2e",
    // dom: { createContainer: true },
    scene: [Preloader, MainMenu, Game],
    parent: "game-container",
    physics: {
      default: "arcade",
      arcade: { debug: false },
    },
  };

  new Phaser.Game(config);
});
