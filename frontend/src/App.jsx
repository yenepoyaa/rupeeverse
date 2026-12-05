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
  Wallet,
  TrendingUp,
  Plane,
  Sparkles as SparklesIcon,
  CalendarPlus,
  Plus,
  Trash2,
} from "lucide-react";
import VoiceTracker from "./components/VoiceTracker";
import SubscriptionManager from "./components/SubscriptionManager";

// --- 3D Finance / Rupee Sculpture ---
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
        {/* Faceted 3D Finance Crystal Core */}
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

        {/* Central Rupee Emblem */}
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

      {/* 3D Orbital Finance Rings */}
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

export default function App() {
  const [salaryInput, setSalaryInput] = useState("");
  const [optimizing, setOptimizing] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const [budget, setBudget] = useState({
    needs_expenses_inr: 0,
    savings_investments_inr: 0,
    trip_lifestyle_inr: 0,
    advice: "Enter your monthly salary in INR to generate an AI-optimized 50/30/20 allocation.",
  });

  const [gamification, setGamification] = useState({ xp: 350, level: 1 });
  const [spentThisMonth, setSpentThisMonth] = useState(0);

  // Subscriptions State
  const [subscriptions, setSubscriptions] = useState([
    { id: 1, name: "JioFiber Postpaid", amount: 1178, due: "Monthly • 6th", paid: false },
    { id: 2, name: "Disney+ Hotstar Super", amount: 899, due: "Monthly • 8th", paid: false },
  ]);

  // Goal / Event Monthly Savings Calculator (No extra returns assumed)
  const [goalTitle, setGoalTitle] = useState("");
  const [goalTargetAmount, setGoalTargetAmount] = useState("");
  const [goalMonths, setGoalMonths] = useState("3");
  const [savedGoals, setSavedGoals] = useState([]);

  const numericSalary = Math.max(0, Number(salaryInput) || 0);
  const parsedGoalAmount = Math.max(0, Number(goalTargetAmount) || 0);
  const parsedGoalMonths = Math.max(1, parseInt(goalMonths, 10) || 1);
  const monthlyNeededForGoal =
    parsedGoalAmount > 0 ? Math.ceil(parsedGoalAmount / parsedGoalMonths) : 0;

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

  const handleAnalyzeSalary = async () => {
    if (!Number.isFinite(numericSalary) || numericSalary <= 0) {
      setStatusMsg("Please enter a valid positive salary in INR.");
      return;
    }

    setOptimizing(true);
    setStatusMsg("Optimizing budget with Gemini AI...");

    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze-salary/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ salary: numericSalary }),
      });

      if (!response.ok) throw new Error("Backend request failed");
      const data = await response.json();

      setBudget({
        needs_expenses_inr: Number(data.needs_expenses_inr) || 0,
        savings_investments_inr: Number(data.savings_investments_inr) || 0,
        trip_lifestyle_inr: Number(data.trip_lifestyle_inr) || 0,
        advice: data.advice || "AI budget allocation updated.",
      });
      setStatusMsg("Budget optimized via Gemini AI (+30 XP)");
      handleEarnXp(30);
    } catch (error) {
      const needs = Math.round(numericSalary * 0.5);
      const savings = Math.round(numericSalary * 0.3);
      const lifestyle = numericSalary - needs - savings;

      setBudget({
        needs_expenses_inr: needs,
        savings_investments_inr: savings,
        trip_lifestyle_inr: lifestyle,
        advice: `50/30/20 plan: Needs ${formatINR(needs)}, Savings ${formatINR(savings)}, Lifestyle ${formatINR(lifestyle)}.`,
      });
      setStatusMsg("Calculated using 50/30/20 rule.");
    } finally {
      setOptimizing(false);
    }
  };

  const handleAddGoalPlan = (e) => {
    e.preventDefault();
    if (parsedGoalAmount <= 0 || parsedGoalMonths <= 0) return;

    const newGoal = {
      id: Date.now(),
      title: goalTitle.trim() || "Upcoming Plan",
      targetAmount: parsedGoalAmount,
      months: parsedGoalMonths,
      monthlySave: Math.ceil(parsedGoalAmount / parsedGoalMonths),
    };

    setSavedGoals((prev) => [newGoal, ...prev]);
    setGoalTitle("");
    setGoalTargetAmount("");
    setGoalMonths("3");
    handleEarnXp(20);
  };

  const handleRemoveGoalPlan = (id) => {
    setSavedGoals((prev) => prev.filter((item) => item.id !== id));
  };

  // Subscription CRUD handlers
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

  const totalMonthlyGoalCommitment = savedGoals.reduce(
    (sum, g) => sum + g.monthlySave,
    0
  );

  const xpProgress = ((gamification.xp % 500) / 500) * 100;

  return (
    <div className="app-container">
      {/* Header */}
      <header className="top-nav">
        <div>
          <h1 className="brand-title">RupeeVerse AI</h1>
          <p className="brand-subtitle">
            3D Rupee Finance Hub • Goal Savings Planner • Malayalam Voice AI Coach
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

      {/* Main 2-Column Grid */}
      <div className="main-grid">
        {/* Left Column: 3D Rupee Sculpture + Salary Allocator + Subscriptions */}
        <div className="col-stack">
          <div className="neon-card">
            <div className="card-header">
              <h2 className="card-title">
                <SparklesIcon size={19} color="#fbbf24" />
                3D Rupee Vault
              </h2>
              <span style={{ fontSize: "0.78rem", color: "#34d399", fontWeight: 700 }}>
                Interactive 3D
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
                <div className="stat-label">Monthly Goal Save</div>
                <div className="stat-value" style={{ color: "#fbbf24" }}>
                  {formatINR(totalMonthlyGoalCommitment)}
                </div>
              </div>
            </div>
          </div>

          <div className="neon-card">
            <div className="card-header">
              <h2 className="card-title">
                <Wallet size={19} color="#10b981" />
                AI Monthly Salary Allocator
              </h2>
            </div>

            <div className="input-group">
              <input
                type="number"
                value={salaryInput}
                onChange={(e) => setSalaryInput(e.target.value)}
                placeholder="Enter monthly salary in ₹"
                className="clean-input"
              />
              <button
                type="button"
                disabled={optimizing || numericSalary <= 0}
                onClick={handleAnalyzeSalary}
                className="btn-primary"
              >
                {optimizing ? "Optimizing..." : "Optimize"}
              </button>
            </div>

            <div className="metrics-3">
              <div className="stat-tile">
                <div className="stat-label">Needs (50%)</div>
                <div className="stat-value" style={{ color: "#fb7185" }}>
                  {formatINR(budget.needs_expenses_inr)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">
                  <TrendingUp size={13} style={{ display: "inline", marginRight: 4 }} />
                  Savings (30%)
                </div>
                <div className="stat-value" style={{ color: "#34d399" }}>
                  {formatINR(budget.savings_investments_inr)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">
                  <Plane size={13} style={{ display: "inline", marginRight: 4 }} />
                  Lifestyle (20%)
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

          <SubscriptionManager
            subscriptions={subscriptions}
            onAdd={handleAddSub}
            onEdit={handleEditSub}
            onDelete={handleDeleteSub}
            onTogglePaid={handleToggleSubPaid}
          />
        </div>

        {/* Right Column: Malayalam Voice AI Coach + Goal Savings Calculator */}
        <div className="col-stack">
          <VoiceTracker
            salary={numericSalary}
            budget={budget}
            spentThisMonth={spentThisMonth}
            onBudgetRemapped={(updated) =>
              setBudget((prev) => ({
                needs_expenses_inr: Number(updated.needs_expenses_inr ?? prev.needs_expenses_inr) || 0,
                savings_investments_inr: Number(updated.savings_investments_inr ?? prev.savings_investments_inr) || 0,
                trip_lifestyle_inr: Number(updated.trip_lifestyle_inr ?? prev.trip_lifestyle_inr) || 0,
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

          {/* Goal / Event Monthly Savings Calculator (Direct target / months, no extra returns) */}
          <div className="neon-card">
            <div className="card-header">
              <h2 className="card-title">
                <CalendarPlus size={19} color="#fbbf24" />
                Event & Goal Savings Planner
              </h2>
              <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                Paid subs: {formatINR(paidSubsTotal)}
              </span>
            </div>

            <p style={{ fontSize: "0.83rem", color: "#94a3b8" }}>
              Plan any upcoming event or trip over N months and see how much to save each month from your salary (exact target split, no extra returns).
            </p>

            <form onSubmit={handleAddGoalPlan} style={{ marginTop: "0.85rem" }}>
              <div className="input-group" style={{ marginTop: 0 }}>
                <input
                  type="text"
                  placeholder="Event / Goal name (optional)"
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
                  type="number"
                  min="1"
                  max="120"
                  placeholder="Months (e.g., 3)"
                  value={goalMonths}
                  onChange={(e) => setGoalMonths(e.target.value)}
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
                  <div style={{ fontSize: "0.74rem", color: "#94a3b8", fontWeight: 700 }}>
                    MONTHLY SAVING NEEDED ({parsedGoalMonths} {parsedGoalMonths === 1 ? "MONTH" : "MONTHS"})
                  </div>
                  <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "#fbbf24" }}>
                    {formatINR(monthlyNeededForGoal)} / month
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={parsedGoalAmount <= 0}
                  className="btn-primary"
                >
                  <Plus size={16} /> Add
                </button>
              </div>
            </form>

            {savedGoals.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", marginTop: "1rem" }}>
                {savedGoals.map((g) => (
                  <div key={g.id} className="sub-row">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>{g.title}</div>
                      <div style={{ fontSize: "0.76rem", color: "#94a3b8" }}>
                        Target {formatINR(g.targetAmount)} in {g.months}{" "}
                        {g.months === 1 ? "month" : "months"}
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                      <span style={{ fontWeight: 800, color: "#34d399", fontSize: "0.92rem" }}>
                        {formatINR(g.monthlySave)}/mo
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveGoalPlan(g.id)}
                        className="pill-btn"
                        style={{ color: "#fb7185", borderColor: "rgba(244, 63, 94, 0.3)" }}
                        title="Remove"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}