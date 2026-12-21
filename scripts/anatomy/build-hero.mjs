// Abstract industrial process skid for the homepage hero:
// clean, sculptural, solid forms with intentional framing —
// a large reagent/CIP tank on twin plinths, a sleek control cabinet tucked beside it,
// a heavy centrifugal pump unit, a compact vertical dampener with gauge,
// and three long horizontal membrane housings cleanly bleeding off the right edge.
import { scene } from './line-scene.mjs';
import { boxCorners } from './iso-kit.mjs';

const s = scene(
  boxCorners({ x: -162, y: -66, w: 320, d: 158, r: 0 }, 0, 158),
  'Абстрактная схема технологического узла: ёмкость, шкаф управления, насосный агрегат и мембранные модули на общей раме.'
);
const { box, revolve, feet } = s;

// Smooth cylinder (revolvedMesh emits only rim circles + silhouette tangent lines).
function cyl(x, y, z, r, h, axis = 'z', seg = 36) {
  revolve(x, y, z, [[0, 0], [r, 0], [r, h], [0, h]], { axis, segments: seg });
}

// Large flat-top process tank with a clean bevelled shoulder.
function tank(x, y, z, r, h) {
  revolve(x, y, z, [[0, 0], [r, 0], [r, h - 6], [r - 5, h], [0, h]], {
    axis: 'z',
    segments: 40,
  });
}

// Flanged collar along an axis.
function flange(x, y, z, r, thick = 3.2, axis = 'z') {
  cyl(x, y, z, r, thick, axis, 28);
}

// --- 1. Clean heavy skid base on 4 corner feet (uninterrupted front beam diagonal) ---
feet(-148, -56, 296, 134);
for (const y of [-56, 70]) box(-148, y, 296, 8, 12, 11);
for (const x of [-148, -14, 140]) box(x, -48, 8, 118, 12, 11);

// --- 2. Main process tank (back-left — calm, sculptural hero volume) ---
const tx = -82, ty = -14, tr = 38;
for (const dx of [-25, 15]) {
  box(tx + dx, ty - 27, 10, 54, 23, 13);
}
tank(tx, ty, 36, tr, 104);
// Clean top hatch + flanged nozzle sitting flush inside the tank roof with generous margin
cyl(tx - 10, ty + 6, 140, 10.2, 4.2, 'z', 32);
cyl(tx + 11, ty - 2, 140, 5.2, 7.2, 'z', 24);
flange(tx + 11, ty - 2, 147.2, 8.2, 3.0, 'z');

// --- 3. Tall clean control cabinet (spaced cleanly from tank silhouette — zero tangent collision) ---
box(-14, -48, 60, 44, 23, 114);
box(-8, -4, 48, 2.5, 31, 96);
box(0, -1.5, 22, 1.5, 100, 15);

// --- 4. Heavy centrifugal pump unit (front-left — solid, legible focal piece) ---
box(-136, 30, 68, 36, 23, 6);
cyl(-130, 48, 43, 13, 30, 'x', 32);
cyl(-100, 48, 43, 7.5, 9, 'x', 24);
cyl(-91, 48, 43, 17, 13, 'x', 32);
cyl(-84.5, 48, 60, 5.2, 12, 'z', 24);
flange(-84.5, 48, 72, 8.6, 3, 'z');
cyl(-84.5, 24, 43, 5.0, 9.0, 'y', 24);

// --- 5. Compact vertical dampener column with top pressure gauge (mid-left) ---
cyl(-50, 48, 23, 10, 46, 'z', 28);
flange(-50, 48, 69, 12.5, 3.5, 'z');
cyl(-50, 48, 72.5, 2.4, 6.5, 'z', 16);
cyl(-50, 45.8, 87, 8.0, 4.4, 'y', 28);
cyl(-79.5, 48, 66, 4.0, 19.5, 'x', 20);
cyl(-40, 48, 66, 4.0, 7.0, 'x', 20);

// --- 6. Three long horizontal membrane housings (bleed cleanly into right/bottom edge) ---
// Saddle chocks positioned well inside (x=14) and far right (x=98) so neither is awkwardly half-clipped
for (const sx of [14, 110]) {
  box(sx, 40, 9, 16, 23, 10);   // skid (23) -> bottom cylinder (33)
  box(sx, 40, 9, 16, 55, 6);    // bottom (55) -> middle cylinder (61)
  box(sx, 40, 9, 16, 83, 6);    // middle (83) -> top cylinder (89)
}
for (const mz of [44, 72, 100]) {
  cyl(-18, 48, mz, 11, 146, 'x', 32);
  flange(-21.2, 48, mz, 13.2, 3.2, 'x');
  flange(128, 48, mz, 13.2, 3.2, 'x');
}
// Vertical inlet header + flush branches
cyl(-30, 48, 36, 4.4, 72, 'z', 20);
flange(-30, 48, 108, 7.0, 2.8, 'z');
for (const mz of [44, 72, 100]) {
  cyl(-25.8, 48, mz, 3.8, 4.6, 'x', 20);
}

s.finish('hero-equipment', 'src/assets/hero-equipment-schematic.svg', {
  ink: '#ffffff',
  color: false,
  fit: true,
  // Front-left viewer-height key light (from the copy side, slightly above midline, shining toward the right/back)
  relief: { light: [-0.52, 0.80, 0.30], thresholds: [0.30, 0.56], depthFloor: 0.88 },
  ikeaWeights: { outer: 3.6, inner: 2.0, outerMinTone: 0.38 },
});
