import { Hazeglow, parseConfig } from "hazeglow";

// The gradient the user designed at hazeglow.dev/generator. Keep the values as given.
const config = parseConfig({
  version: 1,
  seed: 455105526,
  shape: "ring",
  center: [0.464, 0.405],
  size: [0.633, 0.8],
  roundness: 0.515,
  softness: 0.627,
  rotation: 0,
  rampDirection: 0.715,
  angle: 101,
  warp: 0.378,
  warpScale: 1.268,
  palette: ["#1d2c44", "#5b6f8a", "#a9a39c", "#f58220", "#ea4f08"],
  background: "#000000",
  mesh: [],
  grain: 0.306,
  motion: "drift",
  speed: 1,
  loop: 0,
  hover: 0,
  hoverMode: "pull",
  effect: "none",
  effectSize: 8,
  effectAmount: 0.5,
});

/** Fixed, animated page background. The solid colour shows until the canvas draws, or without WebGL2. */
export function Backdrop() {
  return (
    <div
      aria-hidden
      data-testid="backdrop"
      className="fixed inset-0 -z-10 bg-backdrop print:hidden"
    >
      <Hazeglow config={config} />
    </div>
  );
}
