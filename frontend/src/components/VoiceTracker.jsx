import React, { useEffect, useRef, useState } from "react";
import { Mic, Square, Send, Volume2, VolumeX, Bot } from "lucide-react";

const API_BASE_URL = "https://rupeeverse-backend.onrender.com";

export default function VoiceTracker({
  salary = 0,
  budget = {},
  spentThisMonth = 0,
  onBudgetRemapped,
  onTransactionAdded,
}) {
  const [transcript, setTranscript] = useState("");
  const [aiReply, setAiReply] = useState(
    "നമസ്കാരം! ഈ ആപ്പിനെക്കുറിച്ചുള്ള സംശയങ്ങൾ, എങ്ങനെ പണം സേവ് ചെയ്യാം, ഏത് SIP ആണ് നല്ലത്, അല്ലെങ്കിൽ ബഡ്ജറ്റ് റീമാപ്പ് ചെയ്യേണ്ട കാര്യങ്ങൾ മലയാളത്തിൽ ചോദിക്കൂ."
  );
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);

  const recognitionRef = useRef(null);
  const mountedRef = useRef(true);

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (mountedRef.current) {
      setSpeaking(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (err) {
          console.warn(err);
        }
        recognitionRef.current = null;
      }
      stopSpeaking();
    };
  }, []);

  const speakMalayalam = (text) => {
    if (
      !text ||
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof SpeechSynthesisUtterance === "undefined"
    ) {
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ml-IN";
    utterance.rate = 0.94;

    const voices = window.speechSynthesis.getVoices();
    const mlVoice = voices.find((v) => v.lang?.toLowerCase().startsWith("ml"));
    if (mlVoice) utterance.voice = mlVoice;

    utterance.onstart = () => {
      if (mountedRef.current) setSpeaking(true);
    };
    utterance.onend = () => {
      if (mountedRef.current) setSpeaking(false);
    };
    utterance.onerror = () => {
      if (mountedRef.current) setSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const toggleListening = () => {
    if (loading) return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setAiReply("ഈ ബ്രൗസറിൽ വോയിസ് റെക്കഗ്നിഷൻ ലഭ്യമല്ല. താഴെ ടൈപ്പ് ചെയ്ത് ചോദിക്കൂ.");
      return;
    }

    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (err) {
        setListening(false);
      }
      return;
    }

    stopSpeaking();

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = "ml-IN";
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        if (mountedRef.current) setListening(true);
      };

      recognition.onresult = (event) => {
        let combined = "";
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript;
        }
        if (mountedRef.current) setTranscript(combined);
      };

      recognition.onerror = (event) => {
        if (!mountedRef.current) return;
        setListening(false);
        const errorMap = {
          "not-allowed": "മൈക്രോഫോൺ ഉപയോഗിക്കാൻ ബ്രൗസറിൽ അനുമതി നൽകുക.",
          "no-speech": "ശബ്ദം വ്യക്തമായില്ല. വീണ്ടും സംസാരിക്കൂ.",
          "audio-capture": "മൈക്രോഫോൺ കണ്ടെത്താനായില്ല.",
        };
        if (errorMap[event.error]) setAiReply(errorMap[event.error]);
      };

      recognition.onend = () => {
        if (mountedRef.current) setListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setListening(false);
      setAiReply("മൈക്രോഫോൺ ആരംഭിക്കാൻ കഴിഞ്ഞില്ല. വീണ്ടും ശ്രമിക്കൂ.");
    }
  };

  const handleAskAssistant = async (e) => {
    e.preventDefault();
    const cleanText = transcript.trim();
    if (!cleanText || loading) return;

    stopSpeaking();
    setLoading(true);
    setAiReply("AI സാമ്പത്തിക ഉപദേഷ്ടാവ് പരിശോധിക്കുന്നു...");

    try {
      const response = await fetch(`${API_BASE_URL}/api/malayalam-voice/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          message: cleanText,
          salary: Number(salary) || 0,
          budget: budget || {},
          spent_this_month: Number(spentThisMonth) || 0,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Server error");

      const replyText =
        data.reply_ml || data.reply || "നിങ്ങളുടെ ചോദ്യത്തിന് ഉത്തരം നൽകിയിട്ടുണ്ട്.";

      if (!mountedRef.current) return;

      setAiReply(replyText);
      speakMalayalam(replyText);

      if (data.budget && typeof onBudgetRemapped === "function") {
        onBudgetRemapped(data.budget);
      }

      const spentDelta = Math.max(0, Number(data.spent_delta_inr) || 0);
      if (spentDelta > 0 && typeof onTransactionAdded === "function") {
        onTransactionAdded({
          transaction: {
            title: cleanText.slice(0, 40),
            amount: spentDelta,
            category: "EXPENSE",
          },
          fallbackXp: 25,
        });
      }

      setTranscript("");
    } catch (error) {
      console.error("Voice AI Error:", error);
      if (mountedRef.current) {
        setAiReply(
          "സെർവറുമായി ബന്ധിപ്പിക്കാൻ കഴിഞ്ഞില്ല. Render ബാക്കെൻഡ് ഓൺ ആണോ എന്ന് പരിശോധിക്കുക."
        );
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  return (
    <div className="neon-card">
      <div className="card-header">
        <h2 className="card-title">
          <Bot size={20} color="#22d3ee" />
          Malayalam Voice AI Coach
        </h2>

        <div style={{ display: "flex", gap: "0.45rem" }}>
          {speaking ? (
            <button
              type="button"
              className="pill-btn"
              onClick={stopSpeaking}
              style={{
                background: "rgba(244, 63, 94, 0.2)",
                borderColor: "#f43f5e",
                color: "#fda4af",
              }}
            >
              <VolumeX size={14} />
              Stop Voice
            </button>
          ) : (
            <button
              type="button"
              className="pill-btn"
              onClick={() => speakMalayalam(aiReply)}
            >
              <Volume2 size={14} />
              Listen ML
            </button>
          )}
        </div>
      </div>

      <p style={{ fontSize: "0.83rem", color: "#94a3b8" }}>
        Turn on voice and ask anything about this app, saving tips, SIP options, or budget updates in Malayalam.
      </p>

      <form onSubmit={handleAskAssistant} className="input-group">
        <button
          type="button"
          onClick={toggleListening}
          disabled={loading}
          className={`btn-primary btn-voice ${listening ? "listening" : ""}`}
        >
          {listening ? (
            <>
              <Square size={16} /> Stop Mic
            </>
          ) : (
            <>
              <Mic size={16} /> Voice (ML)
            </>
          )}
        </button>

        <input
          type="text"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder={
            listening
              ? "Listening in Malayalam..."
              : "Ask any doubt, SIP tip, saving plan, or expense..."
          }
          className="clean-input"
          disabled={loading}
        />

        <button
          type="submit"
          disabled={loading || !transcript.trim()}
          className="btn-primary"
        >
          <Send size={15} />
          {loading ? "Thinking..." : "Ask AI"}
        </button>
      </form>

      <div className="ai-box">
        <strong style={{ color: "#34d399", display: "block", marginBottom: "0.25rem" }}>
          AI Coach (Malayalam):
        </strong>
        {aiReply}
      </div>
    </div>
  );
}