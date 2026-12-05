import React, { useEffect, useRef, useState } from "react";
import { Mic, Square, Send, Volume2, VolumeX, Bot } from "lucide-react";

// നിങ്ങളുടെ Render ബാക്കെൻഡ് URL ഇവിടെ നൽകുക
const API_BASE_URL = "https://rupeeverse-backend.onrender.com";

export default function VoiceTracker({
  salary = 0,
  fixedExpenses = 0,
  budget = {},
  spentThisMonth = 0,
  onBudgetRemapped,
  onTransactionAdded,
}) {
  const [transcript, setTranscript] = useState("");
  const [aiReply, setAiReply] = useState(
    "നമസ്കാരം! നിങ്ങളുടെ ബഡ്ജറ്റ്, ഗോൾ പ്ലാൻ, സബ്സ്ക്രിപ്ഷൻ വിവരങ്ങൾ എന്നിവ മലയാളത്തിൽ ചോദിക്കൂ, ഞാൻ സഹായിക്കാം."
  );
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [autoSend, setAutoSend] = useState(true); // സംസാരിച്ചു നിർത്തുമ്പോൾ തനിയെ അയക്കാൻ

  const recognitionRef = useRef(null);
  const mountedRef = useRef(true);
  const transcriptRef = useRef("");
  const autoSendRef = useRef(true);

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    autoSendRef.current = autoSend;
  }, [autoSend]);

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

    // ബ്രൗസറിലെ ലഭ്യമായ വോയ്സുകൾ ലോഡ് ചെയ്യുന്നു
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }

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

  // മലയാളം ടെക്സ്റ്റ് ശബ്ദമാക്കി മാറ്റുന്ന ഫംഗ്ഷൻ (TTS)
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
    utterance.lang = "ml-IN"; // മലയാളം ലാംഗ്വേജ് കോഡ്
    utterance.rate = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const mlVoice =
      voices.find((v) => v.lang?.toLowerCase() === "ml-in") ||
      voices.find((v) => v.lang?.toLowerCase().startsWith("ml"));
    if (mlVoice) {
      utterance.voice = mlVoice;
    }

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

  // ബാക്കെൻഡിലേക്ക് വോയ്സ് ട്രാൻസ്ക്രിപ്റ്റ് അയക്കുന്ന ഫംഗ്ഷൻ
  const sendMessageToAI = async (rawText) => {
    const cleanText = (rawText ?? transcriptRef.current).trim();
    if (!cleanText || loading) return;

    stopSpeaking();
    setLoading(true);
    setAiReply("നിങ്ങളുടെ നിർദ്ദേശം നടപ്പിലാക്കുന്നു...");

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
          fixed_expenses: Number(fixedExpenses) || 0,
          spent_this_month: Number(spentThisMonth) || 0,
          budget: budget || {},
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Server error");

      const replyText =
        data.reply_ml || data.reply || "വിവരങ്ങൾ പുതുക്കിയിട്ടുണ്ട്.";

      if (!mountedRef.current) return;

      setAiReply(replyText);
      speakMalayalam(replyText); // മറുപടി മലയാളത്തിൽ സംസാരിപ്പിക്കുന്നു

      // ബഡ്ജറ്റ് അപ്ഡേറ്റ് ചെയ്യുന്നു
      if (data.budget && typeof onBudgetRemapped === "function") {
        onBudgetRemapped(data.budget);
      }

      // പുതിയ ചെലവുകൾ ചേർക്കുന്നു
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
      transcriptRef.current = "";
    } catch (error) {
      console.error("Voice AI Error:", error);
      if (mountedRef.current) {
        setAiReply("സെർവറുമായി ബന്ധിപ്പിക്കാൻ കഴിഞ്ഞില്ല.");
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  // മലയാളം സ്പീച്ച് തിരിച്ചറിയുന്ന ഫംഗ്ഷൻ (Speech Recognition)
  const startRecognition = () => {
    stopSpeaking();

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      if (mountedRef.current) {
        setAiReply(
          "ഈ ബ്രൗസറിൽ വോയിസ് റെക്കഗ്നിഷൻ ലഭ്യമല്ല. ടൈപ്പ് ചെയ്ത് ചോദിക്കൂ."
        );
      }
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = "ml-IN"; // മലയാളം ഇൻപുട്ട് നിർബന്ധമാക്കുന്നു
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        if (mountedRef.current) {
          setListening(true);
          setTranscript("");
          transcriptRef.current = "";
        }
      };

      recognition.onresult = (event) => {
        let combined = "";
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript;
        }
        if (mountedRef.current) {
          setTranscript(combined);
          transcriptRef.current = combined;
        }
      };

      recognition.onerror = (event) => {
        if (!mountedRef.current) return;
        setListening(false);
        const errorMap = {
          "not-allowed":
            "മൈക്രോഫോൺ അനുമതി നിഷേധിച്ചു. ബ്രൗസർ സെറ്റിങ്സിൽ മൈക്ക് Allow ചെയ്യുക.",
          "no-speech": "ശബ്ദം വ്യക്തമായില്ല. വീണ്ടും സംസാരിക്കൂ.",
          "audio-capture": "മൈക്രോഫോൺ കണ്ടെത്താനായില്ല.",
        };
        if (errorMap[event.error]) setAiReply(errorMap[event.error]);
      };

      recognition.onend = () => {
        if (!mountedRef.current) return;
        setListening(false);
        recognitionRef.current = null;

        // സംസാരം നിർത്തുമ്പോൾ ഓട്ടോമാറ്റിക്കായി അയക്കുന്നു
        const finalSpoken = transcriptRef.current.trim();
        if (autoSendRef.current && finalSpoken) {
          sendMessageToAI(finalSpoken);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setListening(false);
      setAiReply("മൈക്രോഫോൺ ആരംഭിക്കാൻ കഴിഞ്ഞില്ല.");
    }
  };

  const toggleListening = () => {
    if (loading) return;

    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (err) {
        setListening(false);
      }
      return;
    }

    startRecognition();
  };

  const handleAskAssistant = async (e) => {
    if (e) e.preventDefault();
    await sendMessageToAI(transcript);
  };

  return (
    <div className="neon-card">
      <div className="card-header">
        <h2 className="card-title">
          <Bot size={22} color="#22d3ee" />
          Malayalam Voice AI Coach
        </h2>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <label style={{ fontSize: "0.8rem", color: "#cbd5e1", display: "flex", gap: "0.3rem", alignItems: "center" }}>
            <input
              type="checkbox"
              checked={autoSend}
              onChange={(e) => setAutoSend(e.target.checked)}
            />
            Auto Send
          </label>

          {speaking ? (
            <button
              type="button"
              className="pill-btn"
              onClick={stopSpeaking}
              style={{
                background: "rgba(244, 63, 94, 0.25)",
                borderColor: "#f43f5e",
                color: "#fda4af",
              }}
            >
              <VolumeX size={16} />
              Stop Voice
            </button>
          ) : (
            <button
              type="button"
              className="pill-btn"
              onClick={() => speakMalayalam(aiReply)}
            >
              <Volume2 size={16} />
              Listen ML
            </button>
          )}
        </div>
      </div>

      <p style={{ fontSize: "0.86rem", color: "#94a3b8" }}>
        Tap Voice to allow mic permission and ask anything about the app, goals, or budget changes in Malayalam.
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
              <Square size={18} /> Stop Mic
            </>
          ) : (
            <>
              <Mic size={18} /> Voice (ML)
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
              : "Ask any app doubt, goal plan, or budget change..."
          }
          className="clean-input"
          disabled={loading}
        />

        <button
          type="submit"
          disabled={loading || !transcript.trim()}
          className="btn-primary"
        >
          <Send size={16} />
          {loading ? "Processing..." : "Execute"}
        </button>
      </form>

      <div className="ai-box">
        <strong style={{ color: "#34d399", display: "block", marginBottom: "0.4rem" }}>
          AI Coach (Malayalam):
        </strong>
        {aiReply}
      </div>
    </div>
  );
}
