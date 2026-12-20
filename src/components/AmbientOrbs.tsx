/**
 * Lightweight zero-blur ambient backdrop using pure CSS radial gradients.
 * Eliminates expensive GPU Gaussian blur passes, will-change VRAM layers,
 * and scroll requestAnimationFrame loops for smooth 60 FPS on 4GB RAM phones.
 */
export function AmbientOrbs() {
  return (
    <div
      className="ambient-backdrop fixed inset-0 pointer-events-none z-0"
      aria-hidden="true"
    />
  );
}
