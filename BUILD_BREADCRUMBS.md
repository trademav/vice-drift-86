# Vice Drift 86 — Live Build Breadcrumbs (100% Stock RAMDeck Workflow)

Every step below used stock **RAMDeck** (`http://ramdeck.local:8420` Dashboard + built-in Auto-Build API) with **zero custom backend modifications**, **zero manual game code edits** and our primary coding Mac excluded from model hosting so the workstation stayed responsive while coding.

## Prerequisites & Stack
- **Offline 3D Engine:** Three.js r170 + post-processing bloom (`EffectComposer`, `RenderPass`, `UnrealBloomPass`) bundled locally in `vendor/`
- **Cluster Setup (Dashboard Controls):**
  - Primary Hub at `http://ramdeck.local:8420`
  - Primary coding laptop toggled **Off** in Cluster settings so zero model shards load on it
  - Spare Windows NVIDIA RTX 3060 desktop + Windows AMD Radeon Vulkan desktop pooled across the local network
- **Verification Harness:** Syntax check (`node smoke.test.mjs`), local vendor import check, lighting guards, visual-craft geometry checks and headless Chrome DevTools `1920x1080` visual verification (`0` console errors, `0` page exceptions)

---

## Chronological Log & Model Pivots

### 1. Baseline & Early Shortcut Discovery (`Qwen3-Coder-30B-A3B`)
- **What we did:** Ran RAMDeck Auto-Build (`M1`) on the spare RTX desktop (`Qwen3-Coder-30B-A3B-Instruct-Q4_K_M`, 3.3B active parameters).
- **What happened:** Built the 5-file starter (`index.html`, `style.css`, `world.js`, `game.js`, `smoke.test.mjs`), yet took visual shortcuts (50 plain grey boxes, overlapping `1000x1000` planes and un-synced `buildingCount`).
- **Takeaway:** Tightening visual checks in the verifier matters, and lightweight 3.3B-active MoE models often cut corners on multi-object 3D scenes.

### 2. Dense 27B Test (`Qwen3.8-27B-UD-Q4_K_M` Pooled Across Both GPUs)
- **What we did:** Pooled dense `Qwen3.8-27B` (`15.33 GB`) across the RTX 3060 + AMD Radeon Vulkan node (`0` CPU spill).
- **Measured telemetry:** `6.26 tok/s` generation, `5.83 tok/s` prefill (too slow for 500-step loops) and `6,144` active context hit context limits on Step 4.

### 3. Re-Test `30B` Pooled With Strict Visual Guards
- **What we did:** Loaded `Qwen3-Coder-30B-A3B` across both desktop GPUs (`21.62 tok/s`, `14,848` context).
- **What happened:** Even with strict instructions, it left overlapping ocean/beach planes untouched and stacked strips at identical heights. Clear signal to upgrade the model.

### 4. Larger Model Fit Check (`Qwen3-Coder-Next-UD-IQ4_XS`, `38.43 GB`)
- **Finding:** Weights parsed cleanly, yet failed during high-context allocation on shared AMD memory. Pivoted immediately to a quantization that fits comfortably with high throughput.

### 5. Winning Model Choice (`Qwen3.5-35B-A3B-Q4_K_S`, `20.67 GB`)
- **What we did:** Loaded `Qwen3.5-35B-A3B-Q4_K_S.gguf` across both desktop GPUs (`19.04 tok/s` generation), separating beach (`x=138..172`) and ocean (`x=172..672`), building 50 road-avoiding Art Deco skyscrapers, moving the sunset inside the sky dome and clamping streets at the seawall (`x=136`).

### 6–7. One-Click Node Assignment & `Local NVMe` Speed Boost
- **Why we swapped in the Dashboard:** Assigning the Windows RTX 3060 PC directly with `Local NVMe` mode unlocked:
  - Load time: **`10.84s`**
  - Prompt prefill: **`21.45 tok/s` cold -> `50.35 tok/s` warm**
  - Generation: **`18.50 tok/s` cold -> `21.11 tok/s` warm**
- **Practical DIY lesson:** Use pooled multi-node memory when a model exceeds any single machine's memory ceiling, and click into single-PC acceleration when a hybrid MoE fits cleanly in local RAM + VRAM.

### 8. Milestone `M1` Complete + Visual Critique Polish
- Wired `buildingCount` (`50`), Ocean Drive spawn `(120, 0.35, 35)`, real-clock movement delta, 40 curved palms with radial 9-frond canopies and glowing `+X` `OCEAN VIEW` / `PAY N SPRAY` signage.

### 9–10. Milestone `M2` Sculpted Supercar & Look-Dev Overhaul (`v1` -> `v3.1`)
- Fixed floating roofs, reversed heading orientation, wheel alignment, inverse trunk cone tapers, sunset `PMREMGenerator` environment reflections, `512x512` Art Deco skyscraper textures, striped retro sunset sphere, `AdditiveBlending` shoreline shimmer and wet slate asphalt.
- **Cumulative Telemetry Through `M2` v3.1:** `258` steps, `1,796,051` tokens (`1.80M`), **`$0.00` local API cost**.

### 11–14. Milestones `M3`–`M6`: Traffic, Vice PD, Radar, Radio & Stunt Ramps
- **`traffic.js` (`M3`):** 10 cruising NPC sedans/cars, 14 sidewalk pedestrians and `KeyE` vehicle exit/carjacking.
- **`police.js` (`M4`):** 3 pursuing Vice PD interceptors with alternating `8 Hz` red/blue lightbars, hovering police chopper searchlight cone at 3+ stars and `PAY N SPRAY` wanted clearing.
- **`hud_audio.js` (`M5`):** Centered `176x176` circular Vice Radar, 3D glowing mission pillar and 4-station `KeyR` WebAudio synthwave radio (`FLASH FM 86.4`, `WAVE 103 SYNTH`, `FEVER 105 FUNK`, `V-ROCK DRIVE`).
- **`stunts.js` (`M6`):** 4 angled neon stunt ramps across Ocean Drive and Vice Beach, airborne gravity physics, `Shift` twin nitro exhausts and live cash HUD.
- **Cumulative Telemetry Through `M6`:** `388` steps, `2,680,363` tokens (`2.68M`), **`$0.00` local API cost**.

### 15–18. Milestones `M7`–`M10`: Open-World City, Physics, Title Card & Night Cycle
- **`physics.js` (`M8`):** Impact sparks, 60 asphalt drift skidmarks, building AABB collision bounce and city-wide Vice PD pursuit.
- **`M7` / `M9` / `M10`:** Full open-world street bounds, `Space` handbrake drift, 4 procedural WebAudio synthwave melodies, speed-reactive engine synthesis, 5-gate race circuit, neon `VICE DRIFT 86` start card and `KeyN` dusk-to-midnight toggle.
- **Cumulative Telemetry Through `M10`:** `59` sessions, `460` steps, `3,095,723` tokens (`3.10M`), **`$0.00` local API cost**.

### 19–20. Milestones `M11` & `M12`: 30 CC0 `.glb` Assets, Cross-Street Traffic, Sirens & Lamp Bulbs
- **`assets.js` (`M11`):** Replaced programmer-art boxes with `30` public-domain CC0 Kenney `.glb` models and `25` per-kit `Textures/*.png` palettes (`race-future.glb`, sedan/taxi/hatchback/van traffic, `police.glb`, animated characters, Art Deco storefronts, multi-tier skyscrapers, curved palms, retro streetlamps and beach parasols), tuned bloom and crisp `0.24m` golden dashes.
- **`M12` Final Polish:** Added 8 Downtown cross-street vehicles across East-West streets and North-South avenues, procedural WebAudio police siren warble (`660 <-> 880 Hz`) + mission chime, tucked chassis underglow and emissive night streetlamp bulbs.

---

### 21. Final Token Progression & Cloud-API Savings Ledger (`M1`–`M12`)

| Checkpoint | Sessions | Steps | Cumulative Local Tokens (`In + Out`) | Actual Local API Cost | Est. Cloud Cost Avoided (`$3/$15` per 1M) | Est. Cloud Cost Avoided (`$5/$25` per 1M) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`M1`–`M2` v3.1** (Skyline, Hero Car & Dusk Look-Dev) | `30` | `258` | `1,796,051` (`1.80M`) | **`$0.00`** | `~$6.48` | `~$10.79` |
| **`M3`–`M6`** (Traffic, Police, Radar, Radio & Ramps) | `49` | `388` | `2,680,363` (`2.68M`) | **`$0.00`** | `~$9.64` | `~$16.06` |
| **`M7`–`M10`** (Open World, Physics, Start Card & Night Cycle) | `59` | `460` | `3,095,723` (`3.10M`) | **`$0.00`** | `~$11.09` | `~$18.49` |
| **`M11`** (`30` CC0 `.glb` Models + `25` Textures + Bloom Polish) | `72` | `566` | `3,715,529` (`3.72M`) | **`$0.00`** | `~$13.22` | `~$22.04` |
| **`M12` Final** (Downtown Traffic, Siren SFX, Underglow & Lamp Bulbs) | **`76`** | **`593`** | **`3,841,378` (`3.84M`)** | **`$0.00`** | **`~$13.65`** | **`~$22.76`** |

- **Exact Cumulative Breakdown (`M1`–`M12`):** `3,663,823` input tokens + `177,555` output tokens = **`3,841,378` total local tokens** across **`76` Auto-Build sessions** and **`593` edit/verify steps** at **`$0.00` API inference cost**.
- **Projected Ongoing Savings (`10` Comparable Builds / Month):** Avoiding per-token cloud API bills across `10` builds/month saves an estimated **`$136.55` to `$227.58` per month** locally.
- **Narrated Walkthrough (`@ramdecklabs`):** https://youtu.be/RPWrpYS4OGo | **Full Article:** https://ramdeck.com/ramdeck-built-3d-game-locally-3-84m-tokens-zero-api/

— The TradeMAV Team
