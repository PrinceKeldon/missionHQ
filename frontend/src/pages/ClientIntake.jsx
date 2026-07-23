import { useState } from "react";
import { ArrowRight, ShieldCheck, Clock3, MessageSquareText, Check } from "lucide-react";
import API_BASE from "../api";

const URGENCY_OPTIONS = [
  { key: "this_week", label: "This week" },
  { key: "this_month", label: "This month" },
  { key: "exploring", label: "Just exploring" },
];

const BUDGET_OPTIONS = [
  { key: "under_1k", label: "Under €1,000" },
  { key: "1k_3k", label: "€1,000 – €3,000" },
  { key: "3k_plus", label: "€3,000+" },
  { key: "not_sure", label: "Not sure yet" },
];

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs lg:text-sm font-semibold uppercase tracking-widest mb-2.5 lg:mb-3.5" style={{ color: "#8B92A0" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function PillGroup({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = value === o.key;
        return (
          <button
            key={o.key}
            type="button"
            onClick={() => onChange(o.key)}
            className="rounded-full px-4 lg:px-5 py-2 lg:py-2.5 text-[15px] lg:text-base font-medium border transition"
            style={{
              borderColor: active ? "#E8A33D" : "#2B323C",
              background: active ? "rgba(232,163,61,0.12)" : "transparent",
              color: active ? "#E8A33D" : "#8B92A0",
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

const inputStyle = {
  background: "#14181D",
  color: "#EDEAE3",
  border: "1px solid #2B323C",
};

export default function ClientIntake() {
  const [problem, setProblem] = useState("");
  const [business, setBusiness] = useState("");
  const [email, setEmail] = useState("");
  const [urgency, setUrgency] = useState(null);
  const [budget, setBudget] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const canSubmit = problem.trim().length > 12 && business.trim() && email.trim();

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_name: business,
          email,
          problem_statement: problem,
          urgency,
          budget_range: budget,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || "Something went wrong sending this. Try again in a moment.");
      }
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div
        className="min-h-screen w-full flex items-center justify-center px-6"
        style={{ background: "#14181D", fontFamily: "'Inter', sans-serif" }}
      >
        <div className="max-w-md w-full text-center">
          <div
            className="w-14 h-14 rounded-full mx-auto mb-6 flex items-center justify-center"
            style={{ background: "rgba(79,168,160,0.14)", border: "1px solid #4FA8A0" }}
          >
            <Check size={22} color="#4FA8A0" />
          </div>
          <h1
            className="text-2xl mb-3"
            style={{ fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 700, color: "#EDEAE3" }}
          >
            Got it — we're on it
          </h1>
        <p className="text-[15px] leading-relaxed mb-9" style={{ color: "#8B92A0" }}>
            One of us will read this properly and scope out what it would actually take to fix —
            timeline, cost, the works. You'll hear back at <span style={{ color: "#EDEAE3" }}>{email}</span> within
            one business day. No call required unless you want one.
          </p>
          <div className="rounded-lg border p-5 text-left" style={{ borderColor: "#2B323C", background: "#1B2027" }}>
            <div className="text-xs uppercase tracking-widest mb-3" style={{ color: "#8B92A0" }}>What happens next</div>
            <div className="space-y-3 text-sm" style={{ color: "#EDEAE3" }}>
              <div className="flex items-start gap-2.5">
                <span className="font-mono text-xs mt-0.5" style={{ color: "#556070" }}>01</span>
                <span>We scope it — plain-language plan, timeline, fixed price.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="font-mono text-xs mt-0.5" style={{ color: "#556070" }}>02</span>
                <span>You approve the scope before anything's built.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="font-mono text-xs mt-0.5" style={{ color: "#556070" }}>03</span>
                <span>Payment's only released once you sign off on the result.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center overflow-y-auto" style={{ background: "#14181D", fontFamily: "'Inter', sans-serif" }}>
      <div className="w-full max-w-2xl px-6 lg:px-0 py-16 lg:py-24">
        <div className="flex items-center gap-2 mb-6" style={{ color: "#8B92A0" }}>
          <ShieldCheck size={15} />
          <span className="text-xs tracking-wide">MissionHQ</span>
        </div>

        <h1
          className="text-4xl lg:text-6xl leading-tight mb-5 lg:mb-6"
          style={{ fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 700, color: "#EDEAE3" }}
        >
          What's costing you time, money, or sleep right now?
        </h1>
        <p className="text-[15px] lg:text-lg leading-relaxed mb-9 lg:mb-12" style={{ color: "#8B92A0" }}>
          Don't worry about describing a "project." Just tell us the problem, in your own words —
          we'll turn it into a plan.
        </p>

        <div className="space-y-8 lg:space-y-11">
          <Field label="The problem">
            <textarea
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              rows={4}
              placeholder="e.g. We miss calls after 6pm and lose bookings to competitors who answer faster."
              className="w-full rounded-md p-3.5 lg:p-5 text-[15px] lg:text-lg outline-none resize-none"
              style={inputStyle}
            />
          </Field>

          <div className="grid grid-cols-2 gap-4 lg:gap-6">
            <Field label="Your business">
              <input
                value={business}
                onChange={(e) => setBusiness(e.target.value)}
                placeholder="Company or your name"
                className="w-full rounded-md p-3 lg:p-4 text-[15px] lg:text-lg outline-none"
                style={inputStyle}
              />
            </Field>
            <Field label="Email">
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-md p-3 lg:p-4 text-[15px] lg:text-lg outline-none"
                style={inputStyle}
              />
            </Field>
          </div>

          <Field label="How soon does this need to be fixed?">
            <PillGroup options={URGENCY_OPTIONS} value={urgency} onChange={setUrgency} />
          </Field>

          <Field label="Rough budget in mind (helps us scope realistically)">
            <PillGroup options={BUDGET_OPTIONS} value={budget} onChange={setBudget} />
          </Field>
        </div>

        {error && (
          <div className="text-sm mt-6" style={{ color: "#C1543C" }}>
            {error}
          </div>
        )}

        <button
          disabled={!canSubmit || submitting}
          onClick={handleSubmit}
          className="w-full rounded-md py-3.5 lg:py-5 text-[15px] lg:text-lg font-semibold flex items-center justify-center gap-2 transition hover:brightness-110 mt-10 lg:mt-14"
          style={{
            background: canSubmit && !submitting ? "#E8A33D" : "#2B323C",
            color: canSubmit && !submitting ? "#14181D" : "#556070",
            cursor: canSubmit && !submitting ? "pointer" : "not-allowed",
          }}
        >
          {submitting ? "Sending…" : "Send this to us"} {!submitting && <ArrowRight size={15} />}
        </button>

        <div className="grid grid-cols-3 gap-3 lg:gap-6 text-center mt-10 lg:mt-14">
          <div className="flex flex-col items-center gap-1.5 lg:gap-2.5">
            <Clock3 size={16} className="lg:w-5 lg:h-5" color="#8B92A0" />
            <span className="text-xs lg:text-sm leading-tight" style={{ color: "#8B92A0" }}>Reply within 1 business day</span>
          </div>
          <div className="flex flex-col items-center gap-1.5 lg:gap-2.5">
            <MessageSquareText size={16} className="lg:w-5 lg:h-5" color="#8B92A0" />
            <span className="text-xs lg:text-sm leading-tight" style={{ color: "#8B92A0" }}>Plain-language scope, not jargon</span>
          </div>
          <div className="flex flex-col items-center gap-1.5 lg:gap-2.5">
            <ShieldCheck size={16} className="lg:w-5 lg:h-5" color="#8B92A0" />
            <span className="text-xs lg:text-sm leading-tight" style={{ color: "#8B92A0" }}>You approve before we build</span>
          </div>
        </div>
      </div>
    </div>
  );
}
