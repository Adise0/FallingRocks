import * as Phaser from "phaser";
import { BasePanel } from "./BasePanel";
import {
  addEntry,
  getTopEntries,
  updatePlayerName,
  deleteEntry,
  LeaderboardEntry,
} from "../firebase/crud";

export class LeaderboardPanel extends BasePanel {
  private overlay!: HTMLElement;
  private pendingScore: number | null = null;
  private isSubmitting = false;

  private clickHandler: ((e: MouseEvent) => void) | null = null;

  constructor(scene: Phaser.Scene) {
    super(scene);
  }

  protected build(): void {
    this.overlay = document.getElementById("lb-overlay")!;
    this.overlay.innerHTML = this.buildHTML();
    this.bindEvents();
  }

  private buildHTML(score: number = 0): string {
    const showForm = score !== null && score > 0;
    const formHTML = showForm
      ? `
    <div style="background:#16213e; border-radius:8px; padding:16px; margin-bottom:16px;">
      <h3 style="margin:0 0 12px; color:#e94560; font-size:16px;">ADD YOUR SCORE</h3>
      <div style="display:flex; gap:8px; margin-bottom:8px;">
        <input id="lb-player" type="text" placeholder="Your name" maxlength="20"
          style="flex:1; padding:8px; border-radius:4px; border:none;
                 background:#0f3460; color:white; font-size:14px;"/>
        <input id="lb-score" type="number" readonly
          style="width:80px; padding:8px; border-radius:4px; border:none;
                 background:#0a1f3a; color:#aaa; font-size:14px;"/>
      </div>
      <button id="lb-submit" style="
        width:100%; padding:8px; background:#e94560; color:white;
        border:none; border-radius:4px; font-size:14px; cursor:pointer;">
        SUBMIT
      </button>
      <p id="lb-msg" style="margin:8px 0 0; font-size:12px; color:#aaa;"></p>
    </div>
  `
      : "";

    return `
    <h2 style="color:#e94560; margin-bottom:20px;">LEADERBOARD</h2>
    ${formHTML}
    <div style="background:#16213e; border-radius:8px; padding:16px; margin-bottom:16px;">
      <h3 style="margin:0 0 12px; color:#e94560; font-size:16px;">TOP 5</h3>
      <div id="lb-list">Loading...</div>
    </div>
    <button id="lb-back" style="
      width:100%; padding:10px; background:transparent; color:#e94560;
      border:1px solid #e94560; border-radius:4px; max-width: 200px;
      font-size:16px; cursor:pointer; font-family:monospace;">
      ← BACK
    </button>
  `;
  }

  private bindEvents(): void {
    if (this.clickHandler) {
      this.overlay.removeEventListener("click", this.clickHandler);
    }

    this.clickHandler = async (e: MouseEvent) => {
      e.stopPropagation();
      const target = e.target as HTMLElement;

      if (target.id === "lb-back") {
        this.hide();
        (this.scene as any).showPanel("main");
      }
      if (target.id === "lb-submit") await this.handleSubmit();
      if (target.dataset.action === "delete")
        await this.handleDelete(target.dataset.id!);
      if (target.dataset.action === "update")
        await this.handleUpdate(target.dataset.id!);
    };

    this.overlay.addEventListener("click", this.clickHandler);
  }

  setScore(score: number): void {
    this.pendingScore = score;
    const input = document.getElementById("lb-score") as HTMLInputElement;
    if (input) input.value = String(score);
    if (score <= 100) {
      const msg = document.getElementById("lb-msg") as HTMLElement;
      const btn = document.getElementById("lb-submit") as HTMLButtonElement;
      if (msg) msg.textContent = "Score must be above 100 to submit.";
      if (btn) {
        btn.disabled = true;
        btn.style.opacity = "0.4";
      }
    }
  }

  private async handleSubmit(): Promise<void> {
    if (this.isSubmitting) return;
    this.isSubmitting = true;

    const playerEl = document.getElementById("lb-player") as HTMLInputElement;
    const msgEl = document.getElementById("lb-msg") as HTMLElement;
    const player = playerEl.value.trim();

    if (!player) {
      msgEl.textContent = "Enter a name!";
      this.isSubmitting = false;
      return;
    }
    if (!this.pendingScore || this.pendingScore <= 100) {
      msgEl.textContent = "Score must be above 100.";
      this.isSubmitting = false;
      return;
    }

    msgEl.textContent = "Saving...";
    await addEntry(player, this.pendingScore);
    msgEl.textContent = "✅ Saved!";
    playerEl.value = "";
    await this.loadTop5();

    this.isSubmitting = false;
  }

  private async handleDelete(id: string): Promise<void> {
    await deleteEntry(id);
    await this.loadTop5();
  }

  private async handleUpdate(id: string): Promise<void> {
    const input = document.getElementById(`name-${id}`) as HTMLInputElement;
    if (!input) return;
    const newName = input.value.trim();
    if (!newName) return;
    await updatePlayerName(id, newName);
    await this.loadTop5();
  }

  async loadTop5(): Promise<void> {
    const listEl = document.getElementById("lb-list") as HTMLElement;
    if (!listEl) return;
    listEl.innerHTML = "Loading...";

    try {
      const entries: LeaderboardEntry[] = await getTopEntries();
      if (entries.length === 0) {
        listEl.innerHTML =
          '<p style="color:#aaa; font-size:13px;">No entries yet.</p>';
        return;
      }
      listEl.innerHTML = entries
        .map(
          (e, i) => `
        <div style="display:flex; align-items:center; gap:6px; margin-bottom:8px;">
          <span style="color:#e94560; width:20px;">${i + 1}.</span>
          <p id="name-${e.id}"
            style="flex:1; padding:4px 6px; border-radius:4px; border:none;
                   background:#0f3460; color:white; font-size:13px;">${e.player}</p>
          <span style="width:50px; text-align:right; color:#a8dadc;">${e.score}</span>
          <button data-action="delete" data-id="${e.id}" style="
            padding:4px 8px; background:#e94560; color:white;
            border:none; border-radius:4px; cursor:pointer;">🗑️</button>
        </div>
      `,
        )
        .join("");
    } catch (err) {
      console.error("Firestore error:", err);
      listEl.innerHTML = `<p style="color:#e94560;">Error: ${(err as Error).message}</p>`;
    }
  }

  show(score?: number): void {
    this.pendingScore = score ?? 0;
    super.show();
    if (!this.overlay) this.overlay = document.getElementById("lb-overlay")!;
    this.overlay.innerHTML = this.buildHTML(this.pendingScore);
    this.bindEvents();
    this.overlay.style.display = "block";
    if (this.pendingScore !== null) this.setScore(this.pendingScore);
    this.loadTop5();
  }

  hide(): void {
    super.hide();
    if (!this.overlay) this.overlay = document.getElementById("lb-overlay")!;
    if (this.overlay) this.overlay.style.display = "none";
  }
}
