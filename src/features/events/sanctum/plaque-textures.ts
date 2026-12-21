import * as THREE from "three";
import type { ChronicleYearChapter } from "@/features/events/event-taxonomy";

function getFontFamily(kind: "display" | "sans"): string {
  if (typeof document === "undefined") {
    return "system-ui, sans-serif";
  }
  const styles = getComputedStyle(document.documentElement);
  const raw =
    kind === "display"
      ? styles.getPropertyValue("--font-space-grotesk")
      : styles.getPropertyValue("--font-inter");
  const clean = raw.trim();
  return clean.length > 0 ? `${clean}, system-ui, sans-serif` : "system-ui, sans-serif";
}

function drawPlaqueToCanvas(
  canvas: HTMLCanvasElement,
  chapter: ChronicleYearChapter,
  active: boolean,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const displayFont = getFontFamily("display");
  const sansFont = getFontFamily("sans");

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = active ? "#ff981a" : "#34343c";
  ctx.lineWidth = active ? 6 : 3;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = active ? "#ff981a" : "#d94e04";
  ctx.fillRect(28, 32, active ? 132 : 76, 6);

  ctx.fillStyle = active ? "#ff981a" : "#a1a1aa";
  ctx.font = `600 22px ${displayFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(`BAY ${chapter.bayCode} // ARCHIVE`, 28, 54);

  ctx.fillStyle = "#f5f5f5";
  ctx.font = `700 84px ${displayFont}`;
  ctx.fillText(chapter.shortLabel, 26, 104);

  ctx.fillStyle = active ? "#ff981a" : "#b3b3b8";
  ctx.font = `600 24px ${sansFont}`;
  const eventWord = chapter.eventCount === 1 ? "DOCUMENTED EVENT" : "DOCUMENTED EVENTS";
  ctx.fillText(`${String(chapter.eventCount).padStart(2, "0")} ${eventWord}`, 28, 208);

  ctx.fillStyle = "#27272a";
  ctx.fillRect(28, 252, w - 56, 2);

  ctx.fillStyle = "#e4e4e7";
  ctx.font = `500 24px ${sansFont}`;
  const words = chapter.featuredEvent.title.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= w - 60) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === 2) break;
    }
  }
  if (current && lines.length < 2) lines.push(current);
  else if (current && lines.length === 2) {
    lines[1] = `${lines[1]} ${current}`.slice(0, 26) + "…";
  }
  lines.forEach((line, idx) => {
    ctx.fillText(line, 28, 272 + idx * 32);
  });

  ctx.fillStyle = "#94949c";
  ctx.font = `500 18px ${displayFont}`;
  ctx.fillText(`CIT ACM · ${chapter.academicYear}`, 28, h - 52);
}

/** High-DPI local canvas plaque engraving for a Sanctuary monolith. */
export function createPlaqueTexture(chapter: ChronicleYearChapter): {
  texture: THREE.CanvasTexture;
  redraw: (active: boolean) => void;
  dispose: () => void;
} {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 420;
  let lastActive = false;

  drawPlaqueToCanvas(canvas, chapter, false);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  if (typeof document !== "undefined" && document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      drawPlaqueToCanvas(canvas, chapter, lastActive);
      texture.needsUpdate = true;
    });
  }

  return {
    texture,
    redraw: (active: boolean) => {
      if (active === lastActive) return;
      lastActive = active;
      drawPlaqueToCanvas(canvas, chapter, active);
      texture.needsUpdate = true;
    },
    dispose: () => texture.dispose(),
  };
}

/** Carved architectural header lintel above the Sanctuary Chronicle arch. */
export function createSanctuaryHeaderTexture(spanLabel: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 192;

  const paint = () => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const displayFont = getFontFamily("display");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(8, 8, 8, 0.88)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#3f3f46";
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.fillStyle = "#ff981a";
    ctx.font = `600 22px ${displayFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("COIMBATORE INSTITUTE OF TECHNOLOGY · ACM GROUP 65644", 512, 58);

    ctx.fillStyle = "#f5f5f5";
    ctx.font = `700 50px ${displayFont}`;
    ctx.fillText(`SANCTUM CHRONICLE · ${spanLabel}`, 512, 122);
  };

  paint();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  if (typeof document !== "undefined" && document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      paint();
      texture.needsUpdate = true;
    });
  }

  return texture;
}
