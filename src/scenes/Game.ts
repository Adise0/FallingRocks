import * as Phaser from "phaser";

const ROCK_SPAWN_DELAY = 3000;
const ROCK_SPEED_BASE = 200;
const INSTANTKILL_DURATION = 30;
const RESPAWN_DURATION = 2000;
const DIFFICULTY_INTERVAL = 50;

enum PlayerState {
  NORMAL = "NORMAL",
  INSTANTKILL = "INSTANTKILL",
  RESPAWNING = "RESPAWNING",
  DEAD = "DEAD",
}

enum PowerupType {
  LIFE = "life",
  INSTANTKILL = "instantkill",
  KABOOM = "kaboom",
}

export class Game extends Phaser.Scene {
  private player!: Phaser.GameObjects.Image;
  private rocks!: Phaser.Physics.Arcade.Group;
  private powerups!: Phaser.Physics.Arcade.Group;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };

  private controlMode: "keyboard" | "mouse" = "mouse";
  private toggleKey!: Phaser.Input.Keyboard.Key;
  private pauseKey!: Phaser.Input.Keyboard.Key;
  private escKey!: Phaser.Input.Keyboard.Key;

  private score = 0;
  private lives = 3;
  private isPaused = false;
  private playerState = PlayerState.NORMAL;

  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private modeText!: Phaser.GameObjects.Text;
  private instantKillText!: Phaser.GameObjects.Text;
  private gameOverText!: Phaser.GameObjects.Text;

  private spawnTimer!: Phaser.Time.TimerEvent;
  private scoreTimer!: Phaser.Time.TimerEvent;
  private powerupTimer!: Phaser.Time.TimerEvent;
  private instantKillCountdown!: Phaser.Time.TimerEvent | null;
  private instantKillRemaining = 0;

  private rockSpeed = ROCK_SPEED_BASE;
  private spawnDelay = ROCK_SPAWN_DELAY;

  constructor() {
    super({ key: "Game" });
  }

  create(): void {
    this.playerState = PlayerState.NORMAL;
    this.score = 0;
    this.lives = 3;
    this.rockSpeed = ROCK_SPEED_BASE;
    this.spawnDelay = ROCK_SPAWN_DELAY;
    this.isPaused = false;
    this.instantKillCountdown = null;

    const { width, height } = this.scale;

    this.player = this.add.image(width / 2, height - 48, "character");
    this.physics.add.existing(this.player);

    this.physics.add.existing(this.player);
    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    playerBody.setCollideWorldBounds(true);
    playerBody.setImmovable(true);

    this.rocks = this.physics.add.group();
    this.powerups = this.physics.add.group();

    this.physics.add.overlap(
      this.player,
      this.rocks,
      this.handleHit as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this,
    );
    this.physics.add.overlap(
      this.player,
      this.powerups,
      this
        .handlePowerupCollect as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this,
    );

    this.input.setPollAlways();

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      left: this.input.keyboard!.addKey(
        Phaser.Input.Keyboard.KeyCodes.A,
        false,
      ),
      right: this.input.keyboard!.addKey(
        Phaser.Input.Keyboard.KeyCodes.D,
        false,
      ),
    };
    this.pauseKey = this.input.keyboard!.addKey(
      Phaser.Input.Keyboard.KeyCodes.P,
    );
    this.escKey = this.input.keyboard!.addKey(
      Phaser.Input.Keyboard.KeyCodes.ESC,
    );
    this.toggleKey = this.input.keyboard!.addKey(
      Phaser.Input.Keyboard.KeyCodes.C,
    );

    this.toggleKey.on("down", () => {
      this.controlMode = this.controlMode === "mouse" ? "keyboard" : "mouse";
      this.modeText.setText(`Control: ${this.controlMode} (C to swap)`);
    });
    this.pauseKey.on("down", () => this.togglePause());
    this.escKey.on("down", () => this.togglePause());

    this.scoreText = this.add.text(16, 16, "Score: 0", {
      fontSize: "20px",
      color: "#ffffff",
    });
    this.livesText = this.add.text(16, 44, "❤️ ❤️ ❤️", { fontSize: "20px" });
    this.modeText = this.add.text(16, 72, "Control: mouse (C)", {
      fontSize: "14px",
      color: "#aaaaaa",
    });
    this.instantKillText = this.add
      .text(width / 2, 16, "", {
        fontSize: "18px",
        color: "#ffdd00",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0);
    this.gameOverText = this.add
      .text(width / 2, height / 2, "", {
        fontSize: "40px",
        color: "#e94560",
        fontStyle: "bold",
        align: "center",
      })
      .setOrigin(0.5)
      .setVisible(false);

    const tileHeight = 16;
    this.add
      .tileSprite(0, height - tileHeight / 2, width, tileHeight, "ground-tile")
      .setOrigin(0, 1.5);

    this.startTimers();
    this.spawnRocks();
  }

  private startTimers(): void {
    this.spawnTimer = this.time.addEvent({
      delay: this.spawnDelay,
      callback: this.spawnRocks,
      callbackScope: this,
      loop: true,
    });

    this.scoreTimer = this.time.addEvent({
      delay: 1000,
      callback: this.incrementScore,
      callbackScope: this,
      loop: true,
    });

    this.powerupTimer = this.time.addEvent({
      delay: 1000,
      callback: this.trySpawnPowerup,
      callbackScope: this,
      loop: true,
    });
  }

  private setPaused(paused: boolean): void {
    [this.spawnTimer, this.scoreTimer, this.powerupTimer].forEach(
      (t) => t && (t.paused = paused),
    );
    if (this.instantKillCountdown) this.instantKillCountdown.paused = paused;
    paused ? this.physics.pause() : this.physics.resume();
  }

  private togglePause(): void {
    if (this.playerState === PlayerState.DEAD) return;
    this.isPaused = !this.isPaused;
    this.setPaused(this.isPaused);
  }

  private spawnRocks(): void {
    for (let i = 0; i < 3; i++) {
      const x = Phaser.Math.Between(20, this.scale.width - 20);

      const targetSize = Phaser.Math.Between(20, 40);
      const initialScale = targetSize / 1378;
      const scaleSpeed = Phaser.Math.FloatBetween(0.00001, 0.00003);

      const rock = this.add.image(x, -20, "rock");
      rock.setScale(initialScale);
      rock.setData("scaleSpeed", scaleSpeed);
      this.rocks.add(rock);
      this.physics.add.existing(rock);

      const body = rock.body as Phaser.Physics.Arcade.Body;
      body.setSize(rock.displayWidth, rock.displayHeight);
      body.setOffset(-rock.displayWidth / 2, -rock.displayHeight / 2);
      body.setVelocityY(
        Phaser.Math.Between(this.rockSpeed * 0.7, this.rockSpeed * 1.3),
      );
      body.setVelocityX(Phaser.Math.Between(-80, 80));
    }
  }

  private trySpawnPowerup(): void {
    if (Math.random() > 0.05) return;

    const types = [
      PowerupType.LIFE,
      PowerupType.INSTANTKILL,
      PowerupType.KABOOM,
    ];
    const type = types[Phaser.Math.Between(0, 2)];
    const colors: Record<PowerupType, number> = {
      [PowerupType.LIFE]: 0x00ff88,
      [PowerupType.INSTANTKILL]: 0xffdd00,
      [PowerupType.KABOOM]: 0xff8800,
    };

    const x = Phaser.Math.Between(20, this.scale.width - 20);
    const powerup = this.add.rectangle(x, -20, 28, 28, colors[type]);
    powerup.setData("type", type);
    this.powerups.add(powerup);
    this.physics.add.existing(powerup);
    (powerup.body as Phaser.Physics.Arcade.Body).setVelocityY(150);
  }

  private incrementScore(): void {
    this.score += 10;
    this.scoreText.setText(`Score: ${this.score}`);

    if (this.score % DIFFICULTY_INTERVAL === 0) {
      this.rockSpeed = Math.min(this.rockSpeed + 30, 600);

      const newDelay = Math.max(this.spawnDelay - 200, 800);
      if (newDelay !== this.spawnDelay) {
        this.spawnDelay = newDelay;
        this.spawnTimer.reset({
          delay: this.spawnDelay,
          callback: this.spawnRocks,
          callbackScope: this,
          loop: true,
        });
      }
    }
  }

  private handleHit(_player: unknown, rock: unknown): void {
    if (this.playerState === PlayerState.RESPAWNING) return;

    const img = rock as Phaser.GameObjects.Image;

    if (this.playerState === PlayerState.INSTANTKILL) {
      img.destroy();
      this.score += 20;
      this.scoreText.setText(`Score: ${this.score}`);
      return;
    }

    img.destroy();
    this.lives--;
    this.updateLivesHUD();
    this.cameras.main.shake(200, 0.01);

    this.setPlayerState(
      this.lives <= 0 ? PlayerState.DEAD : PlayerState.RESPAWNING,
    );
  }
  private handlePowerupCollect(_player: unknown, powerup: unknown): void {
    const rect = powerup as Phaser.GameObjects.Rectangle;
    const type = rect.getData("type") as PowerupType;
    rect.destroy();

    switch (type) {
      case PowerupType.LIFE:
        this.lives++;
        this.updateLivesHUD();
        break;
      case PowerupType.INSTANTKILL:
        this.setPlayerState(PlayerState.INSTANTKILL);
        break;
      case PowerupType.KABOOM:
        this.rocks.clear(true, true);
        break;
    }
  }

  private setPlayerState(state: PlayerState): void {
    this.playerState = state;

    switch (state) {
      case PlayerState.NORMAL:
        this.player.setAlpha(1);
        this.player.clearTint();
        this.instantKillText.setText("");
        if (this.instantKillCountdown) {
          this.instantKillCountdown.remove();
          this.instantKillCountdown = null;
        }
        break;

      case PlayerState.RESPAWNING:
        this.player.setAlpha(0.3);
        this.time.addEvent({
          delay: RESPAWN_DURATION,
          callback: () => {
            if (this.playerState === PlayerState.RESPAWNING)
              this.setPlayerState(PlayerState.NORMAL);
          },
        });
        break;

      case PlayerState.INSTANTKILL:
        this.player.setAlpha(1);
        this.player.setTint(0xffdd00);
        this.instantKillRemaining = INSTANTKILL_DURATION;
        this.instantKillText.setText(
          `⚡ INSTANT KILL: ${this.instantKillRemaining}s`,
        );

        if (this.instantKillCountdown) this.instantKillCountdown.remove();
        this.instantKillCountdown = this.time.addEvent({
          delay: 1000,
          repeat: INSTANTKILL_DURATION - 1,
          callback: () => {
            this.instantKillRemaining--;
            if (this.instantKillRemaining <= 0) {
              this.setPlayerState(PlayerState.NORMAL);
            } else {
              this.instantKillText.setText(
                `⚡ INSTANT KILL: ${this.instantKillRemaining}s`,
              );
            }
          },
        });
        break;

      case PlayerState.DEAD:
        this.spawnTimer.remove();
        this.scoreTimer.remove();
        this.powerupTimer.remove();
        if (this.instantKillCountdown) this.instantKillCountdown.remove();
        this.rocks.clear(true, true);
        this.powerups.clear(true, true);
        this.physics.pause();
        this.gameOverText
          .setText(`GAME OVER\nScore: ${this.score}`)
          .setVisible(true);
        this.time.delayedCall(1500, () => {
          this.scene.stop();
          this.scene.start("MainMenu", { gameOver: true, score: this.score });
        });
        break;
    }
  }

  private updateLivesHUD(): void {
    this.livesText.setText("❤️ ".repeat(Math.max(0, this.lives)).trim());
  }

  update(): void {
    if (this.playerState === PlayerState.DEAD || this.isPaused) return;

    const body = this.player.body as Phaser.Physics.Arcade.Body;

    if (this.controlMode === "mouse") {
      const pointerX = this.input.activePointer.x;
      this.player.x = Phaser.Math.Clamp(pointerX, 20, this.scale.width - 20);
      body.reset(this.player.x, this.player.y);
    } else {
      const speed = 280;
      const goLeft = this.cursors.left.isDown || this.wasd.left.isDown;
      const goRight = this.cursors.right.isDown || this.wasd.right.isDown;

      if (goLeft) body.setVelocityX(-speed);
      else if (goRight) body.setVelocityX(speed);
      else body.setVelocityX(0);
    }

    this.rocks.getChildren().forEach((r) => {
      const img = r as Phaser.GameObjects.Image;
      const scaleSpeed = img.getData("scaleSpeed") as number;
      img.setScale(img.scale + scaleSpeed);

      const body = img.body as Phaser.Physics.Arcade.Body;
      body.setSize(img.displayWidth, img.displayHeight);
      body.setOffset(-img.displayWidth / 2, -img.displayHeight / 2);

      if (img.y > this.scale.height + 40) img.destroy();
    });
  }

  shutdown(): void {
    this.input.keyboard!.removeAllListeners();
    this.toggleKey?.removeAllListeners();
    this.pauseKey?.removeAllListeners();
    this.escKey?.removeAllListeners();
  }
}
