import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Check, Clock, MessageCircle, ShieldCheck, ChevronRight, Loader2 } from "lucide-react";
import API_BASE from "../api";

const STEPS = [
  { key: "scoping", label: "We're planning it" },
  { key: "building", label: "It's being built" },
  { key: "review", label: "Ready for your review" },
  { key: "done", label: "Done" },
];

const PHASE_MAP = {
  scoping: 0,
  building: 1,
  client_review: 2,
  accepted: 3,
};

function money(cents, currency) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

function ProgressRail({ step }) {
  return (
    <div className="flex items-center w-full mb-10">
      {STEPS.map((s, i) => {
        const state = i < step ? "done" : i === step ? "active" : "pending";
        return (
          <div key={s.key} className="flex flex-col items-center gap-2.5 flex-1">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center border transition"
              style={{
                borderColor: state === "pending" ? "#2B323C" : state === "active" ? "#E8A33D" : "#4FA8A0",
                background:
                  state === "active" ? "rgba(232,163,61,0.14)" : state === "done" ? "rgba(79,168,160,0.14)" : "transparent",
              }}
            >
              {state === "done" ? (
                <Check size={16} color="#4FA8A0" />
              ) : (
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: state === "active" ? "#E8A33D" : "#3A424E" }}
                />
              )}
            </div>
            <span
              className="text-xs text-center leading-tight px-1"
              style={{ color: state === "pending" ? "#556070" : "#EDEAE3", fontWeight: state === "active" ? 600 : 400 }}
            >
              {s.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function ClientMissionView() {
  const { id } = useParams();
  const [mission, setMission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [decision, setDecision] = useState(null);
  const [showFeedbackBox, setShowFeedbackBox] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchMission();
  }, [id]);

  async function fetchMission() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/missions/${id}`);
      if (!res.ok) throw new Error("Mission not found.");
      const data = await res.json();
      setMission(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove() {
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/missions/${id}/advance`, { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || "Could not approve.");
      }
      setDecision("approved");
      await fetchMission();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequestChanges() {
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/missions/${id}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback }),
      });
      if (!res.ok) throw new Error("Could not send feedback.");
      setDecision("changes_requested");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center" style={{ background: "#14181D" }}>
        <Loader2 size={24} className="animate-spin" color="#8B92A0" />
      </div>
    );
  }

  if (error || !mission) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center" style={{ background: "#14181D", color: "#C1543C" }}>
        <p>{error || "Mission not found."}</p>
      </div>
    );
  }

  const stepIndex = PHASE_MAP[mission.phase] ?? 0;
  const atReview = mission.phase === "client_review" && !decision;
  const isDone = mission.phase === "accepted";

  return (
    <div className="min-h-screen w-full flex items-center justify-center" style={{ background: "#14181D", fontFamily: "'Inter', sans-serif" }}>
      <div className="w-full max-w-xl px-6 py-14">
        <div className="flex items-center gap-2 mb-8" style={{ color: "#8B92A0" }}>
          <ShieldCheck size={15} />
          <span className="text-xs tracking-wide">Your project with MissionHQ</span>
        </div>

        <h1
          className="text-3xl mb-3 leading-tight"
          style={{ fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 700, color: "#EDEAE3" }}
        >
          {mission.title}
        </h1>
        {mission.problem_statement && (
          <p className="text-sm leading-relaxed mb-10" style={{ color: "#8B92A0" }}>
            {mission.problem_statement}
          </p>
        )}

        <div className="rounded-lg border p-6 mb-8" style={{ background: "#1B2027", borderColor: "#2B323C" }}>
          <ProgressRail step={isDone ? 3 : decision === "changes_requested" ? stepIndex : atReview ? stepIndex : stepIndex} />

          {atReview && (
            <>
              <p className="text-sm leading-relaxed mb-4" style={{ color: "#EDEAE3" }}>
                {mission.criteria?.length > 0
                  ? mission.criteria.filter((c) => c.done).length + " of " + mission.criteria.length + " criteria met."
                  : "The engineer has submitted the deliverables for your review."}
              </p>
              {mission.criteria?.map((c) => (
                <div key={c.id} className="flex items-center gap-2 mb-2 text-sm">
                  <span
                    className="w-4 h-4 rounded flex items-center justify-center shrink-0 border"
                    style={{
                      borderColor: c.done ? "#4FA8A0" : "#3A424E",
                      background: c.done ? "rgba(79,168,160,0.15)" : "transparent",
                    }}
                  >
                    {c.done && <Check size={10} color="#4FA8A0" />}
                  </span>
                  <span style={{ color: c.done ? "#8B92A0" : "#EDEAE3", textDecoration: c.done ? "line-through" : "none" }}>
                    {c.label}
                  </span>
                </div>
              ))}
            </>
          )}

          {isDone && (
            <div className="flex items-center gap-2 text-sm" style={{ color: "#4FA8A0" }}>
              <Check size={16} /> Mission accepted — payment released.
            </div>
          )}

          {decision === "approved" && (
            <div className="flex items-center gap-2 text-sm" style={{ color: "#4FA8A0" }}>
              <Check size={16} /> Approved — you'll be notified once the transfer completes.
            </div>
          )}

          {decision === "changes_requested" && (
            <div className="flex items-center gap-2 text-sm" style={{ color: "#E8A33D" }}>
              <MessageCircle size={16} /> Feedback sent — the engineer will follow up with an update.
            </div>
          )}
        </div>

        {atReview && !showFeedbackBox && !submitting && (
          <div className="flex gap-3 mb-10">
            <button
              onClick={handleApprove}
              className="flex-1 rounded-md py-3 text-sm font-medium transition hover:brightness-110"
              style={{ background: "#4FA8A0", color: "#0D1512" }}
            >
              This works — approve it
            </button>
            <button
              onClick={() => setShowFeedbackBox(true)}
              className="flex-1 rounded-md py-3 text-sm font-medium border transition"
              style={{ borderColor: "#3A424E", color: "#EDEAE3" }}
            >
              Ask for a change
            </button>
          </div>
        )}

        {showFeedbackBox && !decision && (
          <div className="mb-10">
            <label className="block text-xs uppercase tracking-widest mb-2" style={{ color: "#8B92A0" }}>
              What should be different?
            </label>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={3}
              placeholder="Be as specific as you can — this goes straight to your engineer."
              className="w-full rounded-md p-3 text-sm outline-none resize-none mb-3"
              style={{ background: "#1B2027", color: "#EDEAE3", border: "1px solid #2B323C" }}
            />
            <button
              disabled={!feedback.trim() || submitting}
              onClick={handleRequestChanges}
              className="rounded-md px-4 py-2.5 text-sm font-medium transition"
              style={{
                background: feedback.trim() && !submitting ? "#E8A33D" : "#2B323C",
                color: feedback.trim() && !submitting ? "#14181D" : "#556070",
                cursor: feedback.trim() && !submitting ? "pointer" : "not-allowed",
              }}
            >
              Send feedback
            </button>
          </div>
        )}

        <div className="rounded-lg border p-5 flex items-center justify-between" style={{ borderColor: "#2B323C" }}>
          <div>
            <div className="text-xs uppercase tracking-widest mb-1" style={{ color: "#8B92A0" }}>Project total</div>
            <div className="font-mono text-lg" style={{ color: "#EDEAE3" }}>{money(mission.budget_cents, mission.currency)}</div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-widest mb-1" style={{ color: "#8B92A0" }}>Payment status</div>
            <div className="text-sm" style={{ color: mission.payment_status === "released" ? "#4FA8A0" : "#EDEAE3" }}>
              {mission.payment_status === "unfunded" && "Awaiting payment"}
              {mission.payment_status === "funded" && "Paid — held until you approve"}
              {mission.payment_status === "released" && "Released to your engineer"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
