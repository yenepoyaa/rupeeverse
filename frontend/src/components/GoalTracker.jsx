import React, { useState } from "react";
import { formatINR, formatCompactINR } from "../utils/formatINR";
import { Target, PlusCircle, Trash2, PiggyBank } from "lucide-react";

function calcMonthsLeft(targetDateStr) {
  if (!targetDateStr) return 1;
  const now = new Date();
  const target = new Date(targetDateStr);
  const yearDiff = target.getFullYear() - now.getFullYear();
  const monthDiff = target.getMonth() - now.getMonth();
  const dayAdjust = target.getDate() > now.getDate() ? 1 : 0;
  return Math.max(1, yearDiff * 12 + monthDiff + dayAdjust);
}

export default function GoalTracker({ onEarnXp, onRecordGoalTx }) {
  const [goals, setGoals] = useState([]);
  const [title, setTitle] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [targetAmount, setTargetAmount] = useState("");

  const handleAddGoal = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const numericTarget = Number(targetAmount);
    if (!cleanTitle || !numericTarget || numericTarget <= 0) return;

    const newGoal = {
      id: Date.now(),
      title: cleanTitle,
      targetDate: targetDate || new Date().toISOString().slice(0, 10),
      targetAmount: numericTarget,
      savedAmount: 0,
    };

    setGoals((prev) => [newGoal, ...prev]);
    setTitle("");
    setTargetDate("");
    setTargetAmount("");
    if (onEarnXp) onEarnXp(30);
  };

  const handleSaveMonthly = (goal) => {
    const monthsLeft = calcMonthsLeft(goal.targetDate);
    const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
    const monthlyNeed = Math.ceil(remaining / monthsLeft);
    if (monthlyNeed <= 0) return;

    const deposit = Math.min(remaining, monthlyNeed);
    setGoals((prev) =>
      prev.map((g) =>
        g.id === goal.id ? { ...g, savedAmount: g.savedAmount + deposit } : g
      )
    );

    if (onRecordGoalTx) {
      onRecordGoalTx({
        title: `${goal.title} (Monthly Goal Save)`,
        amount: deposit,
        category: "SAVINGS",
      });
    }
    if (onEarnXp) onEarnXp(40);
  };

  const handleDeleteGoal = (id) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
  };

  return (
    <div className="glass-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
        <h2 style={{ fontSize: "1.2rem", fontWeight: 800, display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Target size={20} color="#34d399" /> Add Goal
        </h2>
        <span style={{ fontSize: "0.8rem", color: "#94a3b8", fontWeight: 700 }}>
          {goals.length} active {goals.length === 1 ? "goal" : "goals"}
        </span>
      </div>

      <form onSubmit={handleAddGoal} className="salary-row" style={{ marginTop: "1rem" }}>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Goal title..."
          className="premium-input"
          style={{ fontSize: "0.95rem", padding: "0.7rem 0.95rem" }}
        />
        <input
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          className="premium-input"
          style={{ fontSize: "0.95rem", padding: "0.7rem 0.95rem", maxWidth: "190px" }}
        />
        <input
          type="number"
          min="1"
          value={targetAmount}
          onChange={(e) => setTargetAmount(e.target.value)}
          placeholder="Target ₹"
          className="premium-input"
          style={{ fontSize: "0.95rem", padding: "0.7rem 0.95rem", maxWidth: "160px" }}
        />
        <button type="submit" className="btn-premium" style={{ padding: "0.7rem 1.15rem" }}>
          <PlusCircle size={17} /> Add Goal
        </button>
      </form>

      {goals.length > 0 && (
        <div className="list-stack" style={{ marginTop: "1.15rem" }}>
          {goals.map((g) => {
            const monthsLeft = calcMonthsLeft(g.targetDate);
            const remaining = Math.max(0, g.targetAmount - g.savedAmount);
            const monthlySave = Math.ceil(remaining / monthsLeft);
            const progress = Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100));

            return (
              <div key={g.id} className="metric-box" style={{ background: "rgba(15, 23, 42, 0.78)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "1.05rem" }}>{g.title}</div>
                    <div style={{ fontSize: "0.8rem", color: "#94a3b8", marginTop: "0.2rem" }}>
                      Target Date: <strong>{g.targetDate}</strong> ({monthsLeft} {monthsLeft === 1 ? "month" : "months"} left)
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "1.1rem", color: "#6ee7b7" }}>
                      {formatINR(g.savedAmount)} / {formatINR(g.targetAmount)}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "#fbbf24", fontWeight: 700 }}>
                      Save {formatINR(monthlySave)} / month ({formatCompactINR(monthlySave)}/mo)
                    </div>
                  </div>
                </div>

                <div className="xp-bar-track" style={{ width: "100%", height: "8px", marginTop: "0.75rem" }}>
                  <div className="xp-bar-fill" style={{ width: `${progress}%` }} />
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.85rem", gap: "0.5rem", flexWrap: "wrap" }}>
                  <span style={{ fontSize: "0.78rem", color: "#94a3b8", fontWeight: 700 }}>
                    {progress}% completed • {formatINR(remaining)} remaining
                  </span>

                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button
                      type="button"
                      disabled={remaining <= 0}
                      onClick={() => handleSaveMonthly(g)}
                      className="btn-premium"
                      style={{ padding: "0.45rem 0.85rem", fontSize: "0.82rem" }}
                    >
                      <PiggyBank size={15} /> {remaining <= 0 ? "Goal Reached!" : `Save ${formatINR(monthlySave)} Now (+40 XP)`}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGoal(g.id)}
                      className="preset-pill"
                      style={{ color: "#fda4af", borderColor: "rgba(244,63,94,0.35)" }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}