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
  Coins,
  Plus,
  Trash2,
  Check,
  Sparkles as SparklesIcon,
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
      <Sparkles count={55} scale={5.2} size={2.3} speed={0.4} color="#fbbf24" />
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
  { id: "goals", label: "Goal Planner", icon: CalendarPlus },
  { id: "subscriptions", label: "Subscriptions", icon: Bell },
  { id: "coach", label: "AI Coach", icon: Bot },
];

function getMonthsBetween(startIso, endIso) {
  const start = startIso ? new Date(`${startIso}T00:00:00`) : new Date();
  const end = endIso ? new Date(`${endIso}T00:00:00`) : new Date();
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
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

function getDaysRemainingInMonth() {
  const now = new Date();
  const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Math.max(1, totalDays - now.getDate() + 1);
}

export default function App() {
  const [activeTab, setActiveTab] = useState("overview");

  // Salary & Fixed Expenses State
  const [salaryInput, setSalaryInput] = useState("");
  const [fixedExpensesInput, setFixedExpensesInput] = useState("");
  const [fixedExpenses, setFixedExpenses] = useState(0);

  const [budget, setBudget] = useState({
    fixed_expenses_inr: 0,
    savings_investments_inr: 0,
    trip_lifestyle_inr: 0,
    advice:
      "Enter your monthly salary and fixed expenses to split the remaining balance equally into Savings and Lifestyle.",
  });

  const [gamification, setGamification] = useState({ xp: 400, level: 1 });
  const [spentThisMonth, setSpentThisMonth] = useState(0);

  // Exclusive Daily Spend Pool: "savings" OR "lifestyle"
  const [activeDailyPool, setActiveDailyPool] = useState("savings");
  const [dailySpentToday, setDailySpentToday] = useState(0);
  const [dailyExpenseInput, setDailyExpenseInput] = useState("");

  // Goal Planner State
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

  const handleUpdateBudgetCalculation = async (e) => {
    if (e) e.preventDefault();
    if (numericSalary <= 0) return;

    const parsedFixed = Math.max(0, Number(fixedExpensesInput) || 0);
    setFixedExpenses(parsedFixed);

    const availableBalance = Math.max(0, numericSalary - parsedFixed);
    const savings = Math.round(availableBalance * 0.5);
    const lifestyle = availableBalance - savings;

    const localBudget = {
      fixed_expenses_inr: parsedFixed,
      savings_investments_inr: savings,
      trip_lifestyle_inr: lifestyle,
      advice: `Salary ${formatINR(numericSalary)} minus Fixed Expenses ${formatINR(parsedFixed)} leaves ${formatINR(availableBalance)}. Divided equally: Savings ${formatINR(savings)} & Lifestyle ${formatINR(lifestyle)}.`,
    };
    setBudget(localBudget);
    handleEarnXp(25);

    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze-salary/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          salary: numericSalary,
          fixed_expenses: parsedFixed,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        setBudget((prev) => ({
          fixed_expenses_inr:
            Number(data.fixed_expenses_inr ?? prev.fixed_expenses_inr) || 0,
          savings_investments_inr:
            Number(data.savings_investments_inr ?? prev.savings_investments_inr) || 0,
          trip_lifestyle_inr:
            Number(data.trip_lifestyle_inr ?? prev.trip_lifestyle_inr) || 0,
          advice: data.advice || prev.advice,
        }));
      }
    } catch {
      // Keep local allocation if backend is sleeping or offline
    }
  };

  const handleLogDailySpend = (e) => {
    e.preventDefault();
    const amt = Math.max(0, Number(dailyExpenseInput) || 0);
    if (amt <= 0) return;

    setDailySpentToday((prev) => prev + amt);
    setSpentThisMonth((prev) => prev + amt);

    setBudget((prev) => {
      if (activeDailyPool === "savings") {
        return {
          ...prev,
          savings_investments_inr: Math.max(0, prev.savings_investments_inr - amt),
        };
      }
      return {
        ...prev,
        trip_lifestyle_inr: Math.max(0, prev.trip_lifestyle_inr - amt),
      };
    });

    setDailyExpenseInput("");
    handleEarnXp(20);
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
      title: goalTitle.trim() || "Target Event / Goal",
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
    handleEarnXp(30);
  };

  // Ticking/Unticking updates Lifestyle Pool automatically
  const handleToggleMonthCheck = (goalId, monthIndex) => {
    const targetGoal = savedGoals.find((g) => g.id === goalId);
    if (!targetGoal) return;

    const targetCheck = targetGoal.checks.find((c) => c.monthIndex === monthIndex);
    if (!targetCheck) return;

    const willComplete = !targetCheck.completed;
    const amount = targetGoal.monthlySave;

    setSavedGoals((prev) =>
      prev.map((goal) =>
        goal.id !== goalId
          ? goal
          : {
              ...goal,
              checks: goal.checks.map((c) =>
                c.monthIndex === monthIndex ? { ...c, completed: willComplete } : c
              ),
            }
      )
    );

    if (willComplete) {
      // Deduct from Lifestyle Pool when goal month is marked paid
      setBudget((prev) => ({
        ...prev,
        trip_lifestyle_inr: Math.max(0, prev.trip_lifestyle_inr - amount),
      }));
      setSpentThisMonth((prev) => prev + amount);
      handleEarnXp(25);
    } else {
      // Add back to Lifestyle Pool if unchecked
      setBudget((prev) => ({
        ...prev,
        trip_lifestyle_inr: prev.trip_lifestyle_inr + amount,
      }));
      setSpentThisMonth((prev) => Math.max(0, prev - amount));
    }
  };

  const handleRemoveGoalPlan = (id) => {
    const targetGoal = savedGoals.find((g) => g.id === id);
    if (targetGoal) {
      const tickedMonths = targetGoal.checks.filter((c) => c.completed).length;
      if (tickedMonths > 0) {
        const refund = tickedMonths * targetGoal.monthlySave;
        // Refund back to Lifestyle Pool when deleted
        setBudget((prev) => ({
          ...prev,
          trip_lifestyle_inr: prev.trip_lifestyle_inr + refund,
        }));
        setSpentThisMonth((prev) => Math.max(0, prev - refund));
      }
    }
    setSavedGoals((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddSub = (newSub) => {
    setSubscriptions((prev) => [...prev, { ...newSub, id: Date.now(), paid: false }]);
    handleEarnXp(20);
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
      setBudget((prev) => ({
        ...prev,
        fixed_expenses_inr: Math.max(0, prev.fixed_expenses_inr - sub.amount),
      }));
      handleEarnXp(35);
    } else {
      setSpentThisMonth((prev) => Math.max(0, prev - sub.amount));
      setBudget((prev) => ({
        ...prev,
        fixed_expenses_inr: prev.fixed_expenses_inr + sub.amount,
      }));
    }
  };

  const paidSubsTotal = subscriptions
    .filter((s) => s.paid)
    .reduce((sum, s) => sum + s.amount, 0);

  const activePoolAmount =
    activeDailyPool === "savings"
      ? budget.savings_investments_inr
      : budget.trip_lifestyle_inr;

  const daysRemainingInMonth = getDaysRemainingInMonth();
  const calculatedDailyLimit = Math.floor(activePoolAmount / daysRemainingInMonth);
  const dailyRemaining = Math.max(0, calculatedDailyLimit - dailySpentToday);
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
            <div style={{ fontSize: "0.72rem", fontWeight: 800, color: "#94a3b8" }}>
              WEALTH XP
            </div>
            <div style={{ fontSize: "0.9rem", fontWeight: 900, color: "#fbbf24" }}>
              {gamification.xp} / {gamification.level * 500} XP
            </div>
            <div className="xp-track">
              <div className="xp-fill" style={{ width: `${xpProgress}%` }} />
            </div>
          </div>
        </div>
      </header>

      {/* Styled Navigation Bar */}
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
              <Icon size={18} />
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
                <SparklesIcon size={21} color="#fbbf24" />
                3D Rupee Vault
              </h2>
              <span style={{ fontSize: "0.8rem", color: "#34d399", fontWeight: 800 }}>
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

          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div className="neon-card">
              <h2 className="card-title" style={{ marginBottom: "0.9rem" }}>
                Current Financial Snapshot
              </h2>
              <div className="metrics-3" style={{ marginTop: 0 }}>
                <div className="stat-tile">
                  <div className="stat-label">Fixed Expenses</div>
                  <div className="stat-value" style={{ color: "#f43f5e" }}>
                    {formatINR(budget.fixed_expenses_inr)}
                  </div>
                </div>
                <div className="stat-tile">
                  <div className="stat-label">Savings Pool</div>
                  <div className="stat-value" style={{ color: "#34d399" }}>
                    {formatINR(budget.savings_investments_inr)}
                  </div>
                </div>
                <div className="stat-tile">
                  <div className="stat-label">Lifestyle Pool</div>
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
                  fixed_expenses_inr:
                    Number(updated.fixed_expenses_inr ?? prev.fixed_expenses_inr) || 0,
                  savings_investments_inr:
                    Number(updated.savings_investments_inr ?? prev.savings_investments_inr) ||
                    0,
                  trip_lifestyle_inr:
                    Number(updated.trip_lifestyle_inr ?? prev.trip_lifestyle_inr) || 0,
                  advice: updated.advice || prev.advice,
                }))
              }
              onTransactionAdded={({ transaction, fallbackXp = 25 }) => {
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
                <Wallet size={21} color="#10b981" />
                Salary & Fixed Expenses
              </h2>
            </div>

            <form onSubmit={handleUpdateBudgetCalculation} className="input-group" style={{ marginTop: 0 }}>
              <input
                type="number"
                value={salaryInput}
                onChange={(e) => setSalaryInput(e.target.value)}
                placeholder="Monthly salary in ₹"
                className="clean-input"
                required
              />
              <input
                type="number"
                value={fixedExpensesInput}
                onChange={(e) => setFixedExpensesInput(e.target.value)}
                placeholder="Fixed expenses / EMIs in ₹"
                className="clean-input"
                required
              />
              <button
                type="submit"
                disabled={numericSalary <= 0}
                className="btn-primary"
              >
                Calculate
              </button>
            </form>

            <div className="metrics-3">
              <div className="stat-tile">
                <div className="stat-label">Fixed Expenses</div>
                <div className="stat-value" style={{ color: "#f43f5e" }}>
                  {formatINR(budget.fixed_expenses_inr)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">
                  <TrendingUp size={13} style={{ display: "inline", marginRight: 4 }} />
                  Savings Pool
                </div>
                <div className="stat-value" style={{ color: "#34d399" }}>
                  {formatINR(budget.savings_investments_inr)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">
                  <Plane size={13} style={{ display: "inline", marginRight: 4 }} />
                  Lifestyle Pool
                </div>
                <div className="stat-value" style={{ color: "#fbbf24" }}>
                  {formatINR(budget.trip_lifestyle_inr)}
                </div>
              </div>
            </div>

            <div className="ai-box">{budget.advice}</div>
          </div>

          <div className="neon-card">
            <div className="card-header">
              <h2 className="card-title">
                <Coins size={21} color="#22d3ee" />
                Daily Spend Tracker
              </h2>
              <span style={{ fontSize: "0.8rem", fontWeight: 800, color: "#38bdf8" }}>
                {daysRemainingInMonth} {daysRemainingInMonth === 1 ? "Day" : "Days"} Left in Month
              </span>
            </div>

            <p style={{ fontSize: "0.86rem", color: "#cbd5e1", fontWeight: 600 }}>
              Choose one pool for daily spend (the other pool stays untouched):
            </p>

            <div className="bucket-choice-group">
              <button
                type="button"
                onClick={() => setActiveDailyPool("savings")}
                className={`bucket-choice-btn ${
                  activeDailyPool === "savings" ? "selected" : "muted"
                }`}
              >
                Savings ({formatINR(budget.savings_investments_inr)}){" "}
                {activeDailyPool === "savings" ? "• ON" : "• OFF"}
              </button>
              <button
                type="button"
                onClick={() => setActiveDailyPool("lifestyle")}
                className={`bucket-choice-btn ${
                  activeDailyPool === "lifestyle" ? "selected" : "muted"
                }`}
              >
                Lifestyle ({formatINR(budget.trip_lifestyle_inr)}){" "}
                {activeDailyPool === "lifestyle" ? "• ON" : "• OFF"}
              </button>
            </div>

            <form onSubmit={handleLogDailySpend} className="input-group">
              <input
                type="number"
                value={dailyExpenseInput}
                onChange={(e) => setDailyExpenseInput(e.target.value)}
                placeholder={`Spend today from ${
                  activeDailyPool === "savings" ? "Savings" : "Lifestyle"
                } (₹)`}
                className="clean-input"
                required
              />
              <button type="submit" className="btn-primary">
                <Plus size={16} /> Log Spend
              </button>
            </form>

            <div className="metrics-3">
              <div className="stat-tile">
                <div className="stat-label">Daily Limit ({daysRemainingInMonth}d left)</div>
                <div className="stat-value" style={{ color: "#38bdf8" }}>
                  {formatINR(calculatedDailyLimit)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">Spent Today</div>
                <div className="stat-value" style={{ color: "#f43f5e" }}>
                  {formatINR(dailySpentToday)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">Daily Remaining</div>
                <div className="stat-value" style={{ color: "#34d399" }}>
                  {formatINR(dailyRemaining)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GOAL PLANNER */}
      {activeTab === "goals" && (
        <div className="view-grid-2">
          <div className="neon-card">
            <div className="card-header">
              <h2 className="card-title">
                <CalendarPlus size={21} color="#fbbf24" />
                Calendar Goal Planner
              </h2>
              <span style={{ fontSize: "0.8rem", fontWeight: 800, color: "#fbbf24" }}>
                Lifestyle Pool: {formatINR(budget.trip_lifestyle_inr)}
              </span>
            </div>

            <p style={{ fontSize: "0.86rem", color: "#94a3b8" }}>
              Select target date to compute monthly savings. Marking monthly checks automatically deducts from your Lifestyle Pool.
            </p>

            <form onSubmit={handleAddGoalPlan} style={{ marginTop: "1rem" }}>
              <div className="input-group" style={{ marginTop: 0 }}>
                <input
                  type="text"
                  placeholder="Event or goal title (e.g. Goa Trip)"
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
                  onClick={(e) => e.currentTarget.showPicker?.()}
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
                  gap: "0.85rem",
                  marginTop: "1rem",
                  padding: "1rem 1.25rem",
                  borderRadius: "18px",
                  background: "rgba(5, 8, 17, 0.92)",
                  border: "2px solid rgba(251, 191, 36, 0.35)",
                }}
              >
                <div>
                  <div style={{ fontSize: "0.76rem", color: "#94a3b8", fontWeight: 800 }}>
                    MONTHLY SAVING ({goalMonthsCount}{" "}
                    {goalMonthsCount === 1 ? "MONTH" : "MONTHS"})
                  </div>
                  <div style={{ fontSize: "1.45rem", fontWeight: 900, color: "#fbbf24", marginTop: "0.15rem" }}>
                    {formatINR(monthlySaveNeeded)} / month
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={parsedGoalAmount <= 0 || !goalDate}
                  className="btn-primary"
                >
                  <Plus size={18} /> Add Goal
                </button>
              </div>
            </form>
          </div>

          <div className="neon-card">
            <h2 className="card-title" style={{ marginBottom: "0.95rem" }}>
              Saved Goals & Monthly Checkmarks
            </h2>

            {savedGoals.length === 0 ? (
              <div style={{ fontSize: "0.88rem", color: "#94a3b8", textAlign: "center", padding: "1.5rem" }}>
                No goals added yet. Pick a target amount and date on the calendar to start tracking.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {savedGoals.map((g) => {
                  const completedCount = g.checks.filter((c) => c.completed).length;
                  const progressPct = Math.round((completedCount / g.checks.length) * 100);
                  return (
                    <div
                      key={g.id}
                      style={{
                        background: "rgba(5, 8, 17, 0.88)",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                        borderRadius: "18px",
                        padding: "1.1rem",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "0.65rem",
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 800, fontSize: "1.02rem", color: "#f8fafc" }}>
                            {g.title}
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "#94a3b8", marginTop: "0.2rem" }}>
                            Target {formatINR(g.targetAmount)} • End Date:{" "}
                            {formatCalendarDate(g.targetDate)} • {formatINR(g.monthlySave)}/mo from Lifestyle
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveGoalPlan(g.id)}
                          className="pill-btn"
                          style={{ color: "#fb7185", borderColor: "rgba(244, 63, 94, 0.38)" }}
                          title="Delete goal"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      <div style={{ fontSize: "0.8rem", color: "#34d399", fontWeight: 800, marginTop: "0.75rem" }}>
                        Progress: {completedCount} / {g.checks.length} months paid ({progressPct}%)
                      </div>
                      <div className="xp-track" style={{ width: "100%", marginTop: "0.35rem" }}>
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
                            {c.completed && <Check size={14} />}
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
            <h2 className="card-title" style={{ marginBottom: "1rem" }}>
              Subscription & Fixed Balance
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
                <div className="stat-label">Fixed Balance Left</div>
                <div className="stat-value" style={{ color: "#f43f5e" }}>
                  {formatINR(budget.fixed_expenses_inr)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: MALAYALAM VOICE AI COACH */}
      {activeTab === "coach" && (
        <div style={{ maxWidth: "880px", margin: "0 auto" }}>
          <VoiceTracker
            salary={numericSalary}
            fixedExpenses={fixedExpenses}
            budget={budget}
            spentThisMonth={spentThisMonth}
            onBudgetRemapped={(updated) =>
              setBudget((prev) => ({
                fixed_expenses_inr:
                  Number(updated.fixed_expenses_inr ?? prev.fixed_expenses_inr) || 0,
                savings_investments_inr:
                  Number(updated.savings_investments_inr ?? prev.savings_investments_inr) ||
                  0,
                trip_lifestyle_inr:
                  Number(updated.trip_lifestyle_inr ?? prev.trip_lifestyle_inr) || 0,
                advice: updated.advice || prev.advice,
              }))
            }
            onTransactionAdded={({ transaction, fallbackXp = 25 }) => {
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