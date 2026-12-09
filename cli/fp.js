#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const os = require("os");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const STATE_PATH = path.join(os.homedir(), ".first-principles.json");

function loadCatalog() {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const extract = (name) => {
    const m = html.match(new RegExp(`const ${name}\\s*=\\s*(\\[[\\s\\S]*?\\]);`));
    return m ? vm.runInNewContext(m[1]) : [];
  };
  const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
  const sheets = {
    hybrid: extract("HYBRID_SECTIONS"),
    neetcode: extract("NEETCODE_SECTIONS"),
    a2z: extract("A2Z_SECTIONS"),
    sd: extract("SD_SECTIONS"),
  };
  const all = new Map();
  for (const [sheetName, secs] of Object.entries(sheets)) {
    for (const sec of secs) {
      for (const p of sec.problems || []) {
        const slug = slugify(p[0]);
        if (!all.has(slug)) {
          all.set(slug, { slug, name: p[0], diff: p[1], algo: p[2], hint: p[3], sheet: sheetName, section: sec.short });
        }
      }
    }
  }
  return { sheets, problems: [...all.values()], slugify };
}

function loadState() {
  try {
    const d = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
    return { done: {}, brute: {}, rev: {}, notes: {}, dailyDone: {}, activity: {}, lcUser: "", gistToken: "", gistId: "", ...d };
  } catch {
    return { done: {}, brute: {}, rev: {}, notes: {}, dailyDone: {}, activity: {}, lcUser: "", gistToken: "", gistId: "" };
  }
}

function saveState(st) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(st, null, 2) + "\n");
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function calcStreak(activity) {
  let s = 0;
  const d = new Date();
  const t = todayStr();
  if (!activity[t]) d.setDate(d.getDate() - 1);
  while (true) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if ((activity[k] || 0) > 0) { s++; d.setDate(d.getDate() - 1); }
    else break;
  }
  return s;
}

function findMatches(problems, q) {
  const ql = q.toLowerCase();
  const exact = problems.filter(p => p.slug === ql || p.name.toLowerCase() === ql);
  if (exact.length) return exact;
  return problems.filter(p => p.slug.includes(ql) || p.name.toLowerCase().includes(ql));
}

async function cmdDaily() {
  const urls = [
    "https://alfa-leetcode-api.onrender.com/daily",
    "https://leetcode-api-faisalshohag.vercel.app/daily",
    "https://leetscan.vercel.app/daily"
  ];
  for (const u of urls) {
    try {
      const r = await fetch(u);
      if (!r.ok) continue;
      const d = await r.json();
      const title = d?.questionTitle || d?.title || d?.question?.title;
      const slug = d?.titleSlug || d?.slug || d?.question?.titleSlug;
      const diff = d?.difficulty || d?.question?.difficulty || "";
      if (title && slug) {
        console.log(`Today's LeetCode Daily: ${title} [${diff}]`);
        console.log(`https://leetcode.com/problems/${slug}/`);
        return;
      }
    } catch {}
  }
  console.log("Could not reach LeetCode Daily API right now. Open: https://leetcode.com/problemset/");
}

async function cmdSync(tokenArg) {
  const st = loadState();
  if (tokenArg) { st.gistToken = tokenArg; saveState(st); }
  if (!st.gistToken) {
    console.log("No GitHub Gist token set. Run: fp sync <github_pat_with_gist_scope>");
    process.exit(1);
  }
  const headers = { Authorization: `Bearer ${st.gistToken}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" };
  if (!st.gistId) {
    const lr = await fetch("https://api.github.com/gists?per_page=100", { headers });
    if (lr.ok) {
      const list = await lr.json();
      const m = list.find(g => g.files?.["dsa-progress.json"]) || list.find(g => g.description === "DSA Tracker Progress Backup");
      if (m) st.gistId = m.id;
    }
  }
  if (st.gistId) {
    const pr = await fetch(`https://api.github.com/gists/${st.gistId}`, { headers });
    if (pr.ok) {
      const g = await pr.json();
      const raw = g.files?.["dsa-progress.json"]?.content;
      if (raw) {
        const p = JSON.parse(raw);
        st.done = { ...(p.done || {}), ...st.done };
        st.brute = { ...(p.brute || {}), ...st.brute };
        st.rev = { ...(p.rev || {}), ...st.rev };
        st.notes = { ...(p.notes || {}), ...st.notes };
        st.dailyDone = { ...(p.dailyDone || {}), ...st.dailyDone };
        st.activity = { ...(p.activity || {}), ...st.activity };
      }
    }
  }
  const body = JSON.stringify({
    description: "DSA Tracker Progress Backup",
    public: false,
    files: {
      "dsa-progress.json": {
        content: JSON.stringify({ done: st.done, brute: st.brute, rev: st.rev, notes: st.notes, dailyDone: st.dailyDone, activity: st.activity, lcUser: st.lcUser }, null, 2)
      }
    }
  });
  const res = await fetch(st.gistId ? `https://api.github.com/gists/${st.gistId}` : "https://api.github.com/gists", {
    method: st.gistId ? "PATCH" : "POST",
    headers,
    body
  });
  if (!res.ok) { console.error(`Sync failed (${res.status})`); process.exit(1); }
  const out = await res.json();
  st.gistId = out.id;
  saveState(st);
  console.log(`Synced with GitHub Gist (${st.gistId}). Optimal: ${Object.keys(st.done).length}, Brute: ${Object.keys(st.brute).length}`);
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = (args[0] || "help").toLowerCase();
  const { sheets, problems } = loadCatalog();
  const st = loadState();

  if (cmd === "stats" || cmd === "status") {
    const dsaProbs = problems.filter(p => p.sheet !== "sd");
    const optCnt = dsaProbs.filter(p => st.done[p.slug]).length;
    const bruteCnt = dsaProbs.filter(p => st.brute[p.slug] && !st.done[p.slug]).length;
    console.log("First Principles CLI");
    console.log(`Optimal: ${optCnt}/${dsaProbs.length} | Brute-only: ${bruteCnt} | Notes: ${Object.keys(st.notes).length} | Streak: ${calcStreak(st.activity)}d`);
    for (const [name, secs] of Object.entries(sheets)) {
      const seen = new Set();
      let tot = 0, d = 0, b = 0;
      for (const s of secs) for (const p of s.problems) {
        const sl = p[0].toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
        if (seen.has(sl)) continue;
        seen.add(sl); tot++;
        if (st.done[sl]) d++;
        else if (st.brute[sl]) b++;
      }
      console.log(`  ${name.padEnd(10)} ${String(d).padStart(3)}/${tot} optimal${b ? ` (${b} brute)` : ""}`);
    }
    return;
  }

  if (cmd === "brute") {
    const list = problems.filter(p => st.brute[p.slug] && !st.done[p.slug]);
    if (!list.length) { console.log("No brute-only problems pending optimization."); return; }
    console.log(`Brute-only problems (${list.length}) — ready for optimal pass:`);
    list.forEach(p => console.log(`  [B] ${p.name} (${p.algo}) — hint: ${p.hint}`));
    return;
  }

  if (cmd === "pick" || cmd === "next") {
    const q = args.slice(1).join(" ").toLowerCase();
    let pool = problems.filter(p => p.sheet !== "sd" && !st.done[p.slug]);
    if (q) pool = pool.filter(p => p.algo.toLowerCase().includes(q) || p.section.toLowerCase().includes(q) || p.name.toLowerCase().includes(q));
    if (!pool.length) { console.log("No matching unsolved problems."); return; }
    const p = pool[Math.floor(Math.random() * pool.length)];
    const tag = st.brute[p.slug] ? "[BRUTE -> OPTIMIZE]" : `[${p.diff}]`;
    console.log(`${tag} ${p.name}`);
    console.log(`Pattern: ${p.algo} | Hint: ${p.hint}`);
    console.log(`URL: https://leetcode.com/problems/${p.slug}/`);
    return;
  }

  if (cmd === "done") {
    const isBrute = args.includes("--brute");
    const q = args.slice(1).filter(a => a !== "--brute").join(" ").trim();
    if (!q) { console.log("Usage: fp done <problem-name-or-slug> [--brute]"); return; }
    const matches = findMatches(problems, q);
    if (!matches.length) { console.log(`No problem matching "${q}"`); return; }
    const p = matches[0];
    if (isBrute) {
      st.brute[p.slug] = true;
      delete st.done[p.slug];
      console.log(`Marked [Brute]: ${p.name}`);
    } else {
      st.done[p.slug] = true;
      delete st.brute[p.slug];
      const t = todayStr();
      st.activity[t] = (st.activity[t] || 0) + 1;
      console.log(`Marked [Optimal]: ${p.name}`);
    }
    saveState(st);
    return;
  }

  if (cmd === "note") {
    const q = args[1];
    const txt = args.slice(2).join(" ").trim();
    if (!q) { console.log('Usage: fp note <slug-or-name> ["approach note"]'); return; }
    const matches = findMatches(problems, q);
    if (!matches.length) { console.log(`No problem matching "${q}"`); return; }
    const p = matches[0];
    if (!txt) {
      console.log(st.notes[p.slug] ? `Note (${p.name}): ${st.notes[p.slug]}` : `No note yet for ${p.name}.`);
      return;
    }
    st.notes[p.slug] = txt;
    saveState(st);
    console.log(`Saved note for ${p.name}.`);
    return;
  }

  if (cmd === "daily") { await cmdDaily(); return; }
  if (cmd === "sync") { await cmdSync(args[1]); return; }

  console.log(`first-principles-cli (fp)
Usage:
  fp stats                     Show Optimal / Brute counts & streak
  fp pick [pattern]            Pick a random unsolved problem (e.g. fp pick kadane)
  fp brute                     List Brute-only problems waiting for Optimal pass
  fp done <query> [--brute]    Mark problem Optimal (or Brute with --brute)
  fp note <query> ["text"]     Read or save your approach note
  fp daily                     Fetch today's LeetCode Daily Challenge
  fp sync [github_token]       Sync progress & notes with GitHub Gist`);
}

main().catch(e => { console.error(e.message); process.exit(1); });
