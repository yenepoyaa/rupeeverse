import React, { useState, useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Float, MeshDistortMaterial, Sphere } from "@drei";
import * as THREE from "three";
import {
  Wallet, TrendingUp, Plane, Bell, Sparkles, Pencil, Check,
  Plus, Trash2, LayoutDashboard, Bot, Settings, PieChart,
  RefreshCw, Send, ShieldCheck, AlertCircle
} from "lucide-react";

// --- Three.js 3D Mascot Component ---
function MascotMorphic() {
  const meshRef = useRef();
  useFrame((state) => {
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
              attach="material"
              distort={0.4}
              speed={2}
              roughness={0.2}
              metalness={0.8}
            />
          </Sphere>
        </mesh>
        {/* Inner coreglow */}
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

  // Financial State
  const [budget, setBudget] = useState({
    needs_expenses_inr: 0,
    savings_investments_inr: 0,
    trip_lifestyle_inr: 0,
    advice: "നിങ്ങളുടെ പ്രതിമാസ വരുമാനം നൽകി ബഡ്ജറ്റ് ഒപ്റ്റിമൈസ് ചെയ്യുക.",
  });

  const [gamification, setGamification] = useState({ xp: 350, level: 1 });
  const [spentThisMonth, setSpentThisMonth] = useState(0);

  const [subscriptions, setSubscriptions] = useState([
    { id: 1, name: "ഉപകരണ വാടക", amount: 1178, due: "മാരിതോറും • 6", paid: false },
    { id: 2, name: "സ്ട്രീമിംഗ്", amount: 899, due: "മാരിതോറും • 8", paid: false },
  ]);

  // AI Chat State (Malayalam Advisor)
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "നമസ്കാരം! ഞാൻ നിങ്ങളുടെ റുപ്പി വേഴ്സ് മലയാളം സാമ്പത്തിക ഉപദേഷ്ടാവാണ്. നിങ്ങളുടെ ബഡ്ജറ്റ്, അധികച്ചെലവുകൾ അല്ലെങ്കിൽ പണം പുനഃക്രമീകരിക്കുന്നതിനെക്കുറിച്ച് എന്തും ചോദിക്കാം."
    }
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);

  const numericSalary = Math.max(0, Number(salaryInput) || 0);

  // Helper Formatters
  const formatINR = (val) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
  };

  const formatCompactINR = (val) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1 }).format(val);
  };

  // ----------------------------------------------------
  // AI SALARY ANALYSIS (Backend Integration)
  // ----------------------------------------------------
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
    } catch (error) {
      console.error("API Error:", error);
      const expenses = Math.round(targetSalary * 0.5);
      const savings = Math.round(targetSalary * 0.3);
      const lifestyle = targetSalary - expenses - savings;

      setBudget({
        needs_expenses_inr: expenses,
        savings_investments_inr: savings,
        trip_lifestyle_inr: lifestyle,
        advice: `50/30/20 അടിസ്ഥാന കണക്കുകൂട്ടൽ: ${formatCompactINR(targetSalary)} രൂപയിൽ ${formatINR(savings)} നിക്ഷേപത്തിനായി മാറ്റിവെക്കുക.`,
      });
      setAiStatus("ഓഫ്‌ലൈൻ കണക്കുകൂട്ടൽ ഉപയോഗിച്ചു.");
    } finally {
      setOptimizing(false);
    }
  };

  // ----------------------------------------------------
  // MALAYALM AI ADVISOR CHAT (System Instructions Applied)
  // ----------------------------------------------------
  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || isAiTyping) return;

    const userText = inputMessage;
    setInputMessage("");
    setMessages((prev) => [...prev, { role: "user", content: userText }]);
    setIsAiTyping(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userText,
          context: {
            current_salary: numericSalary,
            current_budget: budget,
            current_spending: spentThisMonth
          }
        }),
      });

      let aiReply = "ക്ഷമിക്കണം, എനിക്ക് ഇപ്പോൾ മറുപടി നൽകാൻ സാധിക്കുന്നില്ല.";
      if (response.ok) {
        const data = await response.json();
        aiReply = data.reply;
      }
      setMessages((prev) => [...prev, { role: "assistant", content: aiReply }]);
    } catch (err) {
      console.error("Chat Error:", err);
      setMessages((prev) => [...prev, {
        role: "assistant",
        content: "സിസ്റ്റം തകരാർ സംഭവിച്ചു. ദയവായി അല്പം കഴിഞ്ഞ് ശ്രമിക്കുക."
      }]);
    } finally {
      setIsAiTyping(false);
    }
  };

  const handleEarnXp = (amount) => {
    setGamification((prev) => {
      const nextXp = prev.xp + amount;
      return { xp: nextXp, level: Math.floor(nextXp / 500) + 1 };
    });
  };

  const totalSubs = subscriptions.reduce((sum, sub) => sum + (Number(sub.amount) || 0), 0);
  const paidSubs = subscriptions.filter((sub) => sub.paid).reduce((sum, sub) => sum + (Number(sub.amount) || 0), 0);
  const xpProgress = ((gamification.xp % 500) / 500) * 100;

  return (
    <div className="app-shell bg-slate-950 min-h-screen text-slate-100 font-sans pb-12">
      {/* Top Header */}
      <header className="glass-card top-header sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-slate-800 p-4 flex justify-between items-center shadow-lg">
        <div>
          <h1 className="brand-title text-2xl font-black bg-gradient-to-r from-emerald-400 to-amber-400 bg-clip-text text-transparent flex items-center gap-2">
            🪙 RupeeVerse AI
          </h1>
          <p className="brand-sub text-xs text-slate-400">Next-Gen Malayalam Wealth & AI Command Center</p>
        </div>

        {/* XP Badge */}
        <div className="xp-badge bg-slate-950/60 border border-slate-700/50 rounded-2xl p-3 flex items-center gap-3">
          <span className="lvl-chip bg-emerald-500/20 text-emerald-400 font-bold px-2.5 py-1 rounded-lg text-sm">
            LVL {gamification.level}
          </span>
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">Rupee Master XP</div>
            <div className="font-black text-sm text-amber-400">{gamification.xp} / {gamification.level * 500} XP</div>
            <div className="w-24 bg-slate-800 h-1.5 rounded-full mt-1 overflow-hidden">
              <div className="bg-gradient-to-r from-emerald-400 to-amber-400 h-full transition-all duration-300" style={{ width: `${xpProgress}%` }} />
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="flex justify-center gap-2 my-6 px-4 flex-wrap">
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
              className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold text-sm transition-all duration-300 ${
                isActive
                  ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25 scale-105"
                  : "bg-slate-900 border border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon size={18} />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Tab Content Container */}
      <main className="max-w-7xl mx-auto px-4 mt-6">
        {/* TAB 1: DASHBOARD */}
        {activeTab === "dashboard" && (
          <div className="space-y-6 animate-fadeIn">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center bg-slate-900/40 p-6 rounded-3xl border border-slate-800">
              <div>
                <h2 className="text-3xl font-black mb-4">നിങ്ങളുടെ സാമ്പത്തിക അവലോകനം</h2>
                <p className="text-slate-400 mb-6">
                  നിങ്ങളുടെ പ്രതിമാസ ചെലവുകൾ, സബ്‌സ്‌ക്രിപ്ഷനുകൾ, ലക്ഷ്യങ്ങൾ എന്നിവ ഒരൊറ്റ സ്ഥലത്ത് നിരീക്ഷിക്കുക.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                    <span className="text-slate-400 text-xs block mb-1">ഈ മാസത്തെ ചെലവ്</span>
                    <span className="text-xl font-bold text-rose-400">{formatINR(spentThisMonth)}</span>
                  </div>
                  <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                    <span className="text-slate-400 text-xs block mb-1">ആകെ സബ്‌സ്‌ക്രിപ്ഷൻ</span>
                    <span className="text-xl font-bold text-emerald-400">{formatINR(paidSubs)}</span>
                  </div>
                </div>
              </div>
              <div className="h-80 w-full relative">
                <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
                  <ambientLight intensity={0.5} />
                  <directionalLight position={[10, 10, 5]} intensity={1} />
                  <MascotMorphic />
                </Canvas>
              </div>
            </div>

            {/* Subscriptions Section */}
            <div className="bg-slate-900/60 p-6 rounded-3xl border border-slate-800">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Bell className="text-rose-400" size={20} /> സബ്‌സ്‌ക്രിപ്ഷനുകൾ
              </h3>
              <div className="space-y-3">
                {subscriptions.map((sub) => (
                  <div key={sub.id} className="flex justify-between items-center bg-slate-950/40 p-4 rounded-2xl border border-slate-800">
                    <div>
                      <span className="block font-bold">{sub.name}</span>
                      <span className="text-xs text-slate-400">{sub.due}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-bold">{formatINR(sub.amount)}</span>
                      <input
                        type="checkbox"
                        checked={sub.paid}
                        onChange={() => {
                          const nextPaid = !sub.paid;
                          setSubscriptions(subscriptions.map(s => s.id === sub.id ? { ...s, paid: nextPaid } : s));
                          if (nextPaid) {
                            setSpentThisMonth(prev => prev + sub.amount);
                            handleEarnXp(25);
                          }
                        }}
                        className="w-6 h-6Accent-emerald-500 rounded"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: BUDGET ANALYSIS */}
        {activeTab === "analysis" && (
          <div className="max-w-2xl mx-auto bg-slate-900/60 p-8 rounded-3xl border border-slate-800 animate-fadeIn space-y-6">
            <h2 className="text-2xl font-black text-center mb-6">AI പ്രതിമാസ വരുമാന ബഡ്ജറ്റ് പ്ലാനർ</h2>
            <div className="flex gap-4">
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

            {/* Budget Breakdown Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <span className="block text-xs text-slate-400 mb-1">അവശ്യ ചെലവുകൾ</span>
                <span className="text-lg font-bold text-rose-400">{formatINR(budget.needs_expenses_inr)}</span>
              </div>
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <span className="block text-xs text-slate-400 mb-1">സേവിങ്സ് / നിക്ഷേപം</span>
                <span className="text-lg font-bold text-emerald-400">{formatINR(budget.savings_investments_inr)}</span>
              </div>
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <span className="block text-xs text-slate-400 mb-1">യാത്ര / വിനോദം</span>
                <span className="text-lg font-bold text-amber-400">{formatINR(budget.trip_lifestyle_inr)}</span>
              </div>
            </div>

            <div className="bg-emerald-950/20 border border-emerald-500/30 p-4 rounded-2xl text-emerald-200">
              <span className="font-bold block mb-1">💡 AI ഉപദേശം:</span>
              {budget.advice}
            </div>

            {aiStatus && <div className="text-center text-sm text-slate-400">{aiStatus}</div>}
          </div>
        )}

        {/* TAB 3: AI ADVISOR */}
        {activeTab === "ai-advisor" && (
          <div className="max-w-4xl mx-auto h-[600px] bg-slate-900/60 rounded-3xl border border-slate-800 flex flex-col overflow-hidden animate-fadeIn">
            {/* Header */}
            <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-full flex items-center justify-center">
                  <Bot size={22} className="text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-white">റുപ്പി വേഴ്സ് മലയാളം AI</h3>
                  <span className="text-xs text-emerald-400 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> എപ്പോഴും ഓൺലൈൻ
                  </span>
                </div>
              </div>
            </div>

            {/* Chat Messages Area */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-emerald-500 text-white rounded-tr-none"
                        : "bg-slate-800 border border-slate-700 text-slate-200 rounded-tl-none"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {isAiTyping && (
                <div className="flex justify-start">
                  <div className="bg-slate-800 px-4 py-3 rounded-2xl rounded-tl-none text-slate-400 text-sm flex items-center gap-2">
                    <RefreshCw size={14} className="animate-spin text-emerald-400" />
                    AI ചിന്തിക്കുന്നു...
                  </div>
                </div>
              )}
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendChat} className="p-4 bg-slate-900 border-t border-slate-800 flex gap-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="ഉദാഹരണത്തിന്: എനിക്ക് 3000 രൂപ അധികച്ചെലവ് വന്നു, ബഡ്ജറ്റ് എങ്ങനെ മാറ്റാം? (മലയാളത്തിൽ ചോദിക്കുക)"
                className="flex-1 bg-slate-950 border border-slate-700 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={isAiTyping || !inputMessage.trim()}
                className="bg-emerald-500 hover:bg-emerald-600 text-white p-3 rounded-2xl transition disabled:opacity-50 flex items-center justify-center"
              >
                <Send size={20} />
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: SETTINGS */}
        {activeTab === "settings" && (
          <div className="max-w-2xl mx-auto bg-slate-900/60 p-8 rounded-3xl border border-slate-800 animate-fadeIn space-y-6">
            <h2 className="text-2xl font-black mb-6">ക്രമീകരണങ്ങൾ</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <div>
                  <span className="block font-bold">ഡാറ്റാ സുരക്ഷാ പരിശോധന</span>
                  <span className="text-xs text-slate-400">നിങ്ങളുടെ വിവരങ്ങൾ എൻക്രിപ്റ്റ് ചെയ്തിരിക്കുന്നു</span>
                </div>
                <ShieldCheck className="text-emerald-400" size={24} />
              </div>
              <div className="flex items-center justify-between bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <div>
                  <span className="block font-bold">AI മോഡൽ</span>
                  <span className="text-xs text-slate-400">Gemini 1.5 Flash (മലയാളം കസ്റ്റമൈസ്ഡ്)</span>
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