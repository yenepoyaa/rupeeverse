import React, { useState } from "react";
import { formatINR } from "../utils/formatINR";
import { Flame, CheckSquare, Heart, Calendar, Gift, Users } from "lucide-react";

const metricValueStyle = (color) => ({
  color,
  fontSize: "1.18rem",
  whiteSpace: "nowrap",
});

export default function RoutineeSuite({ monthlyNeedsBudget = 60000, spentThisMonth = 18500, onEarnXp }) {
  const [activeTab, setActiveTab] = useState("allowance");
  const [coupleMode, setCoupleMode] = useState(true);

  const now = new Date();
  const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const remainingDays = Math.max(1, totalDays - now.getDate() + 1);
  const remainingBudget = Math.max(0, monthlyNeedsBudget - spentThisMonth);
  const dailyAllowance = Math.round(remainingBudget / remainingDays);

  const [habits, setHabits] = useState([
    { id: 1, name: "No Unplanned UPI Spend", streak: 6, doneToday: false },
    { id: 2, name: "Read 15m Finance / Money Habit", streak: 4, doneToday: true },
  ]);
  const [todos, setTodos] = useState([
    { id: 1, task: "Review monthly SIP & autopay dates", priority: "High", done: false },
    { id: 2, task: "Settle shared trip split in ₹", priority: "Medium", done: false },
  ]);
  const [newTodo, setNewTodo] = useState("");

  const [coupleStreak, setCoupleStreak] = useState(12);
  const [loveNote, setLoveNote] = useState("Saved ₹5,000 extra this week toward our trip! 💚");
  const [noteDraft, setNoteDraft] = useState("");
  const [specialEvent, setSpecialEvent] = useState({ title: "Anniversary / Trip", daysLeft: 18, giftBudget: 15000 });

  const toggleHabit = (id) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h;
        const nextDone = !h.doneToday;
        if (nextDone && onEarnXp) onEarnXp(20);
        return { ...h, doneToday: nextDone, streak: nextDone ? h.streak + 1 : Math.max(0, h.streak - 1) };
      })
    );
  };

  const addTodo = (e) => {
    e.preventDefault();
    if (!newTodo.trim()) return;
    setTodos((prev) => [{ id: Date.now(), task: newTodo.trim(), priority: "Normal", done: false }, ...prev]);
    setNewTodo("");
    if (onEarnXp) onEarnXp(10);
  };

  const toggleTodo = (id) => {
    setTodos((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextDone = !t.done;
        if (nextDone && onEarnXp) onEarnXp(15);
        return { ...t, done: nextDone };
      })
    );
  };

  const sendLoveNote = (e) => {
    e.preventDefault();
    if (!noteDraft.trim()) return;
    setLoveNote(noteDraft.trim());
    setNoteDraft("");
    setCoupleStreak((s) => s + 1);
    if (onEarnXp) onEarnXp(25);
  };

  return (
    <div className="glass-card">
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          <button
            type="button"
            className="preset-pill"
            onClick={() => setActiveTab("allowance")}
            style={activeTab === "allowance" ? { borderColor: "#34d399", color: "#fff", background: "rgba(16,185,129,0.22)" } : {}}
          >
            💸 Daily Allowance
          </button>
          <button
            type="button"
            className="preset-pill"
            onClick={() => setActiveTab("habits")}
            style={activeTab === "habits" ? { borderColor: "#34d399", color: "#fff", background: "rgba(16,185,129,0.22)" } : {}}
          >
            <Flame size={13} style={{ display: "inline", marginRight: 4 }} /> Habits & To-Dos
          </button>
          <button
            type="button"
            className="preset-pill"
            onClick={() => setActiveTab("couple")}
            style={activeTab === "couple" ? { borderColor: "#fb7185", color: "#fff", background: "rgba(244,63,94,0.22)" } : {}}
          >
            <Heart size={13} style={{ display: "inline", marginRight: 4 }} /> Couple Space
          </button>
        </div>

        <button
          type="button"
          className="preset-pill"
          onClick={() => setCoupleMode((m) => !m)}
        >
          <Users size={13} style={{ display: "inline", marginRight: 4 }} />
          Mode: {coupleMode ? "Couple Shared" : "Solo"}
        </button>
      </div>

      {activeTab === "allowance" && (
        <div style={{ marginTop: "1.15rem" }}>
          <div className="metrics-grid" style={{ marginTop: 0 }}>
            <div className="metric-box">
              <div className="metric-label">Safe Spend Today</div>
              <div className="metric-val" style={metricValueStyle("#34d399")}>{formatINR(dailyAllowance)}</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">Remaining Needs Budget</div>
              <div className="metric-val" style={metricValueStyle("#e2e8f0")}>{formatINR(remainingBudget)}</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">Days Left in Month</div>
              <div className="metric-val" style={metricValueStyle("#fbbf24")}>{remainingDays} days</div>
            </div>
          </div>
          <p className="insight-banner">
            Staying under <strong>{formatINR(dailyAllowance)}/day</strong> keeps your monthly expenses on track through day {totalDays}.
          </p>
        </div>
      )}

      {activeTab === "habits" && (
        <div style={{ marginTop: "1.15rem" }}>
          <h4 style={{ fontWeight: 800, marginBottom: "0.5rem" }}>Daily Habit Streaks (+20 XP)</h4>
          <div className="list-stack" style={{ marginTop: "0.5rem" }}>
            {habits.map((h) => (
              <div
                key={h.id}
                onClick={() => toggleHabit(h.id)}
                className="interactive-row"
                style={{ cursor: "pointer" }}
              >
                <span style={{ fontWeight: 700, textDecoration: h.doneToday ? "line-through" : "none" }}>
                  {h.doneToday ? "✅ " : "⬜ "}{h.name}
                </span>
                <span style={{ color: "#fbbf24", fontWeight: 800 }}>🔥 {h.streak}d</span>
              </div>
            ))}
          </div>

          <h4 style={{ fontWeight: 800, marginTop: "1.15rem", marginBottom: "0.5rem" }}>
            <CheckSquare size={15} style={{ display: "inline", marginRight: 4 }} /> Smart To-Do List
          </h4>
          <form onSubmit={addTodo} className="salary-row" style={{ marginTop: "0.5rem" }}>
            <input
              type="text"
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
              placeholder="Add a money or daily task..."
              className="premium-input"
              style={{ fontSize: "0.9rem", padding: "0.65rem 0.9rem" }}
            />
            <button type="submit" className="btn-premium" style={{ padding: "0.65rem 1.1rem" }}>
              Add
            </button>
          </form>
          <div className="list-stack" style={{ marginTop: "0.65rem" }}>
            {todos.map((t) => (
              <div
                key={t.id}
                onClick={() => toggleTodo(t.id)}
                className="interactive-row"
                style={{ cursor: "pointer", opacity: t.done ? 0.65 : 1 }}
              >
                <span style={{ fontWeight: 700, textDecoration: t.done ? "line-through" : "none" }}>
                  {t.done ? "☑ " : "☐ "}{t.task}
                </span>
                <span className="cat-tag tag-SAVINGS">{t.priority}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "couple" && (
        <div style={{ marginTop: "1.15rem" }}>
          <div className="metrics-grid" style={{ marginTop: 0 }}>
            <div className="metric-box">
              <div className="metric-label">Couple Streak</div>
              <div className="metric-val" style={metricValueStyle("#fb7185")}>❤️ {coupleStreak} Days</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">
                <Calendar size={13} style={{ display: "inline", marginRight: 4 }} /> {specialEvent.title}
              </div>
              <div className="metric-val" style={metricValueStyle("#fbbf24")}>In {specialEvent.daysLeft}d</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">
                <Gift size={13} style={{ display: "inline", marginRight: 4 }} /> Surprise Fund
              </div>
              <div className="metric-val" style={metricValueStyle("#6ee7b7")}>{formatINR(specialEvent.giftBudget)}</div>
            </div>
          </div>

          <div className="insight-banner">
            <strong>💌 Latest Love Note:</strong> “{loveNote}”
          </div>

          <form onSubmit={sendLoveNote} className="salary-row" style={{ marginTop: "0.75rem" }}>
            <input
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Leave a love note or shared money check-in..."
              className="premium-input"
              style={{ fontSize: "0.9rem", padding: "0.65rem 0.9rem" }}
            />
            <button type="submit" className="btn-premium btn-indigo" style={{ padding: "0.65rem 1.1rem" }}>
              Send (+25 XP)
            </button>
          </form>
        </div>
      )}
    </div>
  );
}