import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { fetchRandomQuote } from "../utils/api";

const STORAGE_KEY = "infohub_saved_quotes_v1";

function loadSavedQuotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function QuoteGenerator() {
  const [quote, setQuote] = useState(null);
  const [saved, setSaved] = useState(() => loadSavedQuotes());
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);
  const [status, setStatus] = useState("");

  const loadQuote = useCallback(async () => {
    setLoading(true);
    setStatus("");
    try {
      const next = await fetchRandomQuote();
      setQuote(next);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuote();
  }, [loadQuote]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Ignore storage quota / privacy errors
    }
  }, [saved]);

  const isSaved = quote ? saved.some((q) => q.quote === quote.quote) : false;

  const toggleSave = () => {
    if (!quote) return;
    if (isSaved) {
      setSaved((prev) => prev.filter((q) => q.quote !== quote.quote));
      setStatus("Removed from saved quotes.");
    } else {
      setSaved((prev) => [
        { id: quote.id, quote: quote.quote, author: quote.author },
        ...prev,
      ]);
      setStatus("Quote saved.");
    }
  };

  const removeSaved = (quoteText) => {
    setSaved((prev) => prev.filter((q) => q.quote !== quoteText));
    setStatus("Removed from saved quotes.");
  };

  const copyQuote = async (item) => {
    if (!item) return;
    const text = `"${item.quote}" — ${item.author}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("Clipboard unavailable");
      }
      setCopiedId(item.quote);
      setStatus("Quote copied to clipboard.");
      setTimeout(() => setCopiedId((curr) => (curr === item.quote ? null : curr)), 2000);
    } catch {
      setStatus("Could not copy automatically. Select the quote text to copy.");
    }
  };

  return (
    <div className="module-stack">
      <section className="card quote-hero" aria-label="Daily inspiration quote">
        <div className="card-heading">
          <h2>Quote of the Moment</h2>
          {quote?.source === "fallback" && (
            <span className="card-subtitle">Offline collection</span>
          )}
        </div>

        <div className="quote-stage">
          {loading && !quote ? (
            <div className="loading-inline" role="status" aria-live="polite">
              <progress aria-label="Loading quote" className="loading-spinner" />
              <p>Finding inspiration…</p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {quote && (
                <motion.figure
                  key={quote.quote}
                  className="quote-figure"
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -12, opacity: 0 }}
                  transition={{ duration: 0.28 }}
                >
                  <blockquote className="quote-text">“{quote.quote}”</blockquote>
                  <figcaption className="quote-author">— {quote.author}</figcaption>
                </motion.figure>
              )}
            </AnimatePresence>
          )}
        </div>

        <div className="quote-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={loadQuote}
            disabled={loading}
          >
            {loading ? "Loading…" : "New Quote"}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => copyQuote(quote)}
            disabled={!quote}
          >
            {quote && copiedId === quote.quote ? "Copied!" : "Copy"}
          </button>
          <button
            type="button"
            className={`btn-secondary ${isSaved ? "is-saved" : ""}`}
            aria-pressed={isSaved}
            onClick={toggleSave}
            disabled={!quote}
          >
            {isSaved ? "Saved ★" : "Save ☆"}
          </button>
        </div>

        <p className="quote-status" role="status" aria-live="polite">
          {status}
        </p>
      </section>

      <section className="card" aria-label="Saved quotes">
        <div className="card-heading">
          <h2>Saved Quotes</h2>
          <span className="card-subtitle">{saved.length} saved</span>
        </div>

        {saved.length === 0 ? (
          <p className="empty-note">
            No saved quotes yet. Click “Save” on a quote above to keep it here.
          </p>
        ) : (
          <ul className="saved-list">
            <AnimatePresence initial={false}>
              {saved.map((item) => (
                <motion.li
                  key={item.quote}
                  className="saved-item"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <div>
                    <p className="saved-text">“{item.quote}”</p>
                    <p className="saved-author">— {item.author}</p>
                  </div>
                  <div className="saved-actions">
                    <button
                      type="button"
                      className="mini-btn"
                      onClick={() => copyQuote(item)}
                    >
                      {copiedId === item.quote ? "Copied!" : "Copy"}
                    </button>
                    <button
                      type="button"
                      className="mini-btn danger"
                      onClick={() => removeSaved(item.quote)}
                      aria-label={`Remove quote by ${item.author}`}
                    >
                      Remove
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>
    </div>
  );
}
