import React, { useState, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  Float,
  MeshDistortMaterial,
  Cylinder,
  Torus,
  Sparkles,
} from "@react-three/drei";
import {
  Bell,
  Wallet,
  TrendingUp,
  Plane,
  Sparkles as SparklesIcon,
  CheckCircle2,
} from "lucide-react";
import VoiceTracker from "./components/VoiceTracker";

// --- Interactive 3D Rupee Coin & Wealth Rings ---
function Wealth3DScene({ savingsRatio = 0.3 }) {
  const coinRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (coinRef.current) {
      coinRef.current.rotation.y = t * 1.1;
      coinRef.current.position.y = Math.sin(t * 2) * 0.15;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.6) * 0.2;
      ring1Ref.current.rotation.z = t * 0.5;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = -t * 0.4;
      ring2Ref.current.rotation.x = -Math.PI / 4;
    }
  });

  const scaleBoost = 1 + Math.min(0.35, savingsRatio * 0.5);

  return (
    <group scale={scaleBoost}>
      <Sparkles count={45} scale={5} size={2.2} speed={0.4} color="#34d399" />

      <Float speed={2.5} rotationIntensity={0.4} floatIntensity={0.6}>
        {/* 3D Gold Rupee Coin */}
        <mesh ref={coinRef} rotation={[Math.PI / 2, 0, 0]}>
          <Cylinder args={[1.05, 1.05, 0.22, 48]}>
            <meshStandardMaterial
              color="#fbbf24"
              metalness={0.88}
              roughness={0.18}
            />
          </Cylinder>
        </mesh>

        {/* Inner Emerald Core */}
        <mesh>
          <sphereGeometry args={[0.45, 32, 32]} />
          <MeshDistortMaterial
            color="#10b981"
            distort={0.35}
            speed={2.2}
            roughness={0.2}
            metalness={0.7}
          />
        </mesh>
      </Float>

      {/* Orbiting Neon Rings */}
      <mesh ref={ring1Ref}>
        <Torus args={[1.75, 0.04, 16, 80]}>
          <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.8} />
        </Torus>
      </mesh>

      <mesh ref={ring2Ref}>
        <Torus args={[2.15, 0.03, 16, 80]}>
          <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.6} />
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

  const [subscriptions, setSubscriptions] = useState([
    { id: 1, name: "JioFiber Postpaid", amount: 1178, due: "Monthly • 6th", paid: false },
    { id: 2, name: "Disney+ Hotstar Super", amount: 899, due: "Monthly • 8th", paid: false },
    { id: 3, name: "Spotify Duo India", amount: 149, due: "Monthly • 10th", paid: false },
  ]);

  const numericSalary = Math.max(0, Number(salaryInput) || 0);

  const formatINR = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const formatCompactINR = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(val || 0);
  };

  const handleEarnXp = (points) => {
    setGamification((prev) => {
      const nextXp = prev.xp + (Number(points) || 0);
      return { xp: nextXp, level: Math.floor(nextXp / 500) + 1 };
    });
  };

  const handleAnalyzeSalary = async (customSalary) => {
    const targetSalary =
      typeof customSalary === "number" ? customSalary : numericSalary;

    if (!Number.isFinite(targetSalary) || targetSalary <= 0) {
      setStatusMsg("Please enter a valid positive salary in INR.");
      return;
    }

    setOptimizing(true);
    setStatusMsg("Optimizing budget with Gemini AI...");

    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze-salary/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ salary: targetSalary }),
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
      const needs = Math.round(targetSalary * 0.5);
      const savings = Math.round(targetSalary * 0.3);
      const lifestyle = targetSalary - needs - savings;

      setBudget({
        needs_expenses_inr: needs,
        savings_investments_inr: savings,
        trip_lifestyle_inr: lifestyle,
        advice: `50/30/20 Split for ${formatCompactINR(targetSalary)}: Allocate ${formatINR(savings)} toward SIPs/Savings and keep Needs within ${formatINR(needs)}.`,
      });
      setStatusMsg("Calculated using local 50/30/20 engine.");
    } finally {
      setOptimizing(false);
    }
  };

  const handleBudgetRemapped = (updated) => {
    if (!updated || typeof updated !== "object") return;
    setBudget((prev) => ({
      needs_expenses_inr:
        Number(updated.needs_expenses_inr ?? prev.needs_expenses_inr) || 0,
      savings_investments_inr:
        Number(updated.savings_investments_inr ?? prev.savings_investments_inr) || 0,
      trip_lifestyle_inr:
        Number(updated.trip_lifestyle_inr ?? prev.trip_lifestyle_inr) || 0,
      advice: updated.advice || prev.advice,
    }));
  };

  const handleTransactionAdded = ({ transaction, fallbackXp = 20 }) => {
    const amt = Math.max(0, Number(transaction?.amount) || 0);
    if (amt > 0 && transaction?.category === "EXPENSE") {
      setSpentThisMonth((prev) => prev + amt);
    }
    handleEarnXp(fallbackXp);
  };

  const toggleSubscription = (sub) => {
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

  const xpProgress = ((gamification.xp % 500) / 500) * 100;
  const savingsRatio =
    numericSalary > 0 ? budget.savings_investments_inr / numericSalary : 0.3;

  return (
    <div className="app-container">
      {/* Top Bar */}
      <header className="top-nav">
        <div>
          <h1 className="brand-title">RupeeVerse AI</h1>
          <p className="brand-subtitle">
            3D Personal Wealth Command Center • INR (₹) & Malayalam Voice AI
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

      {/* Main Dashboard Grid */}
      <div className="main-grid">
        {/* Left Column: 3D Wealth + Salary Allocator + Subscriptions */}
        <div className="col-stack">
          {/* 3D Interactive Vault & Live Summary */}
          <div className="neon-card">
            <div className="card-header">
              <h2 className="card-title">
                <SparklesIcon size={19} color="#fbbf24" />
                3D Wealth Vault & Live Overview
              </h2>
              <span style={{ fontSize: "0.78rem", color: "#34d399", fontWeight: 700 }}>
                Drag 3D Coin to Rotate
              </span>
            </div>

            <div className="canvas-wrapper">
              <Canvas camera={{ position: [0, 0, 5.2], fov: 48 }}>
                <ambientLight intensity={0.7} />
                <pointLight position={[6, 6, 6]} intensity={1.5} color="#fbbf24" />
                <pointLight position={[-6, -4, 4]} intensity={1.2} color="#22d3ee" />
                <Wealth3DScene savingsRatio={savingsRatio} />
              </Canvas>
            </div>

            <div className="metrics-3">
              <div className="stat-tile">
                <div className="stat-label">Monthly Income</div>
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
                <div className="stat-label">Paid Subscriptions</div>
                <div className="stat-value" style={{ color: "#10b981" }}>
                  {formatINR(paidSubsTotal)}
                </div>
              </div>
            </div>
          </div>

          {/* AI Salary Budget Allocator */}
          <div className="neon-card">
            <div className="card-header">
              <h2 className="card-title">
                <Wallet size={19} color="#10b981" />
                AI Monthly Salary Allocator (INR)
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
                onClick={() => handleAnalyzeSalary()}
                className="btn-primary"
              >
                {optimizing ? "Optimizing..." : "Optimize Budget"}
              </button>
            </div>

            <div className="metrics-3">
              <div className="stat-tile">
                <div className="stat-label">Needs & Essentials (50%)</div>
                <div className="stat-value" style={{ color: "#fb7185" }}>
                  {formatINR(budget.needs_expenses_inr)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">
                  <TrendingUp size={13} style={{ display: "inline", marginRight: 4 }} />
                  Savings & SIP (30%)
                </div>
                <div className="stat-value" style={{ color: "#34d399" }}>
                  {formatINR(budget.savings_investments_inr)}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">
                  <Plane size={13} style={{ display: "inline", marginRight: 4 }} />
                  Trips & Lifestyle (20%)
                </div>
                <div className="stat-value" style={{ color: "#fbbf24" }}>
                  {formatINR(budget.trip_lifestyle_inr)}
                </div>
              </div>
            </div>

            <div className="ai-box">{budget.advice}</div>
            {statusMsg && (
              <div style={{ marginTop: "0.65rem", fontSize: "0.8rem", color: "#94a3b8" }}>
                {statusMsg}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Malayalam Voice AI Advisor + Subscriptions */}
        <div className="col-stack">
          <VoiceTracker
            salary={numericSalary}
            budget={budget}
            spentThisMonth={spentThisMonth}
            onBudgetRemapped={handleBudgetRemapped}
            onTransactionAdded={handleTransactionAdded}
          />

          <div className="neon-card">
            <div className="card-header">
              <h2 className="card-title">
                <Bell size={19} color="#f43f5e" />
                Recurring Subscriptions
              </h2>
              <span style={{ fontSize: "0.78rem", color: "#94a3b8" }}>
                +25 XP per payment
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
              {subscriptions.map((sub) => (
                <div key={sub.id} className="sub-row">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{sub.name}</div>
                    <div style={{ fontSize: "0.78rem", color: "#94a3b8" }}>{sub.due}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.9rem" }}>
                    <span style={{ fontWeight: 800, color: "#f8fafc" }}>
                      {formatINR(sub.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleSubscription(sub)}
                      className="pill-btn"
                      style={{
                        background: sub.paid ? "rgba(16, 185, 129, 0.2)" : undefined,
                        borderColor: sub.paid ? "#10b981" : undefined,
                        color: sub.paid ? "#34d399" : undefined,
                      }}
                    >
                      <CheckCircle2 size={14} />
                      {sub.paid ? "Paid" : "Mark Paid"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}