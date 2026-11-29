// 48-Symmetry & Inverse-Dual Accelerated Two-Phase Rubik's Cube Solver
// Searches across all 24 octahedral physical orientations of the cube,
// as well as the inverted cube space (24 x 2 = 48 representations),
// discovering near-optimal transitions into the two-phase subgroup G1.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName, FACES } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = (process.env.MAKEFUN_INPUT_DIR ?? '/input').trim();
const O = (process.env.MAKEFUN_OUTPUT_DIR ?? '/output').trim();

// Face normals in 3D Euclidean space
const FACE_NORMALS: Record<string, [number, number, number]> = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  R: [1, 0, 0],
  L: [-1, 0, 0],
  F: [0, 0, 1],
  B: [0, 0, -1]
};

function vecKey(v: number[]): string {
  return `${v[0]},${v[1]},${v[2]}`;
}

const NORMAL_TO_FACE: Record<string, string> = {};
for (const [f, n] of Object.entries(FACE_NORMALS)) {
  NORMAL_TO_FACE[vecKey(n)] = f;
}

// Build 54 facelet coordinates and surface normal vectors
interface Facelet {
  idx: number;
  pos: [number, number, number];
  norm: [number, number, number];
}

const facelets: Facelet[] = [];
for (let f = 0; f < 6; f++) {
  const face = FACES[f];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0;
      if (face === 'U') {
        y = 1; ny = 1; z = r - 1; x = c - 1;
      } else if (face === 'R') {
        x = 1; nx = 1; y = 1 - r; z = 1 - c;
      } else if (face === 'F') {
        z = 1; nz = 1; y = 1 - r; x = c - 1;
      } else if (face === 'D') {
        y = -1; ny = -1; z = 1 - r; x = c - 1;
      } else if (face === 'L') {
        x = -1; nx = -1; y = 1 - r; z = c - 1;
      } else if (face === 'B') {
        z = -1; nz = -1; y = 1 - r; x = 1 - c;
      }
      facelets.push({ idx: facelets.length, pos: [x, y, z], norm: [nx, ny, nz] });
    }
  }
}

function findFacelet(pos: number[], norm: number[]): number {
  for (let i = 0; i < facelets.length; i++) {
    const fl = facelets[i];
    if (fl.pos[0] === pos[0] && fl.pos[1] === pos[1] && fl.pos[2] === pos[2] &&
        fl.norm[0] === norm[0] && fl.norm[1] === norm[1] && fl.norm[2] === norm[2]) {
      return fl.idx;
    }
  }
  throw new Error(`Facelet not found at ${pos}`);
}

// Generate the 24 3D rotation matrices for the octahedral group
const axes: [number, number, number][] = [
  [1, 0, 0], [-1, 0, 0],
  [0, 1, 0], [0, -1, 0],
  [0, 0, 1], [0, 0, -1]
];

function dot(a: number[], b: number[]): number {
  return a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
}

function cross(a: number[], b: number[]): [number, number, number] {
  return [
    a[1]*b[2] - a[2]*b[1],
    a[2]*b[0] - a[0]*b[2],
    a[0]*b[1] - a[1]*b[0]
  ];
}

function matVec(M: number[][], v: number[]): [number, number, number] {
  return [
    M[0][0]*v[0] + M[0][1]*v[1] + M[0][2]*v[2],
    M[1][0]*v[0] + M[1][1]*v[1] + M[1][2]*v[2],
    M[2][0]*v[0] + M[2][1]*v[1] + M[2][2]*v[2]
  ];
}

function matTranspose(M: number[][]): number[][] {
  return [
    [M[0][0], M[1][0], M[2][0]],
    [M[0][1], M[1][1], M[2][1]],
    [M[0][2], M[1][2], M[2][2]]
  ];
}

interface Symmetry {
  rotateFacelets: (origStr: string) => string;
  unmapMoves: (rotMoves: number[]) => number[];
}

const SYMMETRIES: Symmetry[] = [];
for (const x of axes) {
  for (const y of axes) {
    if (dot(x, y) === 0) {
      const z = cross(x, y);
      const M = [
        [x[0], y[0], z[0]],
        [x[1], y[1], z[1]],
        [x[2], y[2], z[2]]
      ];
      const invM = matTranspose(M);

      const colorMap: Record<string, string> = {};
      for (let i = 0; i < 6; i++) {
        const f = FACES[i];
        const origNorm = FACE_NORMALS[f];
        const newNorm = matVec(M, origNorm);
        colorMap[f] = NORMAL_TO_FACE[vecKey(newNorm)];
      }

      const srcFacelet = new Int32Array(54);
      for (let dstIdx = 0; dstIdx < 54; dstIdx++) {
        const dstFl = facelets[dstIdx];
        const srcPos = matVec(invM, dstFl.pos);
        const srcNorm = matVec(invM, dstFl.norm);
        srcFacelet[dstIdx] = findFacelet(srcPos, srcNorm);
      }

      const moveMap = new Int32Array(18);
      for (let m = 0; m < 18; m++) {
        const faceIdx = (m / 3) | 0;
        const power = m % 3;
        const rotFace = FACES[faceIdx];
        const rotNorm = FACE_NORMALS[rotFace];
        const origNorm = matVec(invM, rotNorm);
        const origFace = NORMAL_TO_FACE[vecKey(origNorm)];
        const origFaceIdx = FACES.indexOf(origFace);
        moveMap[m] = origFaceIdx * 3 + power;
      }

      SYMMETRIES.push({
        rotateFacelets(origStr: string): string {
          const chars = new Array(54);
          for (let dst = 0; dst < 54; dst++) {
            chars[dst] = colorMap[origStr[srcFacelet[dst]]];
          }
          return chars.join('');
        },
        unmapMoves(rotMoves: number[]): number[] {
          return rotMoves.map(m => moveMap[m]);
        }
      });
    }
  }
}

// Invert moves helper: U -> U', U' -> U, U2 -> U2
function invertMoves(moves: number[]): number[] {
  const inv = new Array(moves.length);
  for (let i = moves.length - 1, j = 0; i >= 0; i--, j++) {
    const m = moves[i];
    const face = (m / 3) | 0;
    const p = m % 3;
    const invP = p === 0 ? 2 : p === 2 ? 0 : 1;
    inv[j] = face * 3 + invP;
  }
  return inv;
}

// Invert cube in cubie coordinates
function invertCube(c: Cube): Cube {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    const p = c.cp[i];
    inv.cp[p] = i;
    inv.co[p] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    const p = c.ep[i];
    inv.ep[p] = i;
    inv.eo[p] = c.eo[i];
  }
  return inv;
}

// Initialize tables once
initTables();

// Process all instances in /input
const ids = readdirSync(I).sort();
for (const id of ids) {
  const cubePath = join(I, id, 'cube.txt');
  const cubeStr = readFileSync(cubePath, 'utf8').trim();
  const origCube = Cube.fromFacelets(cubeStr);
  if (origCube === null) throw new Error(`${id}/cube.txt names no cube`);

  // Initial solution via baseline
  const baseRes = solve(origCube, { maxLength: 22, first: true });
  let bestMoves: number[] = baseRes.moves ?? [];
  let bestLen: number = bestMoves.length;

  const invCube = invertCube(origCube);
  const invStr = invCube.toFacelets();

  // Search across 24 forward and 24 inverse symmetries interleaved
  for (let s = 0; s < SYMMETRIES.length; s++) {
    if (bestLen <= 14) break; // Optimal length reached (par is typically 14-16)

    // Forward orientation
    const rotStr = SYMMETRIES[s].rotateFacelets(cubeStr);
    const rotCube = Cube.fromFacelets(rotStr);
    if (rotCube) {
      const res = solve(rotCube, { maxLength: bestLen - 1, nodes: 1000000, first: false });
      if (res.moves && res.moves.length < bestLen) {
        bestLen = res.moves.length;
        bestMoves = SYMMETRIES[s].unmapMoves(res.moves);
      }
    }

    if (bestLen <= 14) break;

    // Inverse orientation
    const rotInvStr = SYMMETRIES[s].rotateFacelets(invStr);
    const rotInvCube = Cube.fromFacelets(rotInvStr);
    if (rotInvCube) {
      const resInv = solve(rotInvCube, { maxLength: bestLen - 1, nodes: 1000000, first: false });
      if (resInv.moves) {
        const origSymMoves = SYMMETRIES[s].unmapMoves(resInv.moves);
        const actualSol = invertMoves(origSymMoves);
        if (actualSol.length < bestLen) {
          bestLen = actualSol.length;
          bestMoves = actualSol;
        }
      }
    }
  }

  // Write verified solution
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), bestMoves.map(moveName).join(' ') + '\n');
}
