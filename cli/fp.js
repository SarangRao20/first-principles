#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const os = require("os");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const STATE_PATH = path.join(os.homedir(), ".first-principles.json");
const CACHE_DIR = path.join(os.homedir(), ".first-principles-cache");

function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
}

function loadCatalog() {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const extract = (name) => {
    const m = html.match(new RegExp(`const ${name}\\s*=\\s*(\\[[\\s\\S]*?\\]);`));
    return m ? vm.runInNewContext(m[1]) : [];
  };
  const sheets = {
    hybrid: extract("HYBRID_SECTIONS"),
    neetcode: extract("NEETCODE_SECTIONS"),
    a2z: extract("A2Z_SECTIONS"),
    sd: extract("SD_SECTIONS")
  };

  const all = new Map();
  for (const [sheetName, secs] of Object.entries(sheets)) {
    for (const sec of secs) {
      for (const p of sec.problems || []) {
        const slug = slugify(p[0]);
        if (!all.has(slug)) {
          all.set(slug, {
            kind: sheetName === "sd" ? "sd" : "dsa",
            slug,
            name: p[0],
            diff: p[1],
            algo: p[2],
            hint: p[3],
            url: p[4] || `https://leetcode.com/problems/${slug}/`,
            sheet: sheetName,
            section: sec.short
          });
        }
      }
    }
  }

  let backend = [];
  try {
    const chJs = fs.readFileSync(path.join(ROOT, "backend/chapters.js"), "utf8");
    const ctx = { window: {} };
    vm.runInNewContext(chJs, ctx);
    const list = ctx.window.CHAPTERS || [];
    const files = ctx.window.LESSONS || {};
    backend = list.map(c => ({
      kind: "backend",
      n: c.n,
      slug: c.slug,
      name: `${c.n}. ${c.title}`,
      title: c.title,
      file: files[c.slug] || null
    }));
  } catch {}

  return { sheets, problems: [...all.values()], backend };
}

function loadState() {
  try {
    const d = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
    return {
      done: {}, brute: {}, credited: {}, rev: {}, notes: {}, dailyDone: {}, activity: {},
      lcUser: "", gistToken: "", gistId: "", agentLock: false, ...d
    };
  } catch {
    return {
      done: {}, brute: {}, credited: {}, rev: {}, notes: {}, dailyDone: {}, activity: {},
      lcUser: "", gistToken: "", gistId: "", agentLock: false
    };
  }
}

function saveState(st) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(st, null, 2) + "\n");
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function creditActivity(st, slug) {
  if (!st.credited) st.credited = {};
  if (st.credited[slug]) return;
  const t = todayStr();
  st.credited[slug] = t;
  st.activity[t] = (st.activity[t] || 0) + 1;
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

function stripHtml(html) {
  return String(html || "")
    .replace(/<pre[^>]*>/gi, "\n")
    .replace(/<\/pre>/gi, "\n")
    .replace(/<\/?(p|div|li|br|h[1-6]|tr)[^>]*>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function fetchQuestionStatement(slug) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const cacheFile = path.join(CACHE_DIR, `${slug}.json`);
  if (fs.existsSync(cacheFile)) {
    try { return JSON.parse(fs.readFileSync(cacheFile, "utf8")); } catch {}
  }

  // 1. LeetCode GraphQL
  try {
    const res = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "first-principles-cli" },
      body: JSON.stringify({
        query: "query q($titleSlug: String!) { question(titleSlug: $titleSlug) { title difficulty content topicTags { name } } }",
        variables: { titleSlug: slug }
      })
    });
    if (res.ok) {
      const j = await res.json();
      const q = j?.data?.question;
      if (q && q.content) {
        const out = { title: q.title, difficulty: q.difficulty, tags: (q.topicTags || []).map(t => t.name), text: stripHtml(q.content) };
        fs.writeFileSync(cacheFile, JSON.stringify(out, null, 2));
        return out;
      }
    }
  } catch {}

  // 2. Fallback public API
  try {
    const res = await fetch(`https://alfa-leetcode-api.onrender.com/select?titleSlug=${encodeURIComponent(slug)}`);
    if (res.ok) {
      const d = await res.json();
      if (d && (d.question || d.questionTitle)) {
        const out = {
          title: d.questionTitle || slug,
          difficulty: d.difficulty || "",
          tags: (d.topicTags || []).map(t => t.name || t),
          text: stripHtml(d.question || "")
        };
        fs.writeFileSync(cacheFile, JSON.stringify(out, null, 2));
        return out;
      }
    }
  } catch {}

  return null;
}

function extractBackendDigest(file, lang) {
  if (!file) return null;
  const full = path.join(ROOT, "backend", file);
  if (!fs.existsSync(full)) return null;
  let html = fs.readFileSync(full, "utf8");
  const hideCls = lang === "en" ? "hi" : "en";
  // Remove opposite language spans/paragraphs
  html = html.replace(new RegExp(`<(span|p|div|li|text)[^>]*class=["'][^"']*\\b${hideCls}\\b[^"']*["'][^>]*>[\\s\\S]*?<\\/\\1>`, "gi"), "");
  html = html.replace(/<svg[\s\S]*?<\/svg>/gi, "");
  html = html.replace(/<script[\s\S]*?<\/script>/gi, "");
  html = html.replace(/<style[\s\S]*?<\/style>/gi, "");
  const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1];
  const sum = (html.match(/<p[^>]*class=["'][^"']*summary[^"']*["'][^>]*>([\s\S]*?)<\/p>/i) || [])[1];
  const heads = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map(m => stripHtml(m[1])).filter(Boolean);
  const paras = [...html.matchAll(/<(?:p|div[^>]*class=["'][^"']*gyaan[^"']*["'])[^>]*>([\s\S]*?)<\/(?:p|div)>/gi)]
    .map(m => stripHtml(m[1]))
    .filter(t => t.length > 20)
    .slice(0, 6);
  return {
    title: h1 ? stripHtml(h1) : file,
    summary: sum ? stripHtml(sum) : "",
    sections: heads,
    excerpt: paras
  };
}

function findMatches(items, q) {
  const ql = q.toLowerCase();
  const exact = items.filter(p => p.slug === ql || p.name.toLowerCase() === ql || p.n === ql);
  if (exact.length) return exact;
  return items.filter(p => p.slug.includes(ql) || p.name.toLowerCase().includes(ql));
}

function requireWritable(st, flags) {
  if (flags.agent || process.env.FP_READONLY === "1" || st.agentLock) {
    console.error("READONLY_LOCK: Mutations are disabled in agent/locked mode. Run `fp unlock` directly to edit.");
    process.exit(1);
  }
}

async function cmdDaily(asJson) {
  // 1. Direct LeetCode GraphQL (no CORS in Node CLI)
  try {
    const r = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "first-principles-cli" },
      body: JSON.stringify({
        query: "{ activeDailyCodingChallengeQuestion { date link question { title titleSlug difficulty } } }"
      })
    });
    if (r.ok) {
      const j = await r.json();
      const q = j?.data?.activeDailyCodingChallengeQuestion;
      if (q?.question?.titleSlug) {
        const out = {
          date: q.date,
          title: q.question.title,
          slug: q.question.titleSlug,
          difficulty: q.question.difficulty,
          url: `https://leetcode.com${q.link || `/problems/${q.question.titleSlug}/`}`
        };
        if (asJson) console.log(JSON.stringify(out, null, 2));
        else {
          console.log(`Today's LeetCode Daily (${out.date}): ${out.title} [${out.difficulty}]`);
          console.log(out.url);
        }
        return;
      }
    }
  } catch {}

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
        if (asJson) console.log(JSON.stringify({ title, slug, difficulty: diff, url: `https://leetcode.com/problems/${slug}/` }, null, 2));
        else {
          console.log(`Today's LeetCode Daily: ${title} [${diff}]`);
          console.log(`https://leetcode.com/problems/${slug}/`);
        }
        return;
      }
    } catch {}
  }
  if (asJson) console.log(JSON.stringify({ error: "unavailable", url: "https://leetcode.com/problemset/" }));
  else console.log("Could not reach LeetCode Daily API right now. Open: https://leetcode.com/problemset/");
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
    const lr = await fetch("https://api.github.com/gists?per_page=100", { cache: "no-store", headers });
    if (lr.ok) {
      const list = await lr.json();
      const candidates = list.filter(g => g.files?.["dsa-progress.json"] || g.description === "DSA Tracker Progress Backup");
      let bestId = candidates[0]?.id || null;
      let bestScore = -1;
      for (const c of candidates) {
        const pr = await fetch(`https://api.github.com/gists/${c.id}`, { cache: "no-store", headers });
        if (!pr.ok) continue;
        const gd = await pr.json();
        try {
          const parsed = JSON.parse(gd.files?.["dsa-progress.json"]?.content || "{}");
          const score = Object.keys(parsed.done || {}).length + Object.keys(parsed.brute || {}).length + Object.keys(parsed.notes || {}).length + Object.keys(parsed.activity || {}).length;
          if (score > bestScore) { bestScore = score; bestId = c.id; }
        } catch {}
      }
      if (bestId) st.gistId = bestId;
    }
  }
  if (st.gistId) {
    const pr = await fetch(`https://api.github.com/gists/${st.gistId}`, { cache: "no-store", headers });
    if (pr.ok) {
      const g = await pr.json();
      const raw = g.files?.["dsa-progress.json"]?.content;
      if (raw) {
        const p = JSON.parse(raw);
        st.done = { ...(p.done || {}), ...st.done };
        st.brute = { ...(p.brute || {}), ...st.brute };
        st.credited = { ...(p.credited || {}), ...st.credited };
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
        content: JSON.stringify({
          done: st.done, brute: st.brute, credited: st.credited, rev: st.rev,
          notes: st.notes, dailyDone: st.dailyDone, activity: st.activity, lcUser: st.lcUser
        }, null, 2)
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
  console.log(`Synced with single Private Gist (${st.gistId}). Optimal: ${Object.keys(st.done).length}, Brute: ${Object.keys(st.brute).length}, Notes: ${Object.keys(st.notes).length}`);
}

function printHelp() {
  console.log(`first-principles-cli (fp)

Practice (DSA):
  fp stats [--json]                 Show Optimal / Brute counts, notes & streak
  fp pick [pattern] [--blind]       Random unsolved problem (shows note if any)
  fp show <query> [--blind] [--json] Render LeetCode problem statement + your note
  fp brute [--json]                 List Brute-only problems waiting for Optimal
  fp done <query> [--brute]         Mark Optimal (+1 day) or Brute (+1 day, no double count)
  fp note <query> ["text"]          Read or save your approach note
  fp daily [--json]                 Today's LeetCode Daily Challenge

System Design & Backend:
  fp sd [section] [--json]          Browse System Design roadmap & your SD notes
  fp backend [ch] [--en|--hi]       List 31 Backend chapters or read a chapter digest + note

Cloud Sync & Agent Guardrails:
  fp sync [github_token]            Sync with single Private GitHub Gist (dsa-progress.json)
  fp lock / fp unlock               Toggle READONLY_LOCK to block agent mutations
  --agent / FP_READONLY=1           Enforce read-only mode for AI coding agents`);
}

async function main() {
  const rawArgs = process.argv.slice(2);
  const flags = {
    json: rawArgs.includes("--json"),
    blind: rawArgs.includes("--blind") || rawArgs.includes("--no-hint"),
    brute: rawArgs.includes("--brute"),
    agent: rawArgs.includes("--agent"),
    en: rawArgs.includes("--en"),
    hi: rawArgs.includes("--hi")
  };
  const args = rawArgs.filter(a => !a.startsWith("--"));
  const cmd = (args[0] || "help").toLowerCase();
  const { sheets, problems, backend } = loadCatalog();
  const st = loadState();
  const allItems = [...problems, ...backend];

  if (cmd === "lock") { st.agentLock = true; saveState(st); console.log("READONLY_LOCK enabled. Mutating commands are blocked."); return; }
  if (cmd === "unlock") {
    if (flags.agent || process.env.FP_READONLY === "1") { console.error("READONLY_LOCK: Cannot unlock from agent mode."); process.exit(1); }
    st.agentLock = false; saveState(st); console.log("READONLY_LOCK disabled."); return;
  }

  if (cmd === "stats" || cmd === "status") {
    const dsaProbs = problems.filter(p => p.kind === "dsa");
    const optCnt = dsaProbs.filter(p => st.done[p.slug]).length;
    const bruteCnt = dsaProbs.filter(p => st.brute[p.slug] && !st.done[p.slug]).length;
    const bkCnt = backend.filter(b => st.done[b.slug]).length;
    const summary = {
      optimal: optCnt, totalDsa: dsaProbs.length, bruteOnly: bruteCnt,
      backendRead: bkCnt, totalBackend: backend.length,
      notes: Object.keys(st.notes).length, streak: calcStreak(st.activity),
      agentLock: !!st.agentLock
    };
    if (flags.json) { console.log(JSON.stringify(summary, null, 2)); return; }
    console.log("First Principles CLI");
    console.log(`DSA Optimal: ${optCnt}/${dsaProbs.length} | Brute-only: ${bruteCnt} | Backend: ${bkCnt}/${backend.length} | Notes: ${summary.notes} | Streak: ${summary.streak}d${st.agentLock ? " | [LOCKED]" : ""}`);
    for (const [name, secs] of Object.entries(sheets)) {
      const seen = new Set(); let tot = 0, d = 0, b = 0;
      for (const s of secs) for (const p of s.problems) {
        const sl = slugify(p[0]);
        if (seen.has(sl)) continue;
        seen.add(sl); tot++;
        if (st.done[sl]) d++; else if (st.brute[sl]) b++;
      }
      console.log(`  ${name.padEnd(10)} ${String(d).padStart(3)}/${tot} optimal${b ? ` (${b} brute)` : ""}`);
    }
    if (!st.gistToken && optCnt === 0 && bruteCnt === 0) {
      console.log("\nTip: Terminal CLI doesn't read browser localStorage directly.");
      console.log("Run `fp sync <github_gist_token>` once to pull your web progress & notes.");
    }
    return;
  }

  if (cmd === "brute") {
    const list = problems.filter(p => st.brute[p.slug] && !st.done[p.slug]).map(p => ({ ...p, note: st.notes[p.slug] || "" }));
    if (flags.json) { console.log(JSON.stringify(list, null, 2)); return; }
    if (!list.length) { console.log("No brute-only problems pending optimization."); return; }
    console.log(`Brute-only problems (${list.length}):`);
    list.forEach(p => {
      console.log(`  [B] ${p.name} (${p.algo}) — hint: ${p.hint}`);
      if (p.note) console.log(`      note: ${p.note}`);
    });
    return;
  }

  if (cmd === "pick" || cmd === "next") {
    const q = args.slice(1).join(" ").toLowerCase();
    let pool = problems.filter(p => p.kind === "dsa" && !st.done[p.slug]);
    if (q) pool = pool.filter(p => p.algo.toLowerCase().includes(q) || p.section.toLowerCase().includes(q) || p.name.toLowerCase().includes(q));
    if (!pool.length) { console.log("No matching unsolved problems."); return; }
    const p = pool[Math.floor(Math.random() * pool.length)];
    const out = { ...p, bruteDone: !!st.brute[p.slug], note: flags.blind ? "" : (st.notes[p.slug] || "") };
    if (flags.blind) { delete out.hint; delete out.algo; }
    if (flags.json) { console.log(JSON.stringify(out, null, 2)); return; }
    console.log(`${st.brute[p.slug] ? "[BRUTE -> OPTIMIZE]" : `[${p.diff}]`} ${p.name}`);
    if (!flags.blind) console.log(`Pattern: ${p.algo} | Hint: ${p.hint}`);
    if (!flags.blind && st.notes[p.slug]) console.log(`Note: ${st.notes[p.slug]}`);
    console.log(`URL: ${p.url}`);
    return;
  }

  if (cmd === "show") {
    const q = args.slice(1).join(" ").trim();
    if (!q) { console.log("Usage: fp show <problem-name-or-slug> [--blind] [--json]"); return; }
    const matches = findMatches(problems, q);
    if (!matches.length) { console.log(`No problem matching "${q}"`); return; }
    const p = matches[0];
    const fetched = p.kind === "dsa" ? await fetchQuestionStatement(p.slug) : null;
    const out = {
      name: p.name, slug: p.slug, diff: p.diff, url: p.url,
      status: st.done[p.slug] ? "optimal" : st.brute[p.slug] ? "brute" : "todo",
      pattern: flags.blind ? undefined : p.algo,
      hint: flags.blind ? undefined : p.hint,
      note: flags.blind ? undefined : (st.notes[p.slug] || ""),
      statement: fetched ? fetched.text : null
    };
    if (flags.json) { console.log(JSON.stringify(out, null, 2)); return; }
    console.log(`${p.name} [${p.diff}] (${out.status.toUpperCase()})`);
    console.log(`URL: ${p.url}`);
    if (!flags.blind) console.log(`Pattern: ${p.algo} | Hint: ${p.hint}`);
    if (!flags.blind && st.notes[p.slug]) console.log(`Your Note: ${st.notes[p.slug]}`);
    console.log("\n--- Question Statement ---\n");
    console.log(fetched ? fetched.text : "(Offline / blocked by LeetCode — open URL above.)");
    return;
  }

  if (cmd === "sd") {
    const q = args.slice(1).join(" ").toLowerCase();
    const secs = q ? sheets.sd.filter(s => s.short.toLowerCase().includes(q) || s.title.toLowerCase().includes(q)) : sheets.sd;
    if (flags.json) {
      const payload = secs.map(s => ({
        title: s.title,
        items: s.problems.map(p => ({ name: p[0], diff: p[1], tag: p[2], hint: p[3], done: !!st.done[slugify(p[0])], note: st.notes[slugify(p[0])] || "" }))
      }));
      console.log(JSON.stringify(payload, null, 2));
      return;
    }
    secs.forEach(s => {
      console.log(`\n${s.title}`);
      s.problems.forEach(p => {
        const sl = slugify(p[0]);
        const mark = st.done[sl] ? "[✓]" : "[ ]";
        console.log(`  ${mark} ${p[0]} (${p[1]}) — ${p[3]}`);
        if (st.notes[sl]) console.log(`      note: ${st.notes[sl]}`);
      });
    });
    return;
  }

  if (cmd === "backend") {
    const q = args.slice(1).join(" ").trim();
    const lang = flags.en ? "en" : "hi";
    if (!q) {
      if (flags.json) { console.log(JSON.stringify(backend.map(b => ({ ...b, done: !!st.done[b.slug], note: st.notes[b.slug] || "" })), null, 2)); return; }
      backend.forEach(b => {
        console.log(`  ${st.done[b.slug] ? "[✓]" : "[ ]"} ${b.n}. ${b.title}${st.notes[b.slug] ? "  (📝)" : ""}`);
      });
      return;
    }
    const matches = findMatches(backend, q);
    if (!matches.length) { console.log(`No backend chapter matching "${q}"`); return; }
    const b = matches[0];
    const digest = extractBackendDigest(b.file, lang);
    const out = { ...b, done: !!st.done[b.slug], note: st.notes[b.slug] || "", lang, digest };
    if (flags.json) { console.log(JSON.stringify(out, null, 2)); return; }
    console.log(`${b.n}. ${b.title} [${st.done[b.slug] ? "READ" : "UNREAD"}] (${lang.toUpperCase()})`);
    if (st.notes[b.slug]) console.log(`Your Note: ${st.notes[b.slug]}`);
    if (digest) {
      if (digest.summary) console.log(`\nSummary: ${digest.summary}`);
      if (digest.sections.length) console.log(`\nSections:\n  - ${digest.sections.join("\n  - ")}`);
      if (digest.excerpt.length) console.log(`\nKey Points:\n${digest.excerpt.slice(0, 3).map(x => `• ${x}`).join("\n\n")}`);
    }
    return;
  }

  if (cmd === "done") {
    requireWritable(st, flags);
    const q = args.slice(1).join(" ").trim();
    if (!q) { console.log("Usage: fp done <problem-or-chapter> [--brute]"); return; }
    const matches = findMatches(allItems, q);
    if (!matches.length) { console.log(`No item matching "${q}"`); return; }
    const p = matches[0];
    if (flags.brute && p.kind === "dsa") {
      st.brute[p.slug] = true;
      delete st.done[p.slug];
      creditActivity(st, p.slug);
      console.log(`Marked [Brute]: ${p.name}`);
    } else {
      st.done[p.slug] = true;
      delete st.brute[p.slug];
      creditActivity(st, p.slug);
      console.log(`Marked [Optimal/Done]: ${p.name}`);
    }
    if (st.notes[p.slug]) console.log(`Note: ${st.notes[p.slug]}`);
    saveState(st);
    return;
  }

  if (cmd === "note") {
    const q = args[1];
    const txt = args.slice(2).join(" ").trim();
    if (!q) { console.log('Usage: fp note <slug-or-name> ["approach note"]'); return; }
    const matches = findMatches(allItems, q);
    if (!matches.length) { console.log(`No item matching "${q}"`); return; }
    const p = matches[0];
    if (!txt) {
      console.log(st.notes[p.slug] ? `Note (${p.name}): ${st.notes[p.slug]}` : `No note yet for ${p.name}.`);
      return;
    }
    requireWritable(st, flags);
    st.notes[p.slug] = txt;
    saveState(st);
    console.log(`Saved note for ${p.name}.`);
    return;
  }

  if (cmd === "daily") { await cmdDaily(flags.json); return; }
  if (cmd === "sync") { requireWritable(st, flags); await cmdSync(args[1]); return; }

  printHelp();
}

main().catch(e => { console.error(e.message); process.exit(1); });
