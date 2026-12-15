# Vice Drift 86

Open-world Three.js synthwave driving game built across **593 local RAMDeck Auto-Build steps** (`3,841,378` local tokens, **`$0.00` cloud API cost**).

- **Play Live in Your Browser:** https://trademav.github.io/vice-drift-86/
- **Watch the 73-Second Build Walkthrough (`@ramdecklabs`):** https://youtu.be/RPWrpYS4OGo
- **Read the Full Token & Savings Breakdown:** https://ramdeck.com/ramdeck-built-3d-game-locally-3-84m-tokens-zero-api/

---

## Controls

| Key | Action |
| :--- | :--- |
| `W` / `A` / `S` / `D` | Drive / Steer / Brake |
| `Shift` | Nitro Boost |
| `Space` | Handbrake Drift |
| `E` | Exit / Enter Nearest Car (Carjack) |
| `R` | Cycle 4 Synthwave WebAudio Radio Stations |
| `M` | Start / Advance 5-Gate Ocean Drive Race |
| `N` | Toggle Dusk / Midnight Lighting |
| `H` | Trigger Police Heat (or clear wanted stars at `PAY N SPRAY`) |

---

## Run Locally or Verify

```bash
python3 -m http.server 8080
# Open http://localhost:8080/
```

Run structural smoke tests (`Node.js`):

```bash
node smoke.test.mjs
```

---

## Token & Cloud-Cost Savings Ledger (`M1`–`M12`)

Every code edit and verification pass ran locally on a **20.7 GB Qwen 3.5 coding model** inside an **83 GB home hardware pool** (`RAMDeck` keeping the primary coding laptop free via the browser Dashboard). See [BUILD_BREADCRUMBS.md](BUILD_BREADCRUMBS.md) for the full chronological build log.

| Checkpoint | Sessions | Steps | Cumulative Local Tokens | Local API Cost | Est. Cloud Cost Avoided (`$3/$15`–`$5/$25` per 1M) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`M1`–`M2` v3.1** (Skyline, Hero Car & Dusk Look-Dev) | 30 | 258 | 1,796,051 (`1.80M`) | **`$0.00`** | `~$6.48–$10.79` |
| **`M3`–`M6`** (Traffic, Police, Radar, Radio & Ramps) | 49 | 388 | 2,680,363 (`2.68M`) | **`$0.00`** | `~$9.64–$16.06` |
| **`M7`–`M10`** (Open World, Physics, Start Card & Night Cycle) | 59 | 460 | 3,095,723 (`3.10M`) | **`$0.00`** | `~$11.09–$18.49` |
| **`M11`** (30 Stylized `.glb` Models & Bloom Polish) | 72 | 566 | 3,715,529 (`3.72M`) | **`$0.00`** | `~$13.22–$22.04` |
| **`M12` Final** (Cross-Street Traffic, Siren SFX & Glowing Lamps) | **76** | **593** | **3,841,378 (`3.84M`)** | **`$0.00`** | **`~$13.65–$22.76`** |

---

## Fork & Keep Building Locally With RAMDeck

1. Fork or clone this repository into your workspace folder.
2. Open **RAMDeck** (`https://ramdeck.com/start/`) and connect your computers with zero terminal setup, or grab the [VS Code Marketplace extension](https://ramdeck.com/downloads/).
3. Point Auto-Build or Cursor, Cline, Continue, or Open WebUI at your Hub's local endpoint and add new missions, vehicles, weather, or multiplayer physics for **$0.00/token**.

- **Reserve RAMDeck Hardware Hub (134% Funded on Indiegogo · ships in January + Free Unplug-and-Walk Node USB):** https://ramdeck.com/buy/

— The TradeMAV Team
