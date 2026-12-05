import React, { useState } from "react";

import Mascot3D from "./components/Mascot3D";
import VoiceTracker from "./components/VoiceTracker";
import RoutineeSuite from "./components/RoutineeSuite";
import GoalTracker from "./components/GoalTracker";

import { formatINR, formatCompactINR } from "./utils/formatINR";

import {
  Wallet,
  TrendingUp,
  Plane,
  Bell,
  Sparkles,
  Pencil,
  Check,
  Plus,
  Trash2,
} from "lucide-react";

const API_BASE_URL = "https://rupeeverse-backend.onrender.com";

export default function App() {
  const [salaryInput, setSalaryInput] = useState("");
  const [optimizing, setOptimizing] = useState(false);
  const [aiStatus, setAiStatus] = useState("");

  const [budget, setBudget] = useState({
    needs_expenses_inr: 0,
    savings_investments_inr: 0,
    trip_lifestyle_inr: 0,
    advice:
      "Enter your monthly salary in ₹ above and click Optimize to calculate your split.",
  });

  const [gamification, setGamification] = useState({
    xp: 350,
    level: 1,
  });

  const [spentThisMonth, setSpentThisMonth] = useState(0);

  const [subscriptions, setSubscriptions] = useState([
    {
      id: 1,
      name: "JioFiber Postpaid",
      amount: 1178,
      due: "Every month • 6th",
      paid: false,
    },
    {
      id: 2,
      name: "Disney+ Hotstar Super",
      amount: 899,
      due: "Every month • 8th",
      paid: false,
    },
    {
      id: 3,
      name: "Spotify Duo India",
      amount: 149,
      due: "Every month • 10th",
      paid: false,
    },
  ]);

  const [editingId, setEditingId] = useState(null);

  const [editDraft, setEditDraft] = useState({
    name: "",
    amount: "",
    due: "",
  });

  const [newSub, setNewSub] = useState({
    name: "",
    amount: "",
    due: "Monthly",
  });

  const numericSalary = Math.max(0, Number(salaryInput) || 0);

  // ---------------------------------------
  // AI SALARY ANALYSIS - RENDER BACKEND
  // ---------------------------------------

  const handleAnalyzeSalary = async (customAmount) => {
    const targetSalary =
      typeof customAmount === "number" ? customAmount : numericSalary;

    if (!Number.isFinite(targetSalary) || targetSalary <= 0) {
      setAiStatus("Please enter a valid monthly salary.");
      return;
    }

    setOptimizing(true);
    setAiStatus("Connecting to RupeeVerse AI...");

    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze-salary/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          salary: targetSalary,
        }),
      });

      if (!response.ok) {
        throw new Error(`Backend returned status ${response.status}`);
      }

      const data = await response.json();

      setBudget({
        needs_expenses_inr: Number(data.needs_expenses_inr) || 0,
        savings_investments_inr: Number(data.savings_investments_inr) || 0,
        trip_lifestyle_inr: Number(data.trip_lifestyle_inr) || 0,
        advice: data.advice || "Your salary analysis is complete.",
      });

      setAiStatus("Updated via Gemini AI Advisor!");
    } catch (error) {
      console.error("Salary analysis API error:", error);

      const expenses = Math.round(targetSalary * 0.5);
      const savings = Math.round(targetSalary * 0.3);
      const lifestyle = targetSalary - expenses - savings;

      setBudget({
        needs_expenses_inr: expenses,
        savings_investments_inr: savings,
        trip_lifestyle_inr: lifestyle,
        advice: `Smart 50/30/20 split for ${formatCompactINR(
          targetSalary
        )}: Allocate ${formatINR(savings)} towards savings and investments.`,
      });

      setAiStatus(
        "Using smart INR fallback calculation. AI backend unavailable."
      );
    } finally {
      setOptimizing(false);
    }
  };

  // ---------------------------------------
  // TRANSACTION HANDLING
  // ---------------------------------------

  const handleNewTransaction = (data) => {
    if (data?.transaction?.category === "EXPENSE") {
      setSpentThisMonth(
        (prev) => prev + (Number(data.transaction.amount) || 0)
      );
    }

    if (data?.gamification) {
      setGamification(data.gamification);
    } else if (data?.fallbackXp) {
      setGamification((prev) => {
        const nextXp = prev.xp + data.fallbackXp;

        return {
          xp: nextXp,
          level: Math.floor(nextXp / 500) + 1,
        };
      });
    }
  };

  // ---------------------------------------
  // XP SYSTEM
  // ---------------------------------------

  const handleEarnXp = (amount) => {
    setGamification((prev) => {
      const nextXp = prev.xp + amount;

      return {
        xp: nextXp,
        level: Math.floor(nextXp / 500) + 1,
      };
    });
  };

  // ---------------------------------------
  // SUBSCRIPTION HANDLING
  // ---------------------------------------

  const toggleSubPaid = (sub) => {
    const nextPaid = !sub.paid;
    const amount = Number(sub.amount) || 0;

    setSubscriptions((prev) =>
      prev.map((item) =>
        item.id === sub.id ? { ...item, paid: nextPaid } : item
      )
    );

    if (nextPaid) {
      setSpentThisMonth((prev) => prev + amount);
      handleEarnXp(25);
    } else {
      setSpentThisMonth((prev) => Math.max(0, prev - amount));
    }
  };

  const startEditSub = (sub) => {
    setEditingId(sub.id);

    setEditDraft({
      name: sub.name,
      amount: String(sub.amount),
      due: sub.due,
    });
  };

  const saveEditSub = (id) => {
    const parsedAmount = Math.max(0, Number(editDraft.amount) || 0);

    if (!editDraft.name.trim()) return;

    setSubscriptions((prev) =>
      prev.map((sub) =>
        sub.id === id
          ? {
              ...sub,
              name: editDraft.name.trim(),
              amount: parsedAmount,
              due: editDraft.due.trim() || "Monthly",
            }
          : sub
      )
    );

    setEditingId(null);
  };

  const deleteSub = (id) => {
    const target = subscriptions.find((sub) => sub.id === id);

    if (target?.paid) {
      setSpentThisMonth((prev) =>
        Math.max(0, prev - (Number(target.amount) || 0))
      );
    }

    setSubscriptions((prev) => prev.filter((sub) => sub.id !== id));

    if (editingId === id) {
      setEditingId(null);
    }
  };

  const handleAddSub = (event) => {
    event.preventDefault();

    const amount = Math.max(0, Number(newSub.amount) || 0);

    if (!newSub.name.trim() || amount <= 0) return;

    setSubscriptions((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: newSub.name.trim(),
        amount,
        due: newSub.due.trim() || "Monthly",
        paid: false,
      },
    ]);

    setNewSub({
      name: "",
      amount: "",
      due: "Monthly",
    });

    handleEarnXp(15);
  };

  // ---------------------------------------
  // CALCULATIONS
  // ---------------------------------------

  const totalSubs = subscriptions.reduce(
    (sum, sub) => sum + (Number(sub.amount) || 0),
    0
  );

  const paidSubs = subscriptions
    .filter((sub) => sub.paid)
    .reduce((sum, sub) => sum + (Number(sub.amount) || 0), 0);

  const xpProgress = ((gamification.xp % 500) / 500) * 100;

  // ---------------------------------------
  // UI
  // ---------------------------------------

  return (
    <div className="app-shell">
      <header className="glass-card top-header">
        <div>
          <h1 className="brand-title">🪙 RupeeVerse AI</h1>

          <p className="brand-sub">
            Next-Gen Indian Wealth, Salary & Goal Command Center
          </p>
        </div>

        <div className="xp-badge">
          <span className="lvl-chip">LVL {gamification.level}</span>

          <div>
            <div
              style={{
                fontSize: "0.72rem",
                fontWeight: 800,
                color: "#94a3b8",
                textTransform: "uppercase",
              }}
            >
              Rupee Master XP
            </div>

            <div
              style={{
                fontWeight: 800,
                fontSize: "0.95rem",
                color: "#fbbf24",
              }}
            >
              {gamification.xp} / {gamification.level * 500} XP 🔥
            </div>

            <div className="xp-bar-track">
              <div
                className="xp-bar-fill"
                style={{
                  width: `${xpProgress}%`,
                }}
              />
            </div>
          </div>
        </div>
      </header>

      <div className="dashboard-grid">
        {/* LEFT COLUMN */}

        <div className="stack-col">
          <Mascot3D level={gamification.level} />

          <RoutineeSuite
            monthlyNeedsBudget={budget.needs_expenses_inr}
            spentThisMonth={spentThisMonth}
            onEarnXp={handleEarnXp}
            onTransactionAdded={handleNewTransaction}
          />

          {/* SUBSCRIPTIONS */}

          <div className="glass-card">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "0.5rem",
              }}
            >
              <h2
                style={{
                  fontSize: "1.15rem",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <Bell size={19} color="#fb7185" />
                Subscriptions (₹)
              </h2>

              <span
                style={{
                  fontSize: "0.78rem",
                  color: "#34d399",
                  fontWeight: 700,
                }}
              >
                Paid {formatINR(paidSubs)} / {formatINR(totalSubs)}
              </span>
            </div>

            <div className="list-stack">
              {subscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className="interactive-row"
                  style={{
                    opacity: sub.paid ? 0.72 : 1,
                  }}
                >
                  {editingId === sub.id ? (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.45rem",
                        width: "100%",
                      }}
                    >
                      <input
                        type="text"
                        value={editDraft.name}
                        onChange={(event) =>
                          setEditDraft((draft) => ({
                            ...draft,
                            name: event.target.value,
                          }))
                        }
                        className="premium-input"
                        style={{
                          padding: "0.45rem 0.65rem",
                          fontSize: "0.88rem",
                        }}
                      />

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "0.45rem",
                        }}
                      >
                        <input
                          type="number"
                          value={editDraft.amount}
                          onChange={(event) =>
                            setEditDraft((draft) => ({
                              ...draft,
                              amount: event.target.value,
                            }))
                          }
                          className="premium-input"
                          style={{
                            padding: "0.45rem 0.65rem",
                            fontSize: "0.88rem",
                            flex: "0 1 110px",
                          }}
                        />

                        <input
                          type="text"
                          value={editDraft.due}
                          onChange={(event) =>
                            setEditDraft((draft) => ({
                              ...draft,
                              due: event.target.value,
                            }))
                          }
                          className="premium-input"
                          style={{
                            padding: "0.45rem 0.65rem",
                            fontSize: "0.85rem",
                          }}
                        />

                        <button
                          type="button"
                          onClick={() => saveEditSub(sub.id)}
                          className="btn-premium"
                          style={{
                            padding: "0.45rem 0.75rem",
                            fontSize: "0.82rem",
                          }}
                        >
                          <Check size={15} />
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.65rem",
                          cursor: "pointer",
                          flex: "1 1 160px",
                          minWidth: 0,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={sub.paid}
                          onChange={() => toggleSubPaid(sub)}
                          style={{
                            width: "18px",
                            height: "18px",
                            accentColor: "#10b981",
                            cursor: "pointer",
                            flexShrink: 0,
                          }}
                        />

                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 700,
                              textDecoration: sub.paid
                                ? "line-through"
                                : "none",
                              overflowWrap: "anywhere",
                            }}
                          >
                            {sub.name}
                          </div>

                          <span
                            style={{
                              fontSize: "0.76rem",
                              color: sub.paid ? "#34d399" : "#fda4af",
                              fontWeight: 600,
                            }}
                          >
                            {sub.paid ? "Paid • Counted in expenses" : sub.due}
                          </span>
                        </div>
                      </label>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.45rem",
                          flexShrink: 0,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "'Space Grotesk', sans-serif",
                            fontWeight: 700,
                            fontSize: "1rem",
                          }}
                        >
                          {formatINR(sub.amount)}
                        </span>

                        <button
                          type="button"
                          onClick={() => startEditSub(sub)}
                          className="preset-pill"
                          style={{
                            padding: "0.35rem 0.55rem",
                          }}
                          title="Edit subscription"
                        >
                          <Pencil size={13} />
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteSub(sub.id)}
                          className="preset-pill"
                          style={{
                            padding: "0.35rem 0.55rem",
                            color: "#fda4af",
                            borderColor: "rgba(244, 63, 94, 0.35)",
                          }}
                          title="Delete subscription"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}

              {subscriptions.length === 0 && (
                <p
                  style={{
                    fontSize: "0.84rem",
                    color: "#94a3b8",
                    textAlign: "center",
                    padding: "0.5rem 0",
                  }}
                >
                  No subscriptions added yet. Add one below!
                </p>
              )}
            </div>

            <form
              onSubmit={handleAddSub}
              className="salary-row"
              style={{ marginTop: "0.9rem" }}
            >
              <input
                type="text"
                value={newSub.name}
                onChange={(event) =>
                  setNewSub((sub) => ({
                    ...sub,
                    name: event.target.value,
                  }))
                }
                placeholder="New bill/sub..."
                className="premium-input"
                style={{
                  padding: "0.5rem 0.7rem",
                  fontSize: "0.85rem",
                }}
              />

              <input
                type="number"
                min="1"
                value={newSub.amount}
                onChange={(event) =>
                  setNewSub((sub) => ({
                    ...sub,
                    amount: event.target.value,
                  }))
                }
                placeholder="₹"
                className="premium-input"
                style={{
                  padding: "0.5rem 0.7rem",
                  fontSize: "0.85rem",
                  flex: "0 1 85px",
                }}
              />

              <button
                type="submit"
                className="btn-premium"
                style={{
                  padding: "0.5rem 0.8rem",
                  fontSize: "0.82rem",
                }}
              >
                <Plus size={15} />
                Add
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN */}

        <div className="stack-col">
          <GoalTracker onEarnXp={handleEarnXp} onRecordGoalTx={() => {}} />

          {/* SALARY ALLOCATOR */}

          <div className="glass-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.5rem",
              }}
            >
              <h2
                style={{
                  fontSize: "1.3rem",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <Sparkles size={20} color="#34d399" />
                Monthly Salary AI Allocator
              </h2>

              <span
                style={{
                  fontSize: "0.82rem",
                  color: "#34d399",
                  fontWeight: 700,
                }}
              >
                Formatted in Lakhs & Crores (en-IN)
              </span>
            </div>

            <div className="salary-row">
              <input
                type="number"
                min="0"
                value={salaryInput}
                onChange={(event) =>
                  setSalaryInput(event.target.value.replace(/^0+(?=\d)/, ""))
                }
                className="premium-input"
                placeholder="Enter monthly salary in ₹"
              />

              <button
                type="button"
                disabled={optimizing || numericSalary <= 0}
                onClick={() => handleAnalyzeSalary()}
                className="btn-premium"
              >
                {optimizing
                  ? "Optimizing..."
                  : `Optimize ${formatCompactINR(numericSalary)} ✨`}
              </button>
            </div>

            <div className="preset-row">
              {[
                { label: "₹50,000", val: 50000 },
                { label: "₹1.2 Lakhs", val: 120000 },
                { label: "₹2.5 Lakhs", val: 250000 },
                { label: "₹12 Lakhs", val: 1200000 },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  className="preset-pill"
                  onClick={() => {
                    setSalaryInput(String(preset.val));
                    handleAnalyzeSalary(preset.val);
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* BUDGET METRICS */}

            <div className="metrics-grid">
              <div className="metric-box">
                <div
                  className="metric-label"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.35rem",
                  }}
                >
                  <Wallet size={14} color="#fb7185" />
                  Needs & Expenses
                </div>

                <div className="metric-val" style={{ color: "#fda4af" }}>
                  {formatINR(budget.needs_expenses_inr)}
                </div>
              </div>

              <div className="metric-box">
                <div
                  className="metric-label"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.35rem",
                  }}
                >
                  <TrendingUp size={14} color="#34d399" />
                  Savings / SIP
                </div>

                <div className="metric-val" style={{ color: "#6ee7b7" }}>
                  {formatINR(budget.savings_investments_inr)}
                </div>
              </div>

              <div className="metric-box">
                <div
                  className="metric-label"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.35rem",
                  }}
                >
                  <Plane size={14} color="#fbbf24" />
                  Trip & Lifestyle
                </div>

                <div className="metric-val" style={{ color: "#fde68a" }}>
                  {formatINR(budget.trip_lifestyle_inr)}
                </div>
              </div>
            </div>

            <div className="insight-banner">
              <strong>💡 Gemini Advisor:</strong> {budget.advice}
            </div>

            {aiStatus && <div className="toast-status">{aiStatus}</div>}
          </div>

          {/* VOICE TRACKER */}

          <VoiceTracker
            salary={numericSalary}
            budget={budget}
            spentThisMonth={spentThisMonth}
            onBudgetRemapped={(nextBudget) => setBudget(nextBudget)}
            onTransactionAdded={handleNewTransaction}
          />
        </div>
      </div>
    </div>
  );
}