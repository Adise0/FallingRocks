import * as Phaser from "phaser";

export class Preloader extends Phaser.Scene {
  constructor() {
    super({ key: "Preloader" });
  }

  preload(): void {
    this.load.image("character", "assets/character.png");
    this.load.image("rock", "assets/rock.png");
    this.load.image("ground-tile", "assets/ground-tile.png");
  }

  create(): void {
    this.scene.start("MainMenu");
  }
}
