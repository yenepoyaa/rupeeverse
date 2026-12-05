import React, { useState, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  Float,
  MeshDistortMaterial,
  Octahedron,
  Torus,
  Sparkles,
  Text,
} from "@react-three/drei";
import {
  LayoutDashboard,
  Wallet,
  CalendarPlus,
  Bell,
  Bot,
  TrendingUp,
  Plane,
  Sparkles as SparklesIcon,
  Plus,
  Trash2,
  Check,
  Coins,
} from "lucide-react";
import VoiceTracker from "./components/VoiceTracker";
import SubscriptionManager from "./components/SubscriptionManager";

function FinanceSculpture3D() {
  const rupeeCoreRef = useRef();
  const outerRingRef = useRef();
  const innerRingRef = useRef();

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (rupeeCoreRef.current) {
      rupeeCoreRef.current.rotation.y = t * 0.65;
      rupeeCoreRef.current.position.y = Math.sin(t * 1.8) * 0.12;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.35;
      outerRingRef.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.4) * 0.15;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y = -t * 0.5;
      innerRingRef.current.rotation.x = -Math.PI / 4;
    }
  });

  return (
    <group>
      <Sparkles count={50} scale={5} size={2.2} speed={0.4} color="#fbbf24" />
      <Float speed={2} rotationIntensity={0.35} floatIntensity={0.5}>
        <mesh ref={rupeeCoreRef}>
          <Octahedron args={[0.95, 0]}>
            <MeshDistortMaterial
              color="#10b981"
              emissive="#047857"
              emissiveIntensity={0.45}
              distort={0.18}
              speed={1.8}
              roughness={0.2}
              metalness={0.85}
            />
          </Octahedron>
        </mesh>
        <Text
          position={[0, 0, 1.02]}
          fontSize={0.52}
          color="#fbbf24"
          anchorX="center"
          anchorY="middle"
        >
          ₹
        </Text>
      </Float>
      <mesh ref={outerRingRef}>
        <Torus args={[1.95, 0.03, 16, 80]}>
          <meshStandardMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={0.7} />
        </Torus>
      </mesh>
      <mesh ref={innerRingRef}>
        <Torus args={[1.48, 0.025, 16, 80]}>
          <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.7} />
        </Torus>
      </mesh>
      <OrbitControls enableZoom={false} enablePan={false} />
    </group>
  );
}

const API_BASE_URL = "https://rupeeverse-backend.onrender.com";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "budget", label: "Salary & Daily Spend", icon: Wallet },
  { id: "goals", label: "Calendar Goal Planner", icon: CalendarPlus },
  { id: "subscriptions", label: "Subscriptions", icon: Bell },
  { id: "coach", label: "AI Coach", icon: Bot },
];

function getMonthsBetween(startIso, endIso) {
  const start = startIso ? new Date(`${startIso}T00:00:00`) : new Date();
  const end = endIso ? new Date(`${endIso}T00:00:00`) : new Date();
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 3;
  const diff =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth());
  return Math.max(1, Math.min(60, diff || 1));
}

function formatCalendarDate(endIso) {
  if (!endIso) return "";
  const d = new Date(`${endIso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return endIso;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [salaryInput, setSalaryInput] = useState("");
  const [fixedExpensesInput, setFixedExpensesInput] = useState("");
  const [fixedExpenses, setFixedExpenses] = useState(0);
  const [optimizing, setOptimizing] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const [budget, setBudget] = useState({
    needs_expenses_inr: 0,
    savings_investments_inr: 0,
    trip_lifestyle_inr: 0,
    advice:
      "Enter your monthly salary and fixed expenses to allocate your remaining balance.",
  });

  const [gamification, setGamification] = useState({ xp: 350, level: 1 });
  const [spentThisMonth, setSpentThisMonth] = useState(0);

  // Daily Spend State (Needs or Lifestyle chosen explicitly)
  const [dailySourceBucket, setDailySourceBucket] = useState("needs");
  const [dailyAllowanceInput, setDailyAllowanceInput] = useState("");
  const [dailyAllowance, setDailyAllowance] = useState(0);
  const [dailySpentToday, setDailySpentToday] = useState(0);
  const [dailyExpenseInput, setDailyExpenseInput] = useState("");

  // Calendar Goal Planner State (Date, Month, Year picker + Monthly Checkmarks)
  const todayIso = new Date().toISOString().slice(0, 10);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalTargetAmount, setGoalTargetAmount] = useState("");
  const [goalDate, setGoalDate] = useState("");
  const [savedGoals, setSavedGoals] = useState([]);

  // Subscriptions State
  const [subscriptions, setSubscriptions] = useState([
    { id: 1, name: "JioFiber Postpaid", amount: 1178, due: "Monthly • 6th", paid: false },
    { id: 2, name: "Disney+ Hotstar Super", amount: 899, due: "Monthly • 8th", paid: false },
  ]);

  const numericSalary = Math.max(0, Number(salaryInput) || 0);
  const parsedGoalAmount = Math.max(0, Number(goalTargetAmount) || 0);
  const goalMonthsCount = getMonthsBetween(todayIso, goalDate);
  const monthlySaveNeeded =
    parsedGoalAmount > 0 ? Math.ceil(parsedGoalAmount / goalMonthsCount) : 0;

  const formatINR = (val) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val || 0);

  const handleEarnXp = (points) => {
    setGamification((prev) => {
      const nextXp = prev.xp + (Number(points) || 0);
      return { xp: nextXp, level: Math.floor(nextXp / 500) + 1 };
    });
  };

  const handleInitializeBudget = async (e) => {
    if (e) e.preventDefault();
    if (numericSalary <= 0) {
      setStatusMsg("Please enter a valid positive salary in ₹.");
      return;
    }

    const parsedFixed = Math.max(0, Number(fixedExpensesInput) || 0);
    setFixedExpenses(parsedFixed);
    setOptimizing(true);
    setStatusMsg("Calculating dynamic allocation...");

    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze-salary/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          salary: numericSalary,
          fixed_expenses: parsedFixed,
        }),
      });

      if (!response.ok) throw new Error("Backend request failed");
      const data = await response.json();

      const needs = Number(data.needs_expenses_inr) || 0;
      const savings = Number(data.savings_investments_inr) || 0;
      const lifestyle = Number(data.trip_lifestyle_inr) || 0;

      setBudget({
        needs_expenses_inr: needs,
        savings_investments_inr: savings,
        trip_lifestyle_inr: lifestyle,
        advice: data.advice || "Dynamic budget updated.",
      });
      if (dailyAllowance === 0) {
        const basePool = dailySourceBucket === "needs" ? needs : lifestyle;
        if (basePool > 0) setDailyAllowance(Math.max(100, Math.round(basePool / 30)));
      }
      setStatusMsg("Budget initialized (+25 XP)");
      handleEarnXp(25);
    } catch (err) {
      const available = Math.max(0, numericSalary - parsedFixed);
      const savings = Math.round(available * 0.4);
      const lifestyle = Math.round(available * 0.3);
      const needs = Math.max(0, available - savings - lifestyle);

      setBudget({
        needs_expenses_inr: needs,
        savings_investments_inr: savings,
        trip_lifestyle_inr: lifestyle,
        advice: `Available after fixed costs (${formatINR(parsedFixed)}): ${formatINR(available)}. Needs ${formatINR(needs)}, Savings ${formatINR(savings)}, Lifestyle ${formatINR(lifestyle)}.`,
      });
      if (dailyAllowance === 0) {
        const basePool = dailySourceBucket === "needs" ? needs : lifestyle;
        if (basePool > 0) setDailyAllowance(Math.max(100, Math.round(basePool / 30)));
      }
      setStatusMsg("Calculated locally from salary and fixed expenses.");
    } finally {
      setOptimizing(false);
    }
  };

  const handleSetDailyAllowance = (e) => {
    e.preventDefault();
    const amt = Math.max(0, Number(dailyAllowanceInput) || 0);
    if (amt <= 0) return;
    setDailyAllowance(amt);
    setDailyAllowanceInput("");
    handleEarnXp(10);
  };

  const handleLogDailySpend = (e) => {
    e.preventDefault();
    const amt = Math.max(0, Number(dailyExpenseInput) || 0);
    if (amt <= 0) return;

    setDailySpentToday((prev) => prev + amt);
    setSpentThisMonth((prev) => prev + amt);

    setBudget((prev) => {
      if (dailySourceBucket === "needs") {
        return {
          ...prev,
          needs_expenses_inr: Math.max(0, prev.needs_expenses_inr - amt),
        };
      }
      return {
        ...prev,
        trip_lifestyle_inr: Math.max(0, prev.trip_lifestyle_inr - amt),
      };
    });

    setDailyExpenseInput("");
    handleEarnXp(15);
  };

  const handleAddGoalPlan = (e) => {
    e.preventDefault();
    if (parsedGoalAmount <= 0 || !goalDate) return;

    const months = getMonthsBetween(todayIso, goalDate);
    const checks = Array.from({ length: months }, (_, idx) => ({
      monthIndex: idx + 1,
      label: `Month ${idx + 1}`,
      completed: false,
    }));

    const newGoal = {
      id: Date.now(),
      title: goalTitle.trim() || "Upcoming Event / Goal",
      targetAmount: parsedGoalAmount,
      targetDate: goalDate,
      months,
      monthlySave: Math.ceil(parsedGoalAmount / months),
      checks,
    };

    setSavedGoals((prev) => [newGoal, ...prev]);
    setGoalTitle("");
    setGoalTargetAmount("");
    setGoalDate("");
    handleEarnXp(20);
  };

  const handleToggleMonthCheck = (goalId, monthIndex) => {
    setSavedGoals((prev) =>
      prev.map((goal) => {
        if (goal.id !== goalId) return goal;
        let earned = false;
        const nextChecks = goal.checks.map((c) => {
          if (c.monthIndex === monthIndex) {
            if (!c.completed) earned = true;
            return { ...c, completed: !c.completed };
          }
          return c;
        });
        if (earned) handleEarnXp(20);
        return { ...goal, checks: nextChecks };
      })
    );
  };

  const handleRemoveGoalPlan = (id) => {
    setSavedGoals((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddSub = (newSub) => {
    setSubscriptions((prev) => [...prev, { ...newSub, id: Date.now(), paid: false }]);
    handleEarnXp(15);
  };

  const handleEditSub = (id, updated) => {
    setSubscriptions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updated } : s))
    );
  };

  const handleDeleteSub = (id) => {
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleToggleSubPaid = (sub) => {
    const nextPaid = !sub.paid;
    setSubscriptions((prev) =>
      prev.map((item) => (item.id === sub.id ? { ...item, paid: nextPaid } : item))
    );
    if (nextPaid) {
      setSpentThisMonth((prev) => prev + sub.amount);
      handleEarnXp(25);
    } else {
      setSpentThisMonth((prev) => Math.max(0, prev - sub.amount));
    }
  };

  const paidSubsTotal = subscriptions
    .filter((s) => s.paid)
    .reduce((sum, s) => sum + s.amount, 0);

  const activeBucketPool =
    dailySourceBucket === "needs"
      ? budget.needs_expenses_inr
      : budget.trip_lifestyle_inr;

  const dailyRemaining =
    dailyAllowance > 0 ? Math.max(0, dailyAllowance - dailySpentToday) : 0;
  const xpProgress = ((gamification.xp % 500) / 500) * 100;

  return (
    <div className="app-container">
      {/* Header */}
      <header className="top-nav">
        <div>
          <h1 className="brand-title">RupeeVerse AI</h1>
          <p className="brand-subtitle">
            Personal Wealth & Goal Hub • INR (₹) • Malayalam Voice AI Coach
          </p>
        </div>

        <div className="xp-pill">
          <span className="lvl-badge">LVL {gamification.level}</span>
          <div>
            <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#94a3b8" }}>
              WEALTH XP
            </div>
            <div style={{ fontSize: "0.85rem", fontWeight: 800, color: "#fbbf24" }}>
              {gamification.xp} / {gamification.level * 500} XP
            </div>
            <div className="xp-track">
              <div className="xp-fill" style={{ width: `${xpProgress}%` }} />
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="page-nav" aria-label="Sections">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`nav-tab-btn ${isActive ? "active" : ""}`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="view-grid-2">
          <div className="neon-card">
            <div className="card-header">
              <h2 className="card-title">
                <SparklesIcon size={19} color="#fbbf24" />
                3D Rupee Vault
              </h2>
              <span style={{ fontSize: "0.78rem", color: "#34d399", fontWeight: 700 }}>
                Drag to Rotate
              </span>
            </div>

            <div className="canvas-wrapper">
              <Canvas camera={{ position: [0, 0.35, 5.2], fov: 46 }}>
                <ambientLight intensity={0.75} />
                <pointLight position={[5, 6, 6]} intensity={1.6} color="#fbbf24" />
                <pointLight position={[-5, -4, 4]} intensity={1.2} color="#10b981" />
                <FinanceSculpture3D />
              </Canvas>
            </div>

            <div className="metrics-3">
              <div className="stat-tile">
                <div className="stat-label">Monthly Salary</div>
                <div className="stat-value" style={{ color: "#38bdf8" }}>
                  {formatINR(numericSalary)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">Spent This Month</div>
                <div className="stat-value" style={{ color: "#f43f5e" }}>
                  {formatINR(spentThisMonth)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">Daily Left</div>
                <div className="stat-value" style={{ color: "#34d399" }}>
                  {formatINR(dailyRemaining)}
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "1.35rem" }}>
            <div className="neon-card">
              <h2 className="card-title" style={{ marginBottom: "0.85rem" }}>
                Current Plan Snapshot
              </h2>
              <div className="metrics-3" style={{ marginTop: 0 }}>
                <div className="stat-tile">
                  <div className="stat-label">Needs</div>
                  <div className="stat-value" style={{ color: "#fb7185" }}>
                    {formatINR(budget.needs_expenses_inr)}
                  </div>
                </div>
                <div className="stat-tile">
                  <div className="stat-label">Savings</div>
                  <div className="stat-value" style={{ color: "#34d399" }}>
                    {formatINR(budget.savings_investments_inr)}
                  </div>
                </div>
                <div className="stat-tile">
                  <div className="stat-label">Lifestyle</div>
                  <div className="stat-value" style={{ color: "#fbbf24" }}>
                    {formatINR(budget.trip_lifestyle_inr)}
                  </div>
                </div>
              </div>
              <div className="ai-box">{budget.advice}</div>
            </div>

            <VoiceTracker
              salary={numericSalary}
              fixedExpenses={fixedExpenses}
              budget={budget}
              spentThisMonth={spentThisMonth}
              onBudgetRemapped={(updated) =>
                setBudget((prev) => ({
                  needs_expenses_inr:
                    Number(updated.needs_expenses_inr ?? prev.needs_expenses_inr) || 0,
                  savings_investments_inr:
                    Number(updated.savings_investments_inr ?? prev.savings_investments_inr) ||
                    0,
                  trip_lifestyle_inr:
                    Number(updated.trip_lifestyle_inr ?? prev.trip_lifestyle_inr) || 0,
                  advice: updated.advice || prev.advice,
                }))
              }
              onTransactionAdded={({ transaction, fallbackXp = 20 }) => {
                const amt = Math.max(0, Number(transaction?.amount) || 0);
                if (amt > 0 && transaction?.category === "EXPENSE") {
                  setSpentThisMonth((prev) => prev + amt);
                }
                handleEarnXp(fallbackXp);
              }}
            />
          </div>
        </div>
      )}

      {/* TAB 2: SALARY & DAILY SPEND */}
      {activeTab === "budget" && (
        <div className="view-grid-2">
          <div className="neon-card">
            <div className="card-header">
              <h2 className="card-title">
                <Wallet size={19} color="#10b981" />
                Dynamic Salary & Fixed Costs
              </h2>
            </div>

            <form onSubmit={handleInitializeBudget} className="input-group" style={{ marginTop: 0 }}>
              <input
                type="number"
                value={salaryInput}
                onChange={(e) => setSalaryInput(e.target.value)}
                placeholder="Monthly salary in ₹"
                className="clean-input"
              />
              <input
                type="number"
                value={fixedExpensesInput}
                onChange={(e) => setFixedExpensesInput(e.target.value)}
                placeholder="Fixed expenses / EMIs in ₹"
                className="clean-input"
              />
              <button
                type="submit"
                disabled={optimizing || numericSalary <= 0}
                className="btn-primary"
              >
                {optimizing ? "Calculating..." : "Update Plan"}
              </button>
            </form>

            <div className="metrics-3">
              <div className="stat-tile">
                <div className="stat-label">Needs</div>
                <div className="stat-value" style={{ color: "#fb7185" }}>
                  {formatINR(budget.needs_expenses_inr)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">
                  <TrendingUp size={13} style={{ display: "inline", marginRight: 4 }} />
                  Savings
                </div>
                <div className="stat-value" style={{ color: "#34d399" }}>
                  {formatINR(budget.savings_investments_inr)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">
                  <Plane size={13} style={{ display: "inline", marginRight: 4 }} />
                  Lifestyle
                </div>
                <div className="stat-value" style={{ color: "#fbbf24" }}>
                  {formatINR(budget.trip_lifestyle_inr)}
                </div>
              </div>
            </div>

            <div className="ai-box">{budget.advice}</div>
            {statusMsg && (
              <div style={{ marginTop: "0.6rem", fontSize: "0.8rem", color: "#94a3b8" }}>
                {statusMsg}
              </div>
            )}
          </div>

          <div className="neon-card">
            <div className="card-header">
              <h2 className="card-title">
                <Coins size={19} color="#22d3ee" />
                Daily Spend (Needs or Lifestyle)
              </h2>
              <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#38bdf8" }}>
                Pool: {formatINR(activeBucketPool)}
              </span>
            </div>

            <p style={{ fontSize: "0.82rem", color: "#94a3b8" }}>
              Pick which fund to draw daily expenses from:
            </p>

            <div className="bucket-choice-group">
              <button
                type="button"
                onClick={() => setDailySourceBucket("needs")}
                className={`bucket-choice-btn ${dailySourceBucket === "needs" ? "selected" : ""}`}
              >
                Needs ({formatINR(budget.needs_expenses_inr)})
              </button>
              <button
                type="button"
                onClick={() => setDailySourceBucket("lifestyle")}
                className={`bucket-choice-btn ${dailySourceBucket === "lifestyle" ? "selected" : ""}`}
              >
                Lifestyle ({formatINR(budget.trip_lifestyle_inr)})
              </button>
            </div>

            <form onSubmit={handleSetDailyAllowance} className="input-group">
              <input
                type="number"
                value={dailyAllowanceInput}
                onChange={(e) => setDailyAllowanceInput(e.target.value)}
                placeholder="Daily spend allowance (₹)"
                className="clean-input"
              />
              <button type="submit" className="btn-primary">
                Set Daily ₹
              </button>
            </form>

            <form onSubmit={handleLogDailySpend} className="input-group">
              <input
                type="number"
                value={dailyExpenseInput}
                onChange={(e) => setDailyExpenseInput(e.target.value)}
                placeholder={`Spend today from ${dailySourceBucket === "needs" ? "Needs" : "Lifestyle"} (₹)`}
                className="clean-input"
                required
              />
              <button type="submit" className="btn-primary">
                <Plus size={15} /> Spend
              </button>
            </form>

            <div className="metrics-3">
              <div className="stat-tile">
                <div className="stat-label">Daily Allowance</div>
                <div className="stat-value" style={{ color: "#38bdf8" }}>
                  {formatINR(dailyAllowance)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">Spent Today</div>
                <div className="stat-value" style={{ color: "#f43f5e" }}>
                  {formatINR(dailySpentToday)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">Daily Left</div>
                <div className="stat-value" style={{ color: "#34d399" }}>
                  {formatINR(dailyRemaining)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CALENDAR GOAL PLANNER */}
      {activeTab === "goals" && (
        <div className="view-grid-2">
          <div className="neon-card">
            <div className="card-header">
              <h2 className="card-title">
                <CalendarPlus size={19} color="#fbbf24" />
                Calendar Event & Goal Planner
              </h2>
            </div>

            <p style={{ fontSize: "0.83rem", color: "#94a3b8" }}>
              Select a target day, month, and year on the calendar to calculate exact monthly savings needed (no extra investment returns assumed).
            </p>

            <form onSubmit={handleAddGoalPlan} style={{ marginTop: "0.85rem" }}>
              <div className="input-group" style={{ marginTop: 0 }}>
                <input
                  type="text"
                  placeholder="Event or goal title (optional)"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="clean-input"
                />
                <input
                  type="number"
                  placeholder="Target amount (₹)"
                  value={goalTargetAmount}
                  onChange={(e) => setGoalTargetAmount(e.target.value)}
                  className="clean-input"
                  required
                />
                <input
                  type="date"
                  min={todayIso}
                  value={goalDate}
                  onChange={(e) => setGoalDate(e.target.value)}
                  className="clean-input"
                  required
                />
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.75rem",
                  marginTop: "0.9rem",
                  padding: "0.85rem 1rem",
                  borderRadius: "14px",
                  background: "rgba(7, 11, 20, 0.78)",
                  border: "1px solid rgba(251, 191, 36, 0.25)",
                }}
              >
                <div>
                  <div style={{ fontSize: "0.73rem", color: "#94a3b8", fontWeight: 700 }}>
                    MONTHLY SAVING ({goalMonthsCount}{" "}
                    {goalMonthsCount === 1 ? "MONTH" : "MONTHS"})
                  </div>
                  <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "#fbbf24" }}>
                    {formatINR(monthlySaveNeeded)} / month
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={parsedGoalAmount <= 0 || !goalDate}
                  className="btn-primary"
                >
                  <Plus size={16} /> Add
                </button>
              </div>
            </form>
          </div>

          <div className="neon-card">
            <h2 className="card-title" style={{ marginBottom: "0.85rem" }}>
              Goal Progress & Monthly Checkmarks
            </h2>

            {savedGoals.length === 0 ? (
              <div style={{ fontSize: "0.84rem", color: "#94a3b8", padding: "0.8rem 0" }}>
                No calendar goals added yet. Pick a target amount and calendar date on the left.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
                {savedGoals.map((g) => {
                  const completedCount = g.checks.filter((c) => c.completed).length;
                  const progressPct = Math.round((completedCount / g.checks.length) * 100);
                  return (
                    <div
                      key={g.id}
                      style={{
                        background: "rgba(7, 11, 20, 0.78)",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        borderRadius: "16px",
                        padding: "0.95rem",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{g.title}</div>
                          <div style={{ fontSize: "0.76rem", color: "#94a3b8" }}>
                            Target {formatINR(g.targetAmount)} • Date:{" "}
                            {formatCalendarDate(g.targetDate)} • {formatINR(g.monthlySave)}/mo
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveGoalPlan(g.id)}
                          className="pill-btn"
                          style={{ color: "#fb7185", borderColor: "rgba(244, 63, 94, 0.3)" }}
                          title="Delete goal"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      <div style={{ fontSize: "0.74rem", color: "#34d399", fontWeight: 700, marginTop: "0.55rem" }}>
                        Tracker: {completedCount} / {g.checks.length} months ticked ({progressPct}%)
                      </div>
                      <div className="xp-track" style={{ width: "100%", marginTop: "0.3rem" }}>
                        <div className="xp-fill" style={{ width: `${progressPct}%` }} />
                      </div>

                      <div className="month-check-row">
                        {g.checks.map((c) => (
                          <button
                            key={c.monthIndex}
                            type="button"
                            onClick={() => handleToggleMonthCheck(g.id, c.monthIndex)}
                            className={`month-chip ${c.completed ? "done" : ""}`}
                          >
                            {c.completed && <Check size={12} />}
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SUBSCRIPTIONS */}
      {activeTab === "subscriptions" && (
        <div className="view-grid-2">
          <SubscriptionManager
            subscriptions={subscriptions}
            onAdd={handleAddSub}
            onEdit={handleEditSub}
            onDelete={handleDeleteSub}
            onTogglePaid={handleToggleSubPaid}
          />

          <div className="neon-card">
            <h2 className="card-title" style={{ marginBottom: "0.85rem" }}>
              Subscription Summary
            </h2>
            <div className="metrics-3" style={{ marginTop: 0 }}>
              <div className="stat-tile">
                <div className="stat-label">Active Items</div>
                <div className="stat-value" style={{ color: "#38bdf8" }}>
                  {subscriptions.length}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">Paid This Month</div>
                <div className="stat-value" style={{ color: "#34d399" }}>
                  {formatINR(paidSubsTotal)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">Total Monthly Spend</div>
                <div className="stat-value" style={{ color: "#fbbf24" }}>
                  {formatINR(spentThisMonth)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: MALAYALAM VOICE AI COACH */}
      {activeTab === "coach" && (
        <div style={{ maxWidth: "860px", margin: "0 auto" }}>
          <VoiceTracker
            salary={numericSalary}
            fixedExpenses={fixedExpenses}
            budget={budget}
            spentThisMonth={spentThisMonth}
            onBudgetRemapped={(updated) =>
              setBudget((prev) => ({
                needs_expenses_inr:
                  Number(updated.needs_expenses_inr ?? prev.needs_expenses_inr) || 0,
                savings_investments_inr:
                  Number(updated.savings_investments_inr ?? prev.savings_investments_inr) ||
                  0,
                trip_lifestyle_inr:
                  Number(updated.trip_lifestyle_inr ?? prev.trip_lifestyle_inr) || 0,
                advice: updated.advice || prev.advice,
              }))
            }
            onTransactionAdded={({ transaction, fallbackXp = 20 }) => {
              const amt = Math.max(0, Number(transaction?.amount) || 0);
              if (amt > 0 && transaction?.category === "EXPENSE") {
                setSpentThisMonth((prev) => prev + amt);
              }
              handleEarnXp(fallbackXp);
            }}
          />
        </div>
      )}
    </div>
  );
}