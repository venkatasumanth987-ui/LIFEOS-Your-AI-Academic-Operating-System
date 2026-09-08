// @ts-nocheck
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Home as HomeIcon, ListTodo, CalendarDays, Timer, User, Plus, MessageCircle,
  CheckCircle2, Circle, Pause, Play, X, Sparkles, ChevronRight, Flame,
  Clock, ArrowLeft, RotateCcw, Send, TrendingUp
} from "lucide-react";

/* =========================================================================
   LIFEOS — "An AI Decision Engine for Personal Productivity"
   Single-file working prototype with a deterministic mock AI layer.
   ========================================================================= */

/* ---------------------------- DEMO CLOCK -------------------------------- */
// Fixed "now" for a reliable, repeatable hackathon demo.
const DEMO_NOW = new Date();
DEMO_NOW.setHours(15, 40, 0, 0); // 3:40 PM — makes the 4–6 PM free window realistic

const atTime = (h, m = 0) => {
  const d = new Date(DEMO_NOW);
  d.setHours(h, m, 0, 0);
  return d;
};
const endOfDay = () => atTime(23, 59);
const tomorrow = (h = 23, m = 59) => {
  const d = atTime(h, m);
  d.setDate(d.getDate() + 1);
  return d;
};
const inDays = (n, h = 18) => {
  const d = atTime(h, 0);
  d.setDate(d.getDate() + n);
  return d;
};
const fmtTime = (d) =>
  d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const fmtDueLabel = (due) => {
  const days = Math.round((due - DEMO_NOW) / (1000 * 60 * 60 * 24));
  if (due.toDateString() === DEMO_NOW.toDateString()) return `Today, ${fmtTime(due)}`;
  if (days === 1) return `Tomorrow, ${fmtTime(due)}`;
  return due.toLocaleDateString([], { weekday: "long" }) + `, ${fmtTime(due)}`;
};

/* ---------------------------- DEMO DATA --------------------------------- */
const initialTasks = [
  { id: "t1", title: "Submit Data Analytics project", due: endOfDay(), duration: 120, manualBoost: true, completed: false, category: "Academics" },
  { id: "t2", title: "Study SQL joins", due: endOfDay(), duration: 60, manualBoost: false, completed: false, category: "Academics" },
  { id: "t3", title: "Java OOP revision", due: tomorrow(18), duration: 90, manualBoost: false, completed: false, category: "Academics" },
  { id: "t4", title: "Read research paper", due: inDays(4, 18), duration: 60, manualBoost: false, completed: false, category: "Reading" },
  { id: "t5", title: "Reply to Aarav", due: endOfDay(), duration: 10, manualBoost: false, completed: false, category: "Personal" },
  { id: "t6", title: "Watch that movie", due: null, duration: 120, manualBoost: false, completed: false, category: "Personal" },
];
const initialEvents = [
  { id: "e1", title: "College", start: atTime(8, 0), end: atTime(13, 0) },
  { id: "e2", title: "Team meeting", start: atTime(18, 0), end: atTime(18, 30) },
  { id: "e3", title: "Gym", start: atTime(19, 0), end: atTime(20, 0) },
];

/* ---------------------------- PRIORITY ENGINE --------------------------- */
const TIERS = {
  DO_NOW: { key: "DO_NOW", label: "Do now", emoji: "🔴", color: "#B01E33", bg: "#FBEAEC" },
  DO_TODAY: { key: "DO_TODAY", label: "Do today", emoji: "🟠", color: "#B4590C", bg: "#FDEEE0" },
  PLAN: { key: "PLAN", label: "Plan", emoji: "🟡", color: "#93700D", bg: "#FBF3DA" },
  LOW: { key: "LOW", label: "Low priority", emoji: "🟢", color: "#2E6A44", bg: "#E8F3EC" },
};

function scoreTask(task, now) {
  if (!task.due) return { score: 12, hoursLeft: Infinity };
  const hoursLeft = (task.due - now) / (1000 * 60 * 60);
  let urgency;
  if (hoursLeft <= 0) urgency = 100;
  else if (hoursLeft <= 6) urgency = 90 - (hoursLeft / 6) * 15;
  else if (hoursLeft <= 24) urgency = 75 - ((hoursLeft - 6) / 18) * 25;
  else if (hoursLeft <= 72) urgency = 50 - ((hoursLeft - 24) / 48) * 25;
  else urgency = Math.max(5, 25 - (hoursLeft - 72) / 24);
  const boost = task.manualBoost ? 12 : 0;
  const effortPenalty = task.duration >= 90 ? 4 : 0; // big tasks need scheduling, not endless deferring
  const score = Math.min(100, urgency + boost + effortPenalty);
  return { score, hoursLeft };
}

function tierFor(score) {
  if (score >= 78) return TIERS.DO_NOW;
  if (score >= 55) return TIERS.DO_TODAY;
  if (score >= 30) return TIERS.PLAN;
  return TIERS.LOW;
}

function explainTask(task, tier, hoursLeft) {
  const dueText = task.due
    ? hoursLeft <= 0
      ? "it's already overdue"
      : hoursLeft <= 24
      ? "the deadline is today"
      : `it's due ${fmtDueLabel(task.due)}`
    : "it has no deadline";
  const effortText = `estimated effort is ${task.duration >= 60 ? `${Math.round(task.duration / 60 * 10) / 10}h` : `${task.duration}m`}`;
  if (tier.key === "DO_NOW") return `Top priority because ${dueText} and ${effortText} — starting now keeps it from becoming urgent-and-late.`;
  if (tier.key === "DO_TODAY") return `Should happen today because ${dueText} and ${effortText}.`;
  if (tier.key === "PLAN") return `Worth scheduling soon — ${dueText}.`;
  return `No pressure yet — ${dueText}.`;
}

function rankTasks(tasks, now) {
  return tasks
    .filter((t) => !t.completed)
    .map((t) => {
      const { score, hoursLeft } = scoreTask(t, now);
      const tier = tierFor(score);
      return { ...t, score, tier, hoursLeft, explanation: explainTask(t, tier, hoursLeft) };
    })
    .sort((a, b) => b.score - a.score);
}

/* ---------------------------- DAY PLANNER -------------------------------- */
function generateSchedule(tasks, events, now) {
  const ranked = rankTasks(tasks, now).filter((t) => t.tier.key === "DO_NOW" || t.tier.key === "DO_TODAY");
  const dayStart = new Date(now);
  const dayEnd = atTime(22, 0);
  const busy = events.map((e) => [e.start.getTime(), e.end.getTime()]).sort((a, b) => a[0] - b[0]);

  const blocks = [];
  let cursor = Math.max(now.getTime(), dayStart.getTime());

  const nextBusyAfter = (t) => busy.find(([s, e]) => e > t && s < dayEnd.getTime());

  for (const task of ranked) {
    const neededMs = task.duration * 60 * 1000;
    let placed = false;
    let searchCursor = cursor;
    let guard = 0;
    while (!placed && guard < 20) {
      guard++;
      const overlapping = busy.find(([s, e]) => s < searchCursor + neededMs && e > searchCursor);
      if (overlapping) {
        searchCursor = overlapping[1];
        continue;
      }
      if (searchCursor + neededMs > dayEnd.getTime()) break; // doesn't fit today
      blocks.push({ id: task.id, title: task.title, start: new Date(searchCursor), end: new Date(searchCursor + neededMs), tier: task.tier });
      busy.push([searchCursor, searchCursor + neededMs]);
      busy.sort((a, b) => a[0] - b[0]);
      cursor = searchCursor + neededMs;
      placed = true;
    }
  }

  const merged = [...events.map((e) => ({ id: e.id, title: e.title, start: e.start, end: e.end, tier: null })), ...blocks]
    .sort((a, b) => a.start - b.start);
  return merged;
}

function findFreeWindow(events, now, minMinutes = 60) {
  const dayEnd = atTime(22, 0);
  const busy = events.map((e) => [e.start.getTime(), e.end.getTime()]).sort((a, b) => a[0] - b[0]);
  let cursor = Math.max(now.getTime(), atTime(8, 0).getTime());
  for (const [s, e] of busy) {
    if (s - cursor >= minMinutes * 60 * 1000) return [new Date(cursor), new Date(s)];
    if (e > cursor) cursor = e;
  }
  if (dayEnd.getTime() - cursor >= minMinutes * 60 * 1000) return [new Date(cursor), dayEnd];
  return null;
}

/* ---------------------------- PRODUCTIVITY SCORE ------------------------- */
function computeScore({ tasks, focusMinutes, overdueCount, adherence }) {
  const completed = tasks.filter((t) => t.completed);
  const highDone = completed.filter((t) => t.manualBoost).length;
  const plannedDone = completed.length;
  const base =
    highDone * 14 +
    plannedDone * 6 +
    Math.min(30, focusMinutes / 3) -
    overdueCount * 8 +
    adherence * 0.2;
  return Math.max(0, Math.min(100, Math.round(base)));
}

/* ---------------------------- QUICK ADD PARSER --------------------------- */
function parseQuickAdd(text) {
  const lower = text.toLowerCase();
  let due = endOfDay();
  let dueKnown = false;
  if (/\btomorrow\b/.test(lower)) { due = tomorrow(23, 59); dueKnown = true; }
  const weekday = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"]
    .findIndex((d) => lower.includes(d));
  if (weekday !== -1) {
    const d = new Date(DEMO_NOW);
    const diff = (weekday - d.getDay() + 7) % 7 || 7;
    d.setDate(d.getDate() + diff);
    d.setHours(23, 59, 0, 0);
    due = d; dueKnown = true;
  }
  const timeMatch = lower.match(/\b(?:at|by)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/);
  if (timeMatch) {
    let h = parseInt(timeMatch[1], 10);
    const min = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
    const ampm = timeMatch[3];
    if (ampm === "pm" && h < 12) h += 12;
    if (ampm === "am" && h === 12) h = 0;
    if (!ampm && h < 8) h += 12; // heuristic: "at 6" alone usually means evening
    const base = /\btomorrow\b/.test(lower) ? tomorrow() : new Date(DEMO_NOW);
    base.setHours(h, min, 0, 0);
    due = base; dueKnown = true;
  }
  let duration = 30;
  const durMatch = lower.match(/(\d+(?:\.\d+)?)\s*(hour|hr|h)\b|(\d+)\s*(min|minute|m)\b/);
  if (durMatch) {
    if (durMatch[1]) duration = Math.round(parseFloat(durMatch[1]) * 60);
    else if (durMatch[3]) duration = parseInt(durMatch[3], 10);
  } else if (/\btonight\b/.test(lower)) {
    duration = 60;
  }
  let title = text
    .replace(/\b(today|tomorrow|tonight)\b/gi, "")
    .replace(/\b(?:at|by)\s*\d{1,2}(?::\d{2})?\s*(am|pm)?\b/gi, "")
    .replace(/for\s*\d+(\.\d+)?\s*(hour|hr|h|min|minute|m)s?\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .replace(/^[\s.,-]+|[\s.,-]+$/g, "");
  if (!title) title = text.trim();
  title = title.charAt(0).toUpperCase() + title.slice(1);
  const manualBoost = dueKnown && (due - DEMO_NOW) / (1000 * 60 * 60) <= 24;
  return { title, due, duration, manualBoost };
}

/* ---------------------------- AI CHAT (rule-based decision engine) ------- */
function respondToChat(query, tasks, events, now, onMutate) {
  const q = query.toLowerCase();
  const ranked = rankTasks(tasks, now);

  if (/what should i do|do now|do next/.test(q)) {
    const top = ranked[0];
    if (!top) return "Everything's clear — no active tasks. Good time to get ahead on tomorrow's Java revision.";
    return `${top.tier.emoji} ${top.title}. ${top.explanation}`;
  }
  if (/plan (my )?evening/.test(q)) {
    const evening = ranked.filter((t) => t.due && t.due.getHours() >= 17 || t.tier.key !== "LOW").slice(0, 3);
    if (!evening.length) return "Your evening's open — nothing urgent is queued.";
    return `Evening plan: ${evening.map((t) => `${t.tier.emoji} ${t.title} (${t.duration}m)`).join(", then ")}.`;
  }
  const hoursMatch = q.match(/(\d+(\.\d+)?)\s*hours?/);
  if (hoursMatch) {
    const budget = parseFloat(hoursMatch[1]) * 60;
    let remaining = budget;
    const picks = [];
    for (const t of ranked) {
      if (t.duration <= remaining) {
        picks.push(t);
        remaining -= t.duration;
      }
      if (remaining <= 0) break;
    }
    if (!picks.length) return `With ${hoursMatch[1]}h, nothing fits cleanly — your shortest task is longer than that window.`;
    return `With ${hoursMatch[1]}h, finish: ${picks.map((t) => `${t.tier.emoji} ${t.title}`).join(", ")}. That covers your highest-value work in the time you have.`;
  }
  if (/move .* tomorrow|postpone|reschedule/.test(q)) {
    const target = ranked.find((t) => q.includes(t.title.toLowerCase().split(" ")[0]));
    if (target) {
      onMutate((prev) => prev.map((t) => (t.id === target.id ? { ...t, due: tomorrow(18) } : t)));
      return `Done — moved "${target.title}" to tomorrow at 6:00 PM.`;
    }
    return `Which task should I move? Try naming it, e.g. "move project to tomorrow".`;
  }
  if (/why.*(priority|highest)/.test(q)) {
    const top = ranked[0];
    if (!top) return "Nothing's flagged as a priority right now.";
    return top.explanation;
  }
  return `I focus on decisions, not chat — try "what should I do now", "plan my evening", "I have 2 hours, what should I finish", or "why is this my top priority".`;
}

/* =============================== UI ====================================== */

const PriorityBadge = ({ tier, size = "sm" }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full font-medium ${size === "sm" ? "text-xs px-2 py-0.5" : "text-sm px-3 py-1"}`}
    style={{ background: tier.bg, color: tier.color }}
  >
    <span>{tier.emoji}</span>
    <span>{tier.label}</span>
  </span>
);

const ProgressRing = ({ value, size = 92, stroke = 9, color = "#B01E33", trackColor = "#F1E9DC", showValue = true }) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor} strokeWidth={stroke} fill="none" />
      <circle
        cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
        strokeLinecap="round" strokeDasharray={c} strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: "stroke-dashoffset 0.6s ease" }}
      />
      {showValue && (
        <text x="50%" y="50%" textAnchor="middle" dy="0.35em" fontSize={size * 0.24} fontWeight="700" fill="#171310">
          {value}
        </text>
      )}
    </svg>
  );
};

const TaskRow = ({ task, onToggle, onFocus }) => (
  <div className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-[0_1px_2px_rgba(23,19,16,0.06)] border border-[#F1EBE2]">
    <button onClick={() => onToggle(task.id)} className="shrink-0">
      {task.completed ? <CheckCircle2 size={22} color="#3E7A52" /> : <Circle size={22} color="#C9BFB2" />}
    </button>
    <div className="flex-1 min-w-0">
      <p className={`text-[15px] font-medium truncate ${task.completed ? "line-through text-[#B4AA9C]" : "text-[#171310]"}`}>
        {task.title}
      </p>
      <div className="flex items-center gap-2 mt-1 flex-wrap">
        {!task.completed && <PriorityBadge tier={task.tier} />}
        <span className="text-xs text-[#8A8074] flex items-center gap-1">
          <Clock size={11} /> {task.duration}m {task.due ? `· ${fmtDueLabel(task.due)}` : ""}
        </span>
      </div>
    </div>
    {!task.completed && (
      <button onClick={() => onFocus(task)} className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full" style={{ background: "#171310", color: "#FAFAF7" }}>
        Focus
      </button>
    )}
  </div>
);

const BottomNav = ({ view, setView, onQuickAdd }) => {
  const items = [
    { key: "home", icon: HomeIcon, label: "Home" },
    { key: "tasks", icon: ListTodo, label: "Tasks" },
    { key: "planner", icon: CalendarDays, label: "Planner" },
    { key: "focus", icon: Timer, label: "Focus" },
    { key: "profile", icon: User, label: "Profile" },
  ];
  return (
    <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-[#F1EBE2] px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+8px)] flex items-center justify-between z-30">
      {items.slice(0, 2).map((it) => <NavBtn key={it.key} it={it} view={view} setView={setView} />)}
      <button
        onClick={onQuickAdd}
        className="-mt-7 w-14 h-14 rounded-full flex items-center justify-center shadow-lg shrink-0"
        style={{ background: "linear-gradient(135deg,#B01E33,#C89116)" }}
      >
        <Plus color="white" size={26} />
      </button>
      {items.slice(2).map((it) => <NavBtn key={it.key} it={it} view={view} setView={setView} />)}
    </div>
  );
};
const NavBtn = ({ it, view, setView }) => {
  const active = view === it.key;
  return (
    <button onClick={() => setView(it.key)} className="flex flex-col items-center gap-0.5 px-3 py-1 flex-1">
      <it.icon size={21} color={active ? "#B01E33" : "#B4AA9C"} strokeWidth={active ? 2.4 : 2} />
      <span className="text-[10px] font-medium" style={{ color: active ? "#B01E33" : "#B4AA9C" }}>{it.label}</span>
    </button>
  );
};

/* ------------------------------- MODALS ---------------------------------- */
const QuickAddModal = ({ onClose, onAdd }) => {
  const [text, setText] = useState("");
  const [preview, setPreview] = useState(null);
  const update = (v) => { setText(v); setPreview(v.trim() ? parseQuickAdd(v) : null); };
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div className="w-full max-w-md bg-white rounded-t-3xl p-5 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-[#171310]">Quick add</h3>
          <button onClick={onClose}><X size={20} color="#8A8074" /></button>
        </div>
        <textarea
          autoFocus rows={2} value={text} onChange={(e) => update(e.target.value)}
          placeholder='"Finish hackathon presentation by 8 PM, 2 hours"'
          className="w-full rounded-2xl border border-[#EDE5D8] p-3.5 text-[15px] outline-none focus:border-[#B01E33] resize-none"
        />
        {preview && (
          <div className="mt-3 rounded-2xl p-3.5" style={{ background: "#FBF3DA" }}>
            <p className="text-xs font-semibold text-[#93700D] mb-1.5 flex items-center gap-1"><Sparkles size={13} /> AI understood</p>
            <p className="text-sm text-[#171310]"><b>{preview.title}</b></p>
            <p className="text-xs text-[#8A8074] mt-1">Due {fmtDueLabel(preview.due)} · {preview.duration} min · {preview.manualBoost ? "High priority" : "Standard priority"}</p>
          </div>
        )}
        <button
          disabled={!preview}
          onClick={() => { onAdd(preview); onClose(); }}
          className="mt-4 w-full rounded-2xl py-3.5 font-semibold text-white disabled:opacity-40"
          style={{ background: "#171310" }}
        >
          Add task
        </button>
      </div>
    </div>
  );
};

const ChatModal = ({ onClose, tasks, events, setTasks }) => {
  const [messages, setMessages] = useState([
    { role: "ai", text: "I'm your productivity decision engine — ask me what to focus on." },
  ]);
  const [input, setInput] = useState("");
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const suggestions = ["What should I do now?", "Plan my evening", "I have 2 hours, what can I finish?"];

  const send = (text) => {
    const query = text ?? input;
    if (!query.trim()) return;
    const reply = respondToChat(query, tasks, events, DEMO_NOW, setTasks);
    setMessages((m) => [...m, { role: "user", text: query }, { role: "ai", text: reply }]);
    setInput("");
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div className="w-full max-w-md bg-white rounded-t-3xl flex flex-col h-[75vh]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-[#F1EBE2]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "linear-gradient(135deg,#B01E33,#C89116)" }}>
              <Sparkles size={15} color="white" />
            </div>
            <h3 className="font-bold text-[#171310]">LifeOS Copilot</h3>
          </div>
          <button onClick={onClose}><X size={20} color="#8A8074" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m, i) => (
            <div key={i} className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${m.role === "user" ? "ml-auto text-white" : "text-[#171310]"}`}
              style={{ background: m.role === "user" ? "#171310" : "#F7F2E8" }}>
              {m.text}
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <div className="p-3 flex gap-2 overflow-x-auto border-t border-[#F1EBE2]">
          {suggestions.map((s) => (
            <button key={s} onClick={() => send(s)} className="shrink-0 text-xs font-medium px-3 py-1.5 rounded-full bg-[#FBF3DA] text-[#93700D]">
              {s}
            </button>
          ))}
        </div>
        <div className="p-3 pb-6 flex items-center gap-2">
          <input
            value={input} onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Ask your copilot…"
            className="flex-1 rounded-full border border-[#EDE5D8] px-4 py-2.5 text-sm outline-none focus:border-[#B01E33]"
          />
          <button onClick={() => send()} className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: "#171310" }}>
            <Send size={16} color="white" />
          </button>
        </div>
      </div>
    </div>
  );
};

const EveningReviewModal = ({ onClose, tasks, focusMinutes, score }) => {
  const completed = tasks.filter((t) => t.completed);
  const postponed = tasks.filter((t) => !t.completed && t.due && t.due < endOfDay());
  const insight = completed.some((t) => t.manualBoost)
    ? "You completed your highest-priority task today. Tomorrow, start with Java OOP revision before touching anything low-priority."
    : "You made progress, but the highest-priority item is still open. Start there first thing tomorrow.";
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-5" onClick={onClose}>
      <div className="w-full max-w-md bg-white rounded-3xl p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-[#171310] mb-4">Today's productivity review</h3>
        <div className="space-y-2.5 text-[15px] text-[#171310]">
          <p>✅ {completed.length} tasks completed</p>
          <p>⚠️ {postponed.length} tasks postponed</p>
          <p>⏱️ {Math.floor(focusMinutes / 60)}h {focusMinutes % 60}m focused work</p>
          <p>🔥 Best productivity streak: 4 days</p>
        </div>
        <div className="mt-4 rounded-2xl p-3.5" style={{ background: "#FBF3DA" }}>
          <p className="text-xs font-semibold text-[#93700D] mb-1 flex items-center gap-1"><Sparkles size={12} /> AI insight</p>
          <p className="text-sm text-[#171310]">{insight}</p>
        </div>
        <div className="mt-4 flex items-center justify-center gap-4">
          <ProgressRing value={score} size={80} />
          <p className="text-sm text-[#8A8074]">Productivity<br />score today</p>
        </div>
        <button onClick={onClose} className="mt-5 w-full rounded-2xl py-3.5 font-semibold text-white" style={{ background: "#171310" }}>
          Close
        </button>
      </div>
    </div>
  );
};

/* ------------------------------- SCREENS ---------------------------------- */
const HomeScreen = ({ tasks, events, onToggle, onFocus, score, setView, onOpenChat }) => {
  const ranked = rankTasks(tasks, DEMO_NOW);
  const top = ranked[0];
  const freeWindow = findFreeWindow(events, DEMO_NOW, 90);
  const remainingToday = ranked.filter((t) => t.due && t.due.toDateString() === DEMO_NOW.toDateString());

  return (
    <div className="px-4 pt-5 pb-28 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[13px] text-[#8A8074]">{DEMO_NOW.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</p>
          <h1 className="text-[22px] font-bold text-[#171310]">Good afternoon, Sumanth</h1>
        </div>
        <ProgressRing value={score} size={56} stroke={6} />
      </div>

      {/* Morning/Live Briefing — the hero */}
      <div className="rounded-3xl p-5 text-white" style={{ background: "linear-gradient(135deg,#171310,#3A241F)" }}>
        <p className="text-xs font-semibold tracking-wide text-[#E8CFA0] flex items-center gap-1.5 mb-2">
          <Sparkles size={13} /> AI BRIEFING
        </p>
        <p className="text-[15px] leading-relaxed">
          You have <b>{remainingToday.length} tasks</b> today.
        </p>
        {top && (
          <div className="mt-3 rounded-2xl bg-white/10 p-3.5">
            <PriorityBadge tier={top.tier} />
            <p className="mt-1.5 font-semibold">{top.title}</p>
            <p className="text-sm text-white/75 mt-0.5">{top.explanation}</p>
          </div>
        )}
        {freeWindow && (
          <p className="text-sm text-white/80 mt-3">
            You have a free window from <b>{fmtTime(freeWindow[0])}–{fmtTime(freeWindow[1])}</b> — good spot for deep work.
          </p>
        )}
        <button onClick={() => setView("planner")} className="mt-3 text-sm font-semibold flex items-center gap-1 text-[#E8CFA0]">
          View optimized schedule <ChevronRight size={15} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white border border-[#F1EBE2] p-4">
          <p className="text-xs text-[#8A8074]">Today's progress</p>
          <p className="text-xl font-bold text-[#171310] mt-1">
            {tasks.filter((t) => t.completed).length}/{tasks.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#F1EBE2] p-4">
          <p className="text-xs text-[#8A8074] flex items-center gap-1"><Flame size={12} color="#B01E33" /> Streak</p>
          <p className="text-xl font-bold text-[#171310] mt-1">4 days</p>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-bold text-[#171310]">Upcoming</h2>
          <button onClick={() => setView("tasks")} className="text-xs font-semibold text-[#B01E33]">See all</button>
        </div>
        <div className="space-y-2.5">
          {ranked.slice(0, 3).map((t) => (
            <TaskRow key={t.id} task={t} onToggle={onToggle} onFocus={onFocus} />
          ))}
        </div>
      </div>

      <button
        onClick={onOpenChat}
        className="w-full rounded-2xl p-3.5 flex items-center justify-center gap-2 font-semibold border"
        style={{ borderColor: "#EDE5D8", color: "#171310" }}
      >
        <MessageCircle size={17} /> Ask the copilot
      </button>
    </div>
  );
};

const TasksScreen = ({ tasks, onToggle, onFocus }) => {
  const ranked = rankTasks(tasks, DEMO_NOW);
  const done = tasks.filter((t) => t.completed);
  const groups = [TIERS.DO_NOW, TIERS.DO_TODAY, TIERS.PLAN, TIERS.LOW];
  return (
    <div className="px-4 pt-5 pb-28 space-y-5">
      <h1 className="text-[22px] font-bold text-[#171310]">Tasks</h1>
      {groups.map((tier) => {
        const list = ranked.filter((t) => t.tier.key === tier.key);
        if (!list.length) return null;
        return (
          <div key={tier.key}>
            <p className="text-sm font-semibold mb-2" style={{ color: tier.color }}>{tier.emoji} {tier.label.toUpperCase()}</p>
            <div className="space-y-2.5">{list.map((t) => <TaskRow key={t.id} task={t} onToggle={onToggle} onFocus={onFocus} />)}</div>
          </div>
        );
      })}
      {!!done.length && (
        <div>
          <p className="text-sm font-semibold text-[#8A8074] mb-2">COMPLETED</p>
          <div className="space-y-2.5">{done.map((t) => <TaskRow key={t.id} task={{ ...t, tier: TIERS.LOW }} onToggle={onToggle} onFocus={onFocus} />)}</div>
        </div>
      )}
    </div>
  );
};

const PlannerScreen = ({ tasks, events }) => {
  const schedule = useMemo(() => generateSchedule(tasks, events, DEMO_NOW), [tasks, events]);
  return (
    <div className="px-4 pt-5 pb-28">
      <h1 className="text-[22px] font-bold text-[#171310] mb-1">Today's plan</h1>
      <p className="text-sm text-[#8A8074] mb-4">Built around your deadlines and free time — not just a list.</p>
      <div className="relative pl-5 space-y-4">
        <div className="absolute left-[7px] top-1 bottom-1 w-px bg-[#EDE5D8]" />
        {schedule.map((b, i) => (
          <div key={i} className="relative">
            <div className="absolute -left-5 top-1.5 w-3 h-3 rounded-full border-2 border-white" style={{ background: b.tier ? b.tier.color : "#B4AA9C" }} />
            <p className="text-xs text-[#8A8074]">{fmtTime(b.start)} – {fmtTime(b.end)}</p>
            <div className="rounded-2xl bg-white border border-[#F1EBE2] p-3 mt-1 flex items-center justify-between">
              <p className="font-medium text-[#171310] text-[15px]">{b.title}</p>
              {b.tier && <PriorityBadge tier={b.tier} />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const FocusScreen = ({ tasks, activeFocus, setActiveFocus, onComplete, onFocus }) => {
  const ranked = rankTasks(tasks, DEMO_NOW);
  const [seconds, setSeconds] = useState(activeFocus ? activeFocus.duration * 60 : 0);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (activeFocus) { setSeconds(activeFocus.duration * 60); setRunning(false); }
  }, [activeFocus]);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s <= 1) { clearInterval(intervalRef.current); setRunning(false); return 0; }
          return s - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  if (!activeFocus) {
    return (
      <div className="px-4 pt-5 pb-28">
        <h1 className="text-[22px] font-bold text-[#171310] mb-1">Focus mode</h1>
        <p className="text-sm text-[#8A8074] mb-4">Pick a task to enter a distraction-free session.</p>
        <div className="space-y-2.5">
          {ranked.map((t) => <TaskRow key={t.id} task={t} onToggle={() => {}} onFocus={onFocus} />)}
        </div>
      </div>
    );
  }

  const total = activeFocus.duration * 60;
  const progress = Math.round(((total - seconds) / total) * 100);
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const isDone = seconds === 0;

  return (
    <div className="px-4 pt-5 pb-28 flex flex-col items-center">
      <div className="w-full flex items-center mb-6">
        <button onClick={() => setActiveFocus(null)}><ArrowLeft size={20} color="#171310" /></button>
        <p className="mx-auto font-bold text-[#171310]">Focus mode</p>
        <div className="w-5" />
      </div>
      <PriorityBadge tier={activeFocus.tier} size="lg" />
      <h2 className="text-xl font-bold text-[#171310] mt-3 text-center">{activeFocus.title}</h2>
      <div className="relative my-8">
        <ProgressRing value={progress} size={220} stroke={14} showValue={false} />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-4xl font-bold text-[#171310] tabular-nums">{mm}:{ss}</p>
          <p className="text-xs text-[#8A8074] mt-1">{isDone ? "Time's up" : running ? "Focusing…" : "Paused"}</p>
        </div>
      </div>
      {!isDone ? (
        <div className="flex items-center gap-4">
          <button onClick={() => setRunning((r) => !r)} className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: "#171310" }}>
            {running ? <Pause color="white" size={24} /> : <Play color="white" size={24} className="ml-1" />}
          </button>
          <button onClick={() => setSeconds(activeFocus.duration * 60)} className="w-12 h-12 rounded-full flex items-center justify-center border border-[#EDE5D8]">
            <RotateCcw color="#8A8074" size={18} />
          </button>
        </div>
      ) : (
        <div className="w-full text-center space-y-3">
          <p className="text-[15px] text-[#171310] font-medium">Great! One important task completed.</p>
          <button onClick={() => { onComplete(activeFocus.id, activeFocus.duration); setActiveFocus(null); }}
            className="w-full rounded-2xl py-3.5 font-semibold text-white" style={{ background: "#171310" }}>
            Mark complete
          </button>
        </div>
      )}
    </div>
  );
};

const ProfileScreen = ({ tasks, focusMinutes, score, onShowReview }) => (
  <div className="px-4 pt-5 pb-28 space-y-5">
    <h1 className="text-[22px] font-bold text-[#171310]">Profile</h1>
    <div className="rounded-3xl bg-white border border-[#F1EBE2] p-5 flex items-center gap-4">
      <div className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-lg" style={{ background: "linear-gradient(135deg,#B01E33,#C89116)" }}>S</div>
      <div>
        <p className="font-bold text-[#171310]">Sumanth</p>
        <p className="text-sm text-[#8A8074]">Student · iQOO Hackathon demo</p>
      </div>
    </div>
    <div className="rounded-3xl bg-white border border-[#F1EBE2] p-5">
      <div className="flex items-center gap-2 mb-3">
        <TrendingUp size={16} color="#B01E33" />
        <p className="font-bold text-[#171310]">Productivity score</p>
      </div>
      <div className="flex items-center gap-4">
        <ProgressRing value={score} size={72} />
        <div className="text-sm text-[#8A8074] space-y-1">
          <p>+14 per high-priority task done</p>
          <p>+6 per planned task done</p>
          <p>−8 per overdue task</p>
        </div>
      </div>
      <p className="text-xs text-[#B4AA9C] mt-3">MVP metric for the demo — not a scientifically validated measure.</p>
    </div>
    <div className="rounded-3xl bg-white border border-[#F1EBE2] p-5 flex items-center justify-between">
      <div>
        <p className="font-bold text-[#171310]">Evening review</p>
        <p className="text-sm text-[#8A8074]">{Math.floor(focusMinutes / 60)}h {focusMinutes % 60}m focused today</p>
      </div>
      <button onClick={onShowReview} className="text-sm font-semibold px-4 py-2 rounded-full text-white" style={{ background: "#171310" }}>View</button>
    </div>
    <div className="rounded-3xl p-5" style={{ background: "#FBF3DA" }}>
      <p className="font-bold text-[#93700D] mb-2">Coming to LifeOS</p>
      <p className="text-sm text-[#8A7220] leading-relaxed">
        Email &amp; message summarization, calendar sync, expense &amp; bill reminders, AI voice assistant —
        one AI layer connecting the fragmented pieces of everyday life.
      </p>
    </div>
  </div>
);

/* ================================ APP ===================================== */
export default function LifeOS() {
  const [tasks, setTasks] = useState(initialTasks);
  const [events] = useState(initialEvents);
  const [view, setView] = useState("home");
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [activeFocus, setActiveFocus] = useState(null);
  const [focusMinutes, setFocusMinutes] = useState(205); // demo baseline: 3h25m already logged

  const overdueCount = tasks.filter((t) => !t.completed && t.due && t.due < DEMO_NOW).length;
  const score = computeScore({ tasks, focusMinutes, overdueCount, adherence: 78 });

  const toggleTask = (id) =>
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));

  const addTask = (parsed) => {
    setTasks((prev) => [
      ...prev,
      { id: `t${Date.now()}`, title: parsed.title, due: parsed.due, duration: parsed.duration, manualBoost: parsed.manualBoost, completed: false, category: "Custom" },
    ]);
  };

  const completeFocusTask = (id, duration) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: true } : t)));
    setFocusMinutes((m) => m + duration);
  };

  const openFocus = (task) => { setActiveFocus(task); setView("focus"); };

  return (
    <div className="min-h-screen w-full flex justify-center" style={{ background: "#F2ECE0", fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif' }}>
      <div className="w-full max-w-md min-h-screen relative" style={{ background: "#FAFAF7" }}>
        {view === "home" && (
          <HomeScreen tasks={tasks} events={events} onToggle={toggleTask} onFocus={openFocus} score={score} setView={setView} onOpenChat={() => setShowChat(true)} />
        )}
        {view === "tasks" && <TasksScreen tasks={tasks} onToggle={toggleTask} onFocus={openFocus} />}
        {view === "planner" && <PlannerScreen tasks={tasks} events={events} />}
        {view === "focus" && (
          <FocusScreen tasks={tasks} activeFocus={activeFocus} setActiveFocus={setActiveFocus} onComplete={completeFocusTask} onFocus={openFocus} />
        )}
        {view === "profile" && <ProfileScreen tasks={tasks} focusMinutes={focusMinutes} score={score} onShowReview={() => setShowReview(true)} />}

        <BottomNav view={view} setView={setView} onQuickAdd={() => setShowQuickAdd(true)} />

        {showQuickAdd && <QuickAddModal onClose={() => setShowQuickAdd(false)} onAdd={addTask} />}
        {showChat && <ChatModal onClose={() => setShowChat(false)} tasks={tasks} events={events} setTasks={setTasks} />}
        {showReview && <EveningReviewModal onClose={() => setShowReview(false)} tasks={tasks} focusMinutes={focusMinutes} score={score} />}

        {!activeFocus && view !== "profile" && (
          <button
            onClick={() => setShowChat(true)}
            className="fixed bottom-24 right-4 max-w-md w-11 h-11 rounded-full flex items-center justify-center shadow-lg z-20"
            style={{ background: "#171310" }}
          >
            <MessageCircle size={19} color="white" />
          </button>
        )}
      </div>
    </div>
  );
}
