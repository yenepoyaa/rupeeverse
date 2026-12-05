import React, { useRef, useState } from "react";
import { Mic, Square, Send, Volume2, Sparkles } from "lucide-react";

export default function VoiceTracker({
  salary = 0,
  budget,
  spentThisMonth = 0,
  onBudgetRemapped,
  onTransactionAdded,
}) {
  const [transcript, setTranscript] = useState("");
  const [aiReply, setAiReply] = useState(
    "നമസ്കാരം! നിങ്ങളുടെ അധിക ചിലവുകളോ സാമ്പത്തിക ചോദ്യങ്ങളോ മലയാളത്തിൽ പറയൂ അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യൂ."
  );
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const recognitionRef = useRef(null);

  const speakMalayalam = (text) => {
    if (!text || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ml-IN";
    const voices = window.speechSynthesis.getVoices();
    const mlVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("ml"));
    if (mlVoice) utter.voice = mlVoice;
    window.speechSynthesis.speak(utter);
  };

  const toggleListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setAiReply("ഈ ബ്രൗസറിൽ വോയിസ് റെക്കഗ്നിഷൻ ലഭ്യമല്ല. താഴെ മലയാളത്തിൽ ടൈപ്പ് ചെയ്ത് അയക്കൂ.");
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "ml-IN";
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      let combined = "";
      for (let i = 0; i < event.results.length; i += 1) {
        combined += event.results[i][0].transcript;
      }
      setTranscript(combined);
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const handleAskAssistant = async (e) => {
    e.preventDefault();
    const cleanText = transcript.trim();
    if (!cleanText || loading) return;

    setLoading(true);
    try {
      const res = await fetch("http://localhost:8000/api/malayalam-voice/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: cleanText,
          salary,
          budget,
          spent_this_month: spentThisMonth,
        }),
      });

      if (!res.ok) throw new Error("Backend unavailable");
      const data = await res.json();

      const replyText = data.reply_ml || "അപ്ഡേറ്റ് പൂർത്തിയായി.";
      setAiReply(replyText);
      speakMalayalam(replyText);

      if (data.budget && onBudgetRemapped) {
        onBudgetRemapped(data.budget);
      }
      if (data.spent_delta_inr > 0 && onTransactionAdded) {
        onTransactionAdded({
          transaction: {
            title: cleanText.slice(0, 40),
            amount: data.spent_delta_inr,
            category: "EXPENSE",
          },
          fallbackXp: 25,
        });
      }
      setTranscript("");
    } catch {
      const fallbackMsg =
        "സെർവർ കണക്ട് ചെയ്യാൻ കഴിഞ്ഞില്ല. ബാക്കെൻഡ് (port 8000) റൺ ആണോ എന്ന് പരിശോധിക്കുക.";
      setAiReply(fallbackMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
        <h2 style={{ fontSize: "1.2rem", fontWeight: 800, display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Sparkles size={19} color="#818cf8" /> മലയാളം വോയിസ് AI അസിസ്റ്റന്റ്
        </h2>
        <button
          type="button"
          className="preset-pill"
          onClick={() => speakMalayalam(aiReply)}
          title="Read reply in Malayalam"
        >
          <Volume2 size={14} style={{ marginRight: 4 }} /> Speak ML
        </button>
      </div>

      <form onSubmit={handleAskAssistant} className="salary-row" style={{ marginTop: "0.9rem" }}>
        <button
          type="button"
          onClick={toggleListening}
          className={`btn-premium ${listening ? "btn-recording" : "btn-indigo"}`}
        >
          {listening ? <><Square size={16} /> Stop</> : <><Mic size={16} /> Malayalam Mic</>}
        </button>

        <input
          type="text"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="ഉദാ: എനിക്ക് ഈ മാസം 3000 രൂപ അധിക ചിലവ് വന്നു..."
          className="premium-input"
        />

        <button type="submit" disabled={loading || !transcript.trim()} className="btn-premium">
          <Send size={15} /> {loading ? "ചിന്തിക്കുന്നു..." : "Ask AI"}
        </button>
      </form>

      <div className="insight-banner" style={{ marginTop: "1rem" }}>
        <strong>🤖 AI മറുപടി:</strong> {aiReply}
      </div>
    </div>
  );
}