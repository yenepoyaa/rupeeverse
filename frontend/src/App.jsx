import React, { useState, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Float, MeshDistortMaterial, Sphere } from "@react-three/drei";
import {
  Bell, LayoutDashboard, Bot, Settings, PieChart,
  ShieldCheck, AlertCircle
} from "lucide-react";
import VoiceTracker from "./components/VoiceTracker";

function MascotMorphic() {
  const meshRef = useRef();
  useFrame((state) => {
    if (!meshRef.current) return;
    const time = state.clock.getElapsedTime();
    meshRef.current.rotation.x = Math.sin(time / 4) * 0.5;
    meshRef.current.rotation.y = Math.sin(time / 3) * 0.5;
  });

  return (
    <group>
      <Float speed={3} rotationIntensity={1} floatIntensity={1}>
        <mesh ref={meshRef}>
          <Sphere args={[1.5, 64, 64]}>
            <MeshDistortMaterial
              color="#34d399"
              distort={0.4}
              speed={2}
              roughness={0.2}
              metalness={0.8}
            />
          </Sphere>
        </mesh>
        <mesh>
          <Sphere args={[0.5, 32, 32]}>
            <meshBasicMaterial color="#fbbf24" wireframe />
          </Sphere>
        </mesh>
      </Float>
      <OrbitControls enableZoom={false} autoRotate autoRotateSpeed={2} />
    </group>
  );
}

const API_BASE_URL = "https://rupeeverse-backend.onrender.com";

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [salaryInput, setSalaryInput] = useState("");
  const [optimizing, setOptimizing] = useState(false);
  const [aiStatus, setAiStatus] = useState("");

  const [budget, setBudget] = useState({
    needs_expenses_inr: 0,
    savings_investments_inr: 0,
    trip_lifestyle_inr: 0,
    advice: "നിങ്ങളുടെ പ്രതിമാസ വരുമാനം നൽകി ബഡ്ജറ്റ് ഒപ്റ്റിമൈസ് ചെയ്യുക.",
  });

  const [gamification, setGamification] = useState({ xp: 350, level: 1 });
  const [spentThisMonth, setSpentThisMonth] = useState(0);

  const [subscriptions, setSubscriptions] = useState([
    { id: 1, name: "ഉപകരണ വാടക", amount: 1178, due: "മാസംതോറും • 6", paid: false },
    { id: 2, name: "സ്ട്രീമിംഗ്", amount: 899, due: "മാസംതോറും • 8", paid: false },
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

  const handleEarnXp = (amount) => {
    setGamification((prev) => {
      const nextXp = prev.xp + (Number(amount) || 0);
      return { xp: nextXp, level: Math.floor(nextXp / 500) + 1 };
    });
  };

  const handleAnalyzeSalary = async (customAmount) => {
    const targetSalary = typeof customAmount === "number" ? customAmount : numericSalary;
    if (!Number.isFinite(targetSalary) || targetSalary <= 0) {
      setAiStatus("ദയവായി സാധുവായ ഒരു തുക നൽകുക.");
      return;
    }

    setOptimizing(true);
    setAiStatus("റുപ്പി വേഴ്സ് AI മായി ബന്ധപ്പെടുന്നു...");

    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze-salary/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ salary: targetSalary }),
      });

      if (!response.ok) throw new Error("ബാക്ക്എൻഡ് പിശക്");
      const data = await response.json();

      setBudget({
        needs_expenses_inr: Number(data.needs_expenses_inr) || 0,
        savings_investments_inr: Number(data.savings_investments_inr) || 0,
        trip_lifestyle_inr: Number(data.trip_lifestyle_inr) || 0,
        advice: data.advice || "വിശകലനം പൂർത്തിയായി.",
      });
      setAiStatus("ജെമിനി AI ഉപയോഗിച്ച് ബഡ്ജറ്റ് പുതുക്കി!");
      handleEarnXp(30);
    } catch (error) {
      console.error("API Error:", error);
      const expenses = Math.round(targetSalary * 0.5);
      const savings = Math.round(targetSalary * 0.3);
      const lifestyle = targetSalary - expenses - savings;

      setBudget({
        needs_expenses_inr: expenses,
        savings_investments_inr: savings,
        trip_lifestyle_inr: lifestyle,
        advice: `50/30/20 കണക്കുകൂട്ടൽ: ${formatCompactINR(targetSalary)} വരുമാനത്തിൽ ${formatINR(savings)} നിക്ഷേപത്തിനായി മാറ്റിവെക്കുക.`,
      });
      setAiStatus("ഓഫ്‌ലൈൻ കണക്കുകൂട്ടൽ ഉപയോഗിച്ചു.");
    } finally {
      setOptimizing(false);
    }
  };

  const handleBudgetRemapped = (newBudget) => {
    if (!newBudget || typeof newBudget !== "object") return;
    setBudget((prev) => ({
      needs_expenses_inr: Number(newBudget.needs_expenses_inr ?? prev.needs_expenses_inr) || 0,
      savings_investments_inr: Number(newBudget.savings_investments_inr ?? prev.savings_investments_inr) || 0,
      trip_lifestyle_inr: Number(newBudget.trip_lifestyle_inr ?? prev.trip_lifestyle_inr) || 0,
      advice: newBudget.advice || prev.advice,
    }));
  };

  const handleTransactionAdded = ({ transaction, fallbackXp = 20 }) => {
    const amt = Math.max(0, Number(transaction?.amount) || 0);
    if (amt > 0 && transaction?.category === "EXPENSE") {
      setSpentThisMonth((prev) => prev + amt);
    }
    handleEarnXp(fallbackXp);
  };

  const paidSubs = subscriptions
    .filter((sub) => sub.paid)
    .reduce((sum, sub) => sum + (Number(sub.amount) || 0), 0);
  const xpProgress = ((gamification.xp % 500) / 500) * 100;

  return (
    <div className="bg-slate-950 min-h-screen text-slate-100 font-sans pb-16">
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-slate-800 p-4 flex flex-wrap justify-between items-center gap-3 shadow-lg">
        <div>
          <h1 className="text-xl sm:text-2xl font-black bg-gradient-to-r from-emerald-400 to-amber-400 bg-clip-text text-transparent flex items-center gap-2">
            🪙 RupeeVerse AI
          </h1>
          <p className="text-xs text-slate-400">Next-Gen Malayalam Wealth & AI Command Center</p>
        </div>

        <div className="bg-slate-950/60 border border-slate-700/50 rounded-2xl px-3 py-2 flex items-center gap-3">
          <span className="bg-emerald-500/20 text-emerald-400 font-bold px-2.5 py-1 rounded-lg text-xs">
            LVL {gamification.level}
          </span>
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">Rupee Master XP</div>
            <div className="font-black text-xs text-amber-400">
              {gamification.xp} / {gamification.level * 500} XP
            </div>
            <div className="w-24 bg-slate-800 h-1.5 rounded-full mt-1 overflow-hidden">
              <div
                className="bg-gradient-to-r from-emerald-400 to-amber-400 h-full transition-all duration-300"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      <nav className="flex justify-center gap-2 my-5 px-3 flex-wrap">
        {[
          { id: "dashboard", label: "ഡാഷ്‌ബോർഡ്", icon: LayoutDashboard },
          { id: "analysis", label: "ബഡ്ജറ്റ് അനലൈസർ", icon: PieChart },
          { id: "ai-advisor", label: "AI ഉപദേഷ്ടാവ്", icon: Bot },
          { id: "settings", label: "ക്രമീകരണങ്ങൾ", icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 sm:px-6 sm:py-3 rounded-full font-bold text-xs sm:text-sm transition-all duration-300 ${
                isActive
                  ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25 scale-105"
                  : "bg-slate-900 border border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </nav>

      <main className="max-w-7xl mx-auto px-4 mt-4">
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center bg-slate-900/50 p-6 rounded-3xl border border-slate-800">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black mb-3">നിങ്ങളുടെ സാമ്പത്തിക അവലോകനം</h2>
                <p className="text-slate-400 text-sm mb-6">
                  പ്രതിമാസ ചെലവുകൾ, സബ്‌സ്‌ക്രിപ്ഷനുകൾ, ബഡ്ജറ്റ് ലക്ഷ്യങ്ങൾ എന്നിവ ഒരൊറ്റ സ്ഥലത്ത് നിരീക്ഷിക്കുക.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                    <span className="text-slate-400 text-xs block mb-1">ഈ മാസത്തെ ചെലവ്</span>
                    <span className="text-lg sm:text-xl font-bold text-rose-400">
                      {formatINR(spentThisMonth)}
                    </span>
                  </div>
                  <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                    <span className="text-slate-400 text-xs block mb-1">അടച്ച സബ്‌സ്‌ക്രിപ്ഷൻ</span>
                    <span className="text-lg sm:text-xl font-bold text-emerald-400">
                      {formatINR(paidSubs)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="h-64 sm:h-80 w-full relative">
                <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
                  <ambientLight intensity={0.6} />
                  <directionalLight position={[10, 10, 5]} intensity={1} />
                  <MascotMorphic />
                </Canvas>
              </div>
            </div>

            <div className="bg-slate-900/60 p-6 rounded-3xl border border-slate-800">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Bell className="text-rose-400" size={20} /> സബ്‌സ്‌ക്രിപ്ഷനുകൾ
              </h3>
              <div className="space-y-3">
                {subscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex justify-between items-center bg-slate-950/40 p-4 rounded-2xl border border-slate-800"
                  >
                    <div>
                      <span className="block font-bold text-sm sm:text-base">{sub.name}</span>
                      <span className="text-xs text-slate-400">{sub.due}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-bold text-sm sm:text-base">{formatINR(sub.amount)}</span>
                      <input
                        type="checkbox"
                        checked={sub.paid}
                        onChange={() => {
                          const nextPaid = !sub.paid;
                          setSubscriptions(
                            subscriptions.map((s) =>
                              s.id === sub.id ? { ...s, paid: nextPaid } : s
                            )
                          );
                          if (nextPaid) {
                            setSpentThisMonth((prev) => prev + sub.amount);
                            handleEarnXp(25);
                          } else {
                            setSpentThisMonth((prev) => Math.max(0, prev - sub.amount));
                          }
                        }}
                        className="w-5 h-5 accent-emerald-500 rounded cursor-pointer"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "analysis" && (
          <div className="max-w-2xl mx-auto bg-slate-900/60 p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6">
            <h2 className="text-xl sm:text-2xl font-black text-center">AI പ്രതിമാസ വരുമാന ബഡ്ജറ്റ് പ്ലാനർ</h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="number"
                value={salaryInput}
                onChange={(e) => setSalaryInput(e.target.value)}
                placeholder="പ്രതിമാസ വരുമാനം (₹) നൽകുക"
                className="flex-1 bg-slate-950 border border-slate-700 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                disabled={optimizing || numericSalary <= 0}
                onClick={() => handleAnalyzeSalary()}
                className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-6 py-3 rounded-2xl transition disabled:opacity-50"
              >
                {optimizing ? "വിശകലനം ചെയ്യുന്നു..." : "ഒപ്റ്റിമൈസ് ചെയ്യുക"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <span className="block text-xs text-slate-400 mb-1">അവശ്യ ചെലവുകൾ</span>
                <span className="text-lg font-bold text-rose-400">
                  {formatINR(budget.needs_expenses_inr)}
                </span>
              </div>
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <span className="block text-xs text-slate-400 mb-1">സേവിങ്സ് / നിക്ഷേപം</span>
                <span className="text-lg font-bold text-emerald-400">
                  {formatINR(budget.savings_investments_inr)}
                </span>
              </div>
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <span className="block text-xs text-slate-400 mb-1">യാത്ര / വിനോദം</span>
                <span className="text-lg font-bold text-amber-400">
                  {formatINR(budget.trip_lifestyle_inr)}
                </span>
              </div>
            </div>

            <div className="bg-emerald-950/20 border border-emerald-500/30 p-4 rounded-2xl text-emerald-200 text-sm">
              <span className="font-bold block mb-1">💡 AI ഉപദേശം:</span>
              {budget.advice}
            </div>

            {aiStatus && <div className="text-center text-xs text-slate-400">{aiStatus}</div>}
          </div>
        )}

        {activeTab === "ai-advisor" && (
          <div className="max-w-4xl mx-auto">
            <VoiceTracker
              salary={numericSalary}
              budget={budget}
              spentThisMonth={spentThisMonth}
              onBudgetRemapped={handleBudgetRemapped}
              onTransactionAdded={handleTransactionAdded}
            />
          </div>
        )}

        {activeTab === "settings" && (
          <div className="max-w-2xl mx-auto bg-slate-900/60 p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6">
            <h2 className="text-xl sm:text-2xl font-black">ക്രമീകരണങ്ങൾ</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <div>
                  <span className="block font-bold text-sm">ഡാറ്റാ സുരക്ഷ</span>
                  <span className="text-xs text-slate-400">എൻക്രിപ്റ്റഡ് API കണക്ഷൻ</span>
                </div>
                <ShieldCheck className="text-emerald-400" size={24} />
              </div>
              <div className="flex items-center justify-between bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <div>
                  <span className="block font-bold text-sm">AI മോഡൽ</span>
                  <span className="text-xs text-slate-400">Gemini Flash (മലയാളം വോയിസ് & ബഡ്ജറ്റ് അഡ്വൈസർ)</span>
                </div>
                <AlertCircle className="text-amber-400" size={24} />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}