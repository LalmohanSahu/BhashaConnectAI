
import { useState, useRef } from "react";
import "./App.css";

const languages = [
  { name: "Odia", code: "or", flag: "🇮🇳" },
  { name: "English", code: "en", flag: "🌐" },
  { name: "Hindi", code: "hi", flag: "🇮🇳" },
  { name: "Telugu", code: "te", flag: "🇮🇳" },
  { name: "Tamil", code: "ta", flag: "🇮🇳" },
];

function App() {
  const [source, setSource] = useState("or");
  const [target, setTarget] = useState("te");
  const [isStarted, setIsStarted] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const recognitionRef = useRef(null);
  const audioRef = useRef(null);

  // Sarvam AI Text-to-Speech
  async function speakText(text, language) {
    try {
      if (!text || !text.trim()) return;

      // Stop previous audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }

      const response = await fetch(
        "https://backend-gamma-wine-99.vercel.app/tts",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: text,
            target_language: language,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Audio generation failed"
        );
      }

      if (!data.audio) {
        throw new Error("No audio received from Sarvam");
      }

      const audio = new Audio(
        "data:audio/wav;base64," + data.audio
      );

      audioRef.current = audio;
      setIsSpeaking(true);

      audio.onended = () => {
        setIsSpeaking(false);
      };

      audio.onerror = () => {
        setIsSpeaking(false);
        console.error("Audio playback failed");
      };

      await audio.play();

    } catch (error) {
      setIsSpeaking(false);
      console.error("Sarvam TTS error:", error);
      alert("Voice playback failed: " + error.message);
    }
  }

  // Translate recognized speech using Gemini
  async function translateText(text) {
    try {
      const response = await fetch(
       "https://backend-gamma-wine-99.vercel.app/translate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: text,
            source_language: source,
            target_language: target,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Translation failed"
        );
      }

      setTranslatedText((previous) =>
        previous
          ? previous + "\n" + data.translated_text
          : data.translated_text
      );

      await speakText(data.translated_text, target);

    } catch (error) {
      console.error("Translation error:", error);
      alert(error.message);
    }
  }

  // Start or stop voice conversation
  function toggleConversation() {
    if (isListening) {
      recognitionRef.current?.stop();

      if (audioRef.current) {
        audioRef.current.pause();
      }

      setIsListening(false);
      setIsStarted(false);
      setIsSpeaking(false);
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Please use Google Chrome for speech recognition.");
      return;
    }

    const recognition = new SpeechRecognition();

    const languageCodes = {
      or: "or-IN",
      en: "en-IN",
      hi: "hi-IN",
      te: "te-IN",
      ta: "ta-IN",
    };

    recognition.lang = languageCodes[source];
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let text = "";

      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript + " ";
      }

      setTranscript(text.trim());

      // Translate only final speech
      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        if (event.results[i].isFinal) {
          const finalText =
            event.results[i][0].transcript.trim();

          if (finalText) {
            translateText(finalText);
          }
        }
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech error:", event.error);
      setIsListening(false);
      setIsStarted(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setIsStarted(false);
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsListening(true);
      setIsStarted(true);
      setTranslatedText("");
      setTranscript("");
    } catch (error) {
      console.error("Microphone error:", error);
      alert("Could not start microphone. Please try again.");
    }
  }

  const sourceLanguage = languages.find(
    (language) => language.code === source
  );

  const targetLanguage = languages.find(
    (language) => language.code === target
  );

  function swapLanguages() {
    setSource(target);
    setTarget(source);
  }

  return (
    <div className="app">
      <nav className="navbar">
        <div className="brand">
          <span className="brand-icon">🌐</span>
          <span>BhashaConnect <b>AI</b></span>
        </div>
        <span className="version">INDIA EDITION</span>
      </nav>

      <main className="main-content">
        <div className="hero">
          <span className="tag">
            ✦ AI POWERED VOICE TRANSLATION
          </span>

          <h1>
            Speak freely.
            <br />
            <span>Understand everyone.</span>
          </h1>

          <p>
            Break language barriers with real-time AI voice translation.
            Connect across India in your own language.
          </p>
        </div>

        <section className="translator">
          <div className="translator-heading">
            <div>
              <h2>Voice Translator</h2>
              <p>Choose languages to start your conversation</p>
            </div>

            <span className="live-status">
              <span className="status-dot"></span>
              {isListening ? "LISTENING" : "READY"}
            </span>
          </div>

          <div className="language-row">
            <div className="language-box">
              <label>You speak</label>

              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                disabled={isListening}
              >
                {languages.map((language) => (
                  <option
                    key={language.code}
                    value={language.code}
                  >
                    {language.flag} {language.name}
                  </option>
                ))}
              </select>

              <span className="language-code">
                {sourceLanguage?.code.toUpperCase()}
              </span>
            </div>

            <button
              className="swap-button"
              onClick={swapLanguages}
              title="Swap languages"
              disabled={isListening}
            >
              ⇄
            </button>

            <div className="language-box">
              <label>They hear</label>

              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                disabled={isListening}
              >
                {languages.map((language) => (
                  <option
                    key={language.code}
                    value={language.code}
                  >
                    {language.flag} {language.name}
                  </option>
                ))}
              </select>

              <span className="language-code">
                {targetLanguage?.code.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="conversation-card">
            <div className="mic-circle">🎙️</div>

            <h3>
              {isStarted
                ? "Conversation is ready"
                : "Start your conversation"}
            </h3>

            <p>
              {isStarted
                ? `Speak in ${sourceLanguage?.name}. Your translation target is ${targetLanguage?.name}.`
                : "Your voice will be translated into the selected language."}
            </p>

            <button
              className="start-button"
              onClick={toggleConversation}
            >
              {isStarted ? "End Session" : "Start Conversation"}
              <span> →</span>
            </button>

            <small>
              {isStarted
                ? "Microphone connected! You can now speak."
                : "Your microphone is waiting to connect."}
            </small>

            <div className="transcript-box">
              <h4>Recognized Speech</h4>

              <p>
                {transcript || "Your speech will appear here..."}
              </p>

              {isListening && <span>🎙️ Listening...</span>}
            </div>

            <div className="translated-box">
              <h4>Translated Speech</h4>

              <p>
                {translatedText ||
                  "Your translated text will appear here..."}
              </p>

              {isSpeaking && <span>🔊 Speaking...</span>}
            </div>
          </div>

          <div className="features">
            <div>🎧 <span>Voice Translation</span></div>
            <div>💬 <span>Live Subtitles</span></div>
            <div>🔒 <span>Private Conversations</span></div>
          </div>
        </section>

        <section className="language-section">
          <h3>One platform. Five languages.</h3>

          <div className="language-chips">
            {languages.map((language) => (
              <span key={language.code}>
                {language.flag} {language.name}
              </span>
            ))}
          </div>
        </section>
      </main>

      <footer>
        © 2026 BhashaConnect AI · Speak Your Language. Understand Every Language.
      </footer>
    </div>
  );
}

export default App;
