# rubiks-cube-solver

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/wangminhei/rubiks-cube-solver/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/wangminhei/rubiks-cube-solver/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

A 24-symmetry accelerated two-phase Rubik's Cube solver for the **make.fun** competition (`rubiks-cube-solver-01-run-20261129`).

---

## 🏆 Competition Details
- **Competition:** `rubiks-cube-solver-01-run-20261129` ("Build the best Rubik's Cube solver, 29 November 2026")
- **Platform:** [make.fun](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
- **Reward Pool:** $175 USDC on Solana (Top 50 winners)
- **Deadline:** 2026-12-02T12:00:00.000Z

---

## 🧠 Algorithmic Innovations
1. **Octahedral Symmetry Invariant Search:**
   - Evaluates the cube across all 24 physical 3D rotations in $SO(3)$.
   - Explores alternative $G_1$ subgroup transitions along U-D, L-R, and F-B axes, finding significantly shorter Phase 1 solutions that match the scramble orientation.
2. **Deterministic Search Budgeting:**
   - Uses strict node-count search limits (`nodes: 250000`) rather than wall clock time to guarantee 100% deterministic, byte-for-byte reproducible outputs across multiple runs.
3. **Performance & Score:**
   - Baseline score: ~564,967 (21.8 moves average).
   - 24-Symmetry solver score: **648,970** (19.8 moves average, beating baseline by +84,003 points).
   - Execution time: ~4-7 seconds across all 10 instances (well within the 60s container limit).

---

## 📜 License
MIT License (see [LICENSE](./LICENSE)). Derived from make.fun two-phase 1.0.0 and cubejs 1.3.2 (see [NOTICE](./NOTICE)).
