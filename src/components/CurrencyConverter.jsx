import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  CURRENCIES,
  fetchCurrencyHistory,
  fetchCurrencyRates,
} from "../utils/api";

const PRESET_AMOUNTS = [100, 500, 1000, 10000];

const getCurrencyMeta = (code) =>
  CURRENCIES.find((c) => c.code === code) || {
    code,
    name: code,
    symbol: "",
    flag: "💱",
  };

const formatMoney = (value, code) => {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: code,
      maximumFractionDigits: code === "JPY" ? 0 : 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${code}`;
  }
};

export default function CurrencyConverter() {
  const headingId = useId();
  const [amountInput, setAmountInput] = useState("100");
  const [base, setBase] = useState("INR");
  const [trendTarget, setTrendTarget] = useState("USD");
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const amountRef = useRef(null);

  const loadRates = useCallback(async (rawAmount, fromCode) => {
    const parsed = Number(String(rawAmount).replace(/,/g, "").trim());
    if (!Number.isFinite(parsed) || parsed < 0) {
      setError("Please enter a valid non-negative amount.");
      amountRef.current?.focus();
      return false;
    }

    setLoading(true);
    setError("");
    try {
      const result = await fetchCurrencyRates({ amount: parsed, base: fromCode });
      setData(result);
      setStatusMessage(
        `Converted ${parsed} ${fromCode} using rates from ${result.date}.`
      );
      return true;
    } catch (e) {
      setError(e.message || "Conversion failed. Please try again.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTrend = useCallback(async (fromCode, targetCode) => {
    if (fromCode === targetCode) return;
    setHistoryLoading(true);
    try {
      const series = await fetchCurrencyHistory({
        base: fromCode,
        target: targetCode,
        days: 10,
      });
      setHistory(series);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRates("100", "INR");
  }, [loadRates]);

  useEffect(() => {
    const effectiveTarget =
      trendTarget === base
        ? CURRENCIES.find((c) => c.code !== base)?.code || "USD"
        : trendTarget;
    if (effectiveTarget !== trendTarget) {
      setTrendTarget(effectiveTarget);
      return;
    }
    loadTrend(base, effectiveTarget);
  }, [base, trendTarget, loadTrend]);

  const handleSubmit = (e) => {
    e.preventDefault();
    loadRates(amountInput, base);
  };

  const handleBaseChange = (nextBase) => {
    setBase(nextBase);
    loadRates(amountInput, nextBase);
  };

  const handlePreset = (val) => {
    const str = String(val);
    setAmountInput(str);
    setError("");
    loadRates(str, base);
  };

  const handleSwapWith = (targetCode) => {
    setBase(targetCode);
    setTrendTarget(base);
    loadRates(amountInput, targetCode);
  };

  const rateCards = useMemo(() => {
    if (!data?.converted) return [];
    return CURRENCIES.filter((c) => c.code !== data.base && c.code in data.converted).map(
      (meta) => ({
        ...meta,
        value: data.converted[meta.code],
        unitRate: data.rates[meta.code],
      })
    );
  }, [data]);

  const targetMeta = getCurrencyMeta(trendTarget);
  const availableTargets = CURRENCIES.filter((c) => c.code !== base);

  return (
    <div className="module-stack">
      <section className="card toolbar-card" aria-labelledby={headingId}>
        <h2 id={headingId} className="visually-hidden">
          Currency Converter
        </h2>
        <form
          className="currency-form"
          onSubmit={handleSubmit}
          aria-labelledby={headingId}
          noValidate
        >
          <div className="field">
            <label htmlFor="currency-amount">Amount</label>
            <input
              ref={amountRef}
              id="currency-amount"
              name="amount"
              type="text"
              inputMode="decimal"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                if (error) setError("");
              }}
              onBlur={() => {
                const parsed = Number(String(amountInput).replace(/,/g, "").trim());
                if (amountInput.trim() && (!Number.isFinite(parsed) || parsed < 0)) {
                  setError("Please enter a valid non-negative amount.");
                }
              }}
              aria-invalid={error ? "true" : undefined}
              aria-describedby={error ? "currency-error" : undefined}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="currency-base">From currency</label>
            <select
              id="currency-base"
              name="base"
              value={base}
              onChange={(e) => handleBaseChange(e.target.value)}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field field-action">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Converting…" : "Convert"}
            </button>
          </div>
        </form>

        <div className="chip-row" aria-label="Quick amount presets">
          {PRESET_AMOUNTS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`chip ${Number(amountInput) === preset ? "active" : ""}`}
              onClick={() => handlePreset(preset)}
            >
              {getCurrencyMeta(base).symbol}
              {preset.toLocaleString()}
            </button>
          ))}
        </div>

        <p className="visually-hidden" role="status" aria-live="polite">
          {statusMessage}
        </p>
      </section>

      <AnimatePresence>
        {error && (
          <motion.div
            id="currency-error"
            className="error-banner"
            role="alert"
            initial={{ y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {loading && !data ? (
        <div className="card loading-card" role="status" aria-live="polite">
          <progress aria-label="Loading exchange rates" className="loading-spinner" />
          <p>Fetching latest exchange rates…</p>
        </div>
      ) : (
        data && (
          <>
            <motion.section
              className={`card ${loading ? "is-refreshing" : ""}`}
              aria-label="Converted currency values"
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.35 }}
            >
              <div className="card-heading">
                <h2>
                  {formatMoney(data.amount, data.base)} equals
                </h2>
                <span className="card-subtitle">Rates date: {data.date}</span>
              </div>

              <div className="currency-grid">
                {rateCards.map((item) => (
                  <div
                    key={item.code}
                    className={`rate-tile ${item.code === trendTarget ? "selected" : ""}`}
                  >
                    <div className="rate-tile-top">
                      <span className="rate-flag" aria-hidden="true">
                        {item.flag}
                      </span>
                      <div>
                        <div className="rate-code">{item.code}</div>
                        <div className="rate-name">{item.name}</div>
                      </div>
                    </div>
                    <div className="rate-value">{formatMoney(item.value, item.code)}</div>
                    <div className="rate-unit">
                      1 {data.base} = {item.unitRate?.toFixed(4)} {item.code}
                    </div>
                    <div className="rate-actions">
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => setTrendTarget(item.code)}
                      >
                        View trend
                      </button>
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => handleSwapWith(item.code)}
                      >
                        Set as base
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.section>

            <motion.section
              className="card chart"
              aria-label={`Recent exchange rate trend from ${base} to ${trendTarget}`}
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.35, delay: 0.08 }}
            >
              <div className="card-heading card-heading-wrap">
                <div>
                  <h2>
                    {base} → {trendTarget} Trend
                  </h2>
                  <span className="card-subtitle">
                    Recent daily rate ({targetMeta.name})
                  </span>
                </div>
                <div className="inline-select">
                  <label htmlFor="trend-target">Compare</label>
                  <select
                    id="trend-target"
                    value={trendTarget}
                    onChange={(e) => setTrendTarget(e.target.value)}
                  >
                    {availableTargets.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {historyLoading ? (
                <div className="chart-loading">
                  <progress aria-label="Loading trend chart" className="loading-spinner" />
                </div>
              ) : history.length > 0 ? (
                <div className="chart-frame">
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart
                      data={history}
                      margin={{ top: 12, right: 12, bottom: 0, left: 0 }}
                    >
                      <defs>
                        <linearGradient id="rateAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6ee7b7" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="#6ee7b7" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="label"
                        stroke="rgba(226,232,240,0.65)"
                        tick={{ fill: "rgba(226,232,240,0.8)", fontSize: 12 }}
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        width={70}
                        tickFormatter={(v) => {
                          const n = Number(v);
                          if (!Number.isFinite(n)) return "";
                          if (n < 0.1) return n.toFixed(5);
                          if (n < 1) return n.toFixed(4);
                          return n.toFixed(2);
                        }}
                        stroke="rgba(226,232,240,0.65)"
                        tick={{ fill: "rgba(226,232,240,0.8)", fontSize: 12 }}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "rgba(15, 23, 42, 0.92)",
                          border: "1px solid rgba(255,255,255,0.18)",
                          borderRadius: "12px",
                          color: "#f8fafc",
                        }}
                        formatter={(value) => [
                          `${Number(value).toFixed(5)} ${trendTarget}`,
                          `1 ${base}`,
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="rate"
                        stroke="#6ee7b7"
                        strokeWidth={2.5}
                        fill="url(#rateAreaGrad)"
                        activeDot={{ r: 5, fill: "#a7f3d0" }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="empty-note">Trend data is temporarily unavailable.</p>
              )}
            </motion.section>
          </>
        )
      )}
    </div>
  );
}
