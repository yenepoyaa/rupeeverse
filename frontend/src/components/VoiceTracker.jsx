import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  Square,
  Send,
  Volume2,
  Sparkles,
} from "lucide-react";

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
    "നമസ്കാരം! നിങ്ങളുടെ അധിക ചിലവുകളോ സാമ്പത്തിക ചോദ്യങ്ങളോ മലയാളത്തിൽ പറയൂ അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്ത് അയക്കൂ."
  );

  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);

  const recognitionRef = useRef(null);
  const mountedRef = useRef(true);

  // Cleanup when component is removed.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (error) {
          console.warn("Recognition cleanup:", error);
        }

        recognitionRef.current = null;
      }

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Malayalam text-to-speech.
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
    utterance.rate = 0.9;
    utterance.pitch = 1;

    const voices = window.speechSynthesis.getVoices();

    const malayalamVoice = voices.find((voice) =>
      voice.lang?.toLowerCase().startsWith("ml")
    );

    if (malayalamVoice) {
      utterance.voice = malayalamVoice;
    }

    window.speechSynthesis.speak(utterance);
  };

  // Start or stop microphone.
  const toggleListening = () => {
    if (loading) return;

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setAiReply(
        "ഈ ബ്രൗസറിൽ വോയിസ് റെക്കഗ്നിഷൻ ലഭ്യമല്ല. മലയാളത്തിൽ ടൈപ്പ് ചെയ്ത് അയക്കൂ."
      );
      return;
    }

    // Stop existing recognition.
    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (error) {
        console.error("Microphone stop error:", error);
        setListening(false);
      }

      return;
    }

    try {
      const recognition = new SpeechRecognition();

      recognition.lang = "ml-IN";
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        if (mountedRef.current) {
          setListening(true);
        }
      };

      recognition.onresult = (event) => {
        let combinedText = "";

        for (let i = 0; i < event.results.length; i++) {
          combinedText += event.results[i][0].transcript;
        }

        if (mountedRef.current) {
          setTranscript(combinedText);
        }
      };

      recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);

        if (!mountedRef.current) return;

        setListening(false);

        const messages = {
          "not-allowed":
            "മൈക്രോഫോൺ ഉപയോഗിക്കാൻ ബ്രൗസറിൽ അനുമതി നൽകുക.",

          "no-speech":
            "ശബ്ദം കണ്ടെത്താനായില്ല. വീണ്ടും സംസാരിക്കൂ.",

          "audio-capture":
            "മൈക്രോഫോൺ കണ്ടെത്താനായില്ല. നിങ്ങളുടെ മൈക്രോഫോൺ പരിശോധിക്കുക.",

          network:
            "വോയിസ് റെക്കഗ്നിഷൻ നെറ്റ്‌വർക്ക് പ്രശ്നം. വീണ്ടും ശ്രമിക്കൂ.",
        };

        if (messages[event.error]) {
          setAiReply(messages[event.error]);
        }
      };

      recognition.onend = () => {
        if (mountedRef.current) {
          setListening(false);
        }

        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;

      recognition.start();
    } catch (error) {
      console.error("Microphone error:", error);

      setListening(false);
      recognitionRef.current = null;

      setAiReply(
        "മൈക്രോഫോൺ ആരംഭിക്കാൻ കഴിഞ്ഞില്ല. വീണ്ടും ശ്രമിക്കൂ."
      );
    }
  };

  // Send message to Django backend.
  const handleAskAssistant = async (event) => {
    event.preventDefault();

    const cleanText = transcript.trim();

    if (!cleanText || loading) return;

    setLoading(true);

    setAiReply("നിങ്ങളുടെ സന്ദേശം പരിശോധിക്കുന്നു...");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/malayalam-voice/`,
        {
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
        }
      );

      // Safely read backend response.
      const responseText = await response.text();

      let data;

      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Backend returned an invalid response. HTTP ${response.status}`
        );
      }

      if (!response.ok) {
        throw new Error(
          data.error ||
          data.message ||
          `Backend error: ${response.status}`
        );
      }

      const replyText =
        data.reply_ml ||
        data.reply ||
        "നിങ്ങളുടെ അഭ്യർത്ഥന പൂർത്തിയായി.";

      if (!mountedRef.current) return;

      setAiReply(replyText);

      speakMalayalam(replyText);

      // Update budget in parent component.
      if (
        data.budget &&
        typeof onBudgetRemapped === "function"
      ) {
        onBudgetRemapped(data.budget);
      }

      // Update expense tracker.
      const spentDelta = Math.max(
        0,
        Number(data.spent_delta_inr) || 0
      );

      if (
        spentDelta > 0 &&
        typeof onTransactionAdded === "function"
      ) {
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
      console.error("Malayalam AI API error:", error);

      if (mountedRef.current) {
        setAiReply(
          "സെർവറുമായി ബന്ധിപ്പിക്കാൻ കഴിഞ്ഞില്ല. നിങ്ങളുടെ ഇന്റർനെറ്റ് കണക്ഷനും Render ബാക്കെൻഡും പരിശോധിക്കുക."
        );
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <div className="glass-card">

      {/* Header */}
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
            fontSize: "1.2rem",
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <Sparkles size={19} color="#818cf8" />

          മലയാളം വോയിസ് AI അസിസ്റ്റന്റ്
        </h2>

        <button
          type="button"
          className="preset-pill"
          onClick={() => speakMalayalam(aiReply)}
        >
          <Volume2
            size={14}
            style={{ marginRight: 4 }}
          />

          Speak ML
        </button>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleAskAssistant}
        className="salary-row"
        style={{ marginTop: "0.9rem" }}
      >
        <button
          type="button"
          onClick={toggleListening}
          className={`btn-premium ${
            listening ? "btn-recording" : "btn-indigo"
          }`}
          disabled={loading}
        >
          {listening ? (
            <>
              <Square size={16} />
              Stop
            </>
          ) : (
            <>
              <Mic size={16} />
              Malayalam Mic
            </>
          )}
        </button>

        <input
          type="text"
          value={transcript}
          onChange={(event) =>
            setTranscript(event.target.value)
          }
          placeholder="ഉദാ: എനിക്ക് ഈ മാസം 3000 രൂപ അധിക ചിലവ് വന്നു..."
          className="premium-input"
          disabled={loading}
        />

        <button
          type="submit"
          disabled={loading || !transcript.trim()}
          className="btn-premium"
        >
          <Send size={15} />

          {loading ? "ചിന്തിക്കുന്നു..." : "Ask AI"}
        </button>
      </form>

      {/* AI Response */}
      <div
        className="insight-banner"
        style={{
          marginTop: "1rem",
          lineHeight: 1.8,
        }}
      >
        <strong>🤖 AI മറുപടി:</strong>{" "}

        {aiReply}
      </div>

    </div>
  );
}