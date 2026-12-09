<div align="center">

<img src="docs/assets/hero.jpg" alt="First Principles — DSA, System Design & Backend Handbook" width="100%" />

# First Principles

**A calm, local-first engineering prep workspace — DSA, System Design, 31 Interactive Backend Chapters, and a Terminal CLI.**

[![Live Site](https://img.shields.io/badge/Live_Site-GitHub_Pages-2a7a3d?style=for-the-badge)](https://sarangrao20.github.io/first-principles/)
[![CLI](https://img.shields.io/badge/CLI-first--principles--cli-1d1b18?style=for-the-badge)](#terminal-cli-fp)
[![License](https://img.shields.io/badge/Open_Source-Static_%26_Zero_Login-6f6961?style=for-the-badge)](https://github.com/SarangRao20/first-principles)

</div>

---

## Walkthrough

<div align="center">
  <img src="docs/assets/demo.gif" alt="First Principles Interactive Demo" width="92%" />
</div>

---

## Why I Built This

Interview prep usually fractures into 20 open tabs: a DSA sheet in one window, Python templates in another, backend articles you read once and forget, and nowhere to keep your own approaches.

**First Principles** puts everything into one distraction-free workspace with **zero backend, zero login, and zero bloat** — running statically on GitHub Pages with optional single-Gist cloud sync and a companion terminal CLI.

---

## Visual Tour

| DSA Tracker (Brute vs Optimal, Python Intuition, Notes) | System Design (LLD/HLD + House-to-City Scale Lab) |
| :---: | :---: |
| <img src="docs/assets/dsa-dark.png" alt="DSA Tracker Dark Mode" width="100%" /> | <img src="docs/assets/sd-dark.png" alt="System Design Roadmap" width="100%" /> |

| 31 Interactive Backend Chapters (Hinglish ↔ English + SVG Flows) |
| :---: |
| <img src="docs/assets/backend-http.png" alt="Interactive Backend HTTP Chapter" width="88%" /> |

---

## Core Features

### 1. DSA Tracker (`index.html`)
- **Curated Sheets:** Hybrid 181, NeetCode 150, Striver A2Z, and a **By Algorithm** view.
- **Brute Force vs. Optimal Tracking:** Mark problems with **`B` (Brute)** when you have a working naive solution, then level up to **Optimal** later — daily streak credits `+1` once per problem without double-counting.
- **Inline Pattern Intuition & Python Templates:** Collapsible cards (*When to spot*, *Core intuition*, *Time/Space* complexity, copyable Python) inside each panel.
- **Inline Approach Notes:** Your saved approach notes render directly under the problem title so you remember *why* it worked without opening a modal.
- **LeetCode Daily & Profile Sync:** Displays today's LeetCode Daily Challenge, auto-marks it from recent Accepted submissions when your username is linked, and counts toward your monthly activity heatmap.

### 2. 31 Interactive Backend Chapters + Incident Lab (`backend/`)
- Covers HTTP internals, CORS, routing, Postgres internals, caching, queues, consensus, scaling, observability, security, and **Chapter 31: Why Is Prod Down? (Interactive Incident Lab)**.
- **Live Animated SVG Flows:** Watch request/response packets move across clients, caches, queues, and databases.
- **1-Click Hinglish ↔ English Toggle:** Switches prose, callouts, interactive widgets, and diagram labels seamlessly.

### 3. System Design Roadmap & Scale Lab
- Structured **SOLID & Design Patterns**, **LLD Machine Coding**, **HLD Building Blocks**, and **Top 10 HLD Systems** with per-topic approach notes.
- **From One House to a Whole City (`Scale & Latency Lab`):** Physical-analogy animated SVG where toggling **Front Shelf (Redis)**, **Helper House (Replicas)**, and **3 Branches (Sharding)** relieves an overloaded house under Rush Hour traffic.

---

## Architecture & Single-Gist Cloud Sync

No custom REST API or database is needed. Both the **Web App** and **`fp` CLI** sync directly with **one Private GitHub Gist** (`dsa-progress.json`):

```mermaid
flowchart LR
  Web["Web App (GitHub Pages)<br/>localStorage"] <-->|"Single Private Gist<br/>dsa-progress.json<br/>(no-store + mutex lock)"| Gist["GitHub Gist API<br/>(Only 'gist' scope PAT)"]
  CLI["fp CLI (~/.first-principles.json)"] <-->|"fp sync"| Gist
  Agent["AI Coding Agent<br/>(--agent / --json)"] -.->|"Read-Only (READONLY_LOCK)"| CLI
```

1. Create a GitHub Personal Access Token with **only the `gist` scope**.
2. Click **Cloud Sync (Gist)** in the web sidebar and paste the token.
3. Run `fp sync <token>` in your terminal — both stay synced to the exact same Gist.

---

## Terminal CLI (`fp`)

Live in the terminal? Use `first-principles-cli` (`fp`) alongside Neovim/VS Code without touching a browser.

### Install

```bash
# Option A: Already cloned locally
cd ~/dsa-tracker
npm link

# Option B: Install directly from GitHub
npm install -g git+https://github.com/SarangRao20/first-principles.git
```

### Commands

| Command | What it does |
| --- | --- |
| `fp stats` | Show Optimal / Brute-only DSA counts, Backend chapters read, notes & streak |
| `fp pick [pattern] [--blind]` | Pick a random unsolved problem (optionally hide hints with `--blind`) |
| `fp show <query> [--blind]` | Fetch & render the LeetCode question statement + your saved note |
| `fp brute` | List all Brute-only problems waiting for an Optimal pass |
| `fp done <query> [--brute]` | Mark Optimal (`+1` streak) or Brute (`+1` streak, no double count on upgrade) |
| `fp note <query> ["text"]` | Read or save your approach note for any DSA, SD, or Backend item |
| `fp sd [section]` | Browse System Design sections and your saved SD notes |
| `fp backend [ch] [--en\|--hi]` | List all 31 Backend chapters or read a clean terminal digest + note |
| `fp daily` | Fetch today's LeetCode Daily Challenge |
| `fp sync [github_token]` | Pull & push progress, notes, and streaks with your single Private Gist |

### Example Output

```text
$ fp stats
First Principles CLI
DSA Optimal: 14/293 | Brute-only: 3 | Backend: 7/32 | Notes: 9 | Streak: 5d
  hybrid      14/181 optimal (3 brute)
  neetcode    11/150 optimal
  a2z         12/237 optimal
  sd           2/28 optimal

$ fp pick dijkstra
[Medium] Cheapest Flights Within K Stops
Pattern: Dijkstra / Shortest Path | Hint: Bellman-Ford / BFS
URL: https://leetcode.com/problems/cheapest-flights-within-k-stops/
```

### Agent-Safe Read-Only Mode

Let AI coding agents read questions, chapter digests, and notes (`--json`) **without** being able to fake progress or overwrite your personal notes:

```bash
fp lock                     # Enable persistent READONLY_LOCK
fp show two-sum --json      # Agents can read question + your note
fp done two-sum --agent     # Blocked: READONLY_LOCK (exit 1)
fp unlock                   # Unlock manually when you want to edit
```

---

## Run Locally

```bash
git clone https://github.com/SarangRao20/first-principles.git
cd first-principles
python3 -m http.server 8000
```

If you edit SVG diagram scripts under `backend/tools/diag/`, regenerate embedded diagrams with:

```bash
cd backend
python3 tools/diagrams.py
```

---

## Credits

Huge credit to the creators whose work shaped the curriculum and problem sets:
- **Sriniously** — for the Backend Engineering from First Principles series
- **takeUforward (Striver)** — for the Striver A2Z DSA sheet
- **NeetCode** — for NeetCode 150

---

## Connect

Built by **Sarang Rao** — [X (@SarangRao20)](https://x.com/SarangRao20) · [GitHub (@SarangRao20)](https://github.com/SarangRao20)
