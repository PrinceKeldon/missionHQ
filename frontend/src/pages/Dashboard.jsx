import { useState, useEffect, useMemo } from "react";
import { Plus, X, Check, Clock, User, Banknote, ChevronRight, Radio, AlertTriangle, Inbox, Archive, ClipboardCheck, Loader2, RefreshCcw } from "lucide-react";
import API_BASE from "../api";

const DASHBOARD_PASSWORD = import.meta.env.VITE_DASHBOARD_PASSWORD || "missionhq";

const ENGINEERS = [
  { id: "e1", name: "Amara N." },
  { id: "e2", name: "Josh T." },
  { id: "e3", name: "Priya R." },
  { id: "e4", name: "Milo K." },
];

const PHASES = ["Scoping", "Building", "Client Review", "Accepted"];

const URGENCY_LABELS = {
  this_week: "This week",
  this_month: "This month",
  exploring: "Just exploring",
};

const BUDGET_LABELS = {
  under_1k: "Under €1,000",
  "1k_3k": "€1,000 – €3,000",
  "3k_plus": "€3,000+",
  not_sure: "Not sure yet",
};

const hrs = (n) => n * 60 * 60 * 1000;

function timeParts(ms) {
  const overdue = ms < 0;
  const abs = Math.abs(ms);
  const h = Math.floor(abs / hrs(1));
  const m = Math.floor((abs % hrs(1)) / 60000);
  const s = Math.floor((abs % 60000) / 1000);
  return { overdue, h, m, s };
}

function Countdown({ deadline, muted }) {
  const [ms, setMs] = useState(deadline - Date.now());
  useEffect(() => {
    const t = setInterval(() => setMs(deadline - Date.now()), 1000);
    return () => clearInterval(t);
  }, [deadline]);
  const { overdue, h, m, s } = timeParts(ms);
  const pad = (n) => String(n).padStart(2, "0");
  const color = overdue ? "#C1543C" : muted ? "#8B92A0" : "#E8A33D";
  return (
    <div
      className="font-mono tracking-wider text-2xl"
      style={{ color, textShadow: overdue || muted ? "none" : "0 0 14px rgba(232,163,61,0.35)" }}
    >
      {overdue ? "−" : ""}
      {pad(h)}:{pad(m)}:{pad(s)}
    </div>
  );
}

function PhaseTracker({ phase }) {
  return (
    <div className="flex items-center gap-0 w-full">
      {PHASES.map((p, i) => {
        const state = i < phase ? "done" : i === phase ? "active" : "pending";
        return (
          <div key={p} className="flex flex-col items-center gap-2 flex-1">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono border"
              style={{
                borderColor: state === "pending" ? "#2B323C" : state === "active" ? "#E8A33D" : "#4FA8A0",
                background: state === "active" ? "rgba(232,163,61,0.12)" : state === "done" ? "rgba(79,168,160,0.12)" : "transparent",
                color: state === "pending" ? "#8B92A0" : state === "active" ? "#E8A33D" : "#4FA8A0",
              }}
            >
              {state === "done" ? <Check size={14} /> : i + 1}
            </div>
            <span
              className="text-[11px] uppercase tracking-widest font-medium"
              style={{ color: state === "pending" ? "#556070" : "#EDEAE3" }}
            >
              {p}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function NewMissionModal({ onClose, onCreate }) {
  const [title, setTitle] = useState("");
  const [client, setClient] = useState("");
  const [problem, setProblem] = useState("");
  const [engineerId, setEngineerId] = useState(ENGINEERS[0].id);
  const [budget, setBudget] = useState("");
  const [hoursWindow, setHoursWindow] = useState("96");

  const canCreate = title.trim() && client.trim() && budget;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        className="w-full max-w-lg rounded-lg border p-6"
        style={{ background: "#1B2027", borderColor: "#2B323C" }}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg tracking-wide" style={{ fontFamily: "'Big Shoulders Display', sans-serif", color: "#EDEAE3" }}>
            NEW MISSION
          </h2>
          <button onClick={onClose} className="text-[#8B92A0] hover:text-[#EDEAE3]">
            <X size={18} />
          </button>
        </div>

        <label className="block text-xs uppercase tracking-widest text-[#8B92A0] mb-1">What's the problem?</label>
        <textarea
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          placeholder="e.g. We keep double-booking appointments and it's costing us no-shows."
          className="w-full rounded-md p-2.5 mb-4 text-sm outline-none resize-none"
          rows={2}
          style={{ background: "#14181D", color: "#EDEAE3", border: "1px solid #2B323C" }}
        />

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-xs uppercase tracking-widest text-[#8B92A0] mb-1">Mission title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Appointment reminder line"
              className="w-full rounded-md p-2.5 text-sm outline-none"
              style={{ background: "#14181D", color: "#EDEAE3", border: "1px solid #2B323C" }}
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-widest text-[#8B92A0] mb-1">Client</label>
            <input
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder="Client or business name"
              className="w-full rounded-md p-2.5 text-sm outline-none"
              style={{ background: "#14181D", color: "#EDEAE3", border: "1px solid #2B323C" }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          <div>
            <label className="block text-xs uppercase tracking-widest text-[#8B92A0] mb-1">Engineer</label>
            <select
              value={engineerId}
              onChange={(e) => setEngineerId(e.target.value)}
              className="w-full rounded-md p-2.5 text-sm outline-none"
              style={{ background: "#14181D", color: "#EDEAE3", border: "1px solid #2B323C" }}
            >
              {ENGINEERS.map((en) => (
                <option key={en.id} value={en.id}>{en.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-widest text-[#8B92A0] mb-1">Budget (€)</label>
            <input
              value={budget}
              onChange={(e) => setBudget(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="2400"
              className="w-full rounded-md p-2.5 text-sm outline-none font-mono"
              style={{ background: "#14181D", color: "#EDEAE3", border: "1px solid #2B323C" }}
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-widest text-[#8B92A0] mb-1">Window (hrs)</label>
            <input
              value={hoursWindow}
              onChange={(e) => setHoursWindow(e.target.value.replace(/[^0-9]/g, ""))}
              className="w-full rounded-md p-2.5 text-sm outline-none font-mono"
              style={{ background: "#14181D", color: "#EDEAE3", border: "1px solid #2B323C" }}
            />
          </div>
        </div>

        <button
          disabled={!canCreate}
          onClick={() =>
            onCreate({
              title,
              client,
              engineerId,
              budget: Number(budget) || 0,
              deadline: Date.now() + hrs(Number(hoursWindow) || 96),
            })
          }
          className="w-full rounded-md py-2.5 text-sm font-medium tracking-wide transition"
          style={{
            background: canCreate ? "#E8A33D" : "#2B323C",
            color: canCreate ? "#14181D" : "#556070",
            cursor: canCreate ? "pointer" : "not-allowed",
          }}
        >
          Open mission
        </button>
      </div>
    </div>
  );
}

function ScopeLeadModal({ lead, onClose, onConvert }) {
  const [title, setTitle] = useState("");
  const [engineerId, setEngineerId] = useState(ENGINEERS[0].id);
  const [budget, setBudget] = useState("");
  const [hoursWindow, setHoursWindow] = useState("96");
  const [criteria, setCriteria] = useState([""]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const canSubmit = title.trim() && budget && !submitting;

  function updateCriterion(i, value) {
    setCriteria((prev) => prev.map((c, idx) => (idx === i ? value : c)));
  }
  function addCriterionField() {
    setCriteria((prev) => [...prev, ""]);
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      await onConvert(lead, {
        title,
        engineer_id: engineerId,
        budget_cents: Number(budget) * 100,
        deadline: new Date(Date.now() + Number(hoursWindow || 96) * 60 * 60 * 1000).toISOString(),
        criteria: criteria.map((c) => c.trim()).filter(Boolean),
      });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-lg rounded-lg border p-6" style={{ background: "#1B2027", borderColor: "#2B323C" }}>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg tracking-wide" style={{ fontFamily: "'Big Shoulders Display', sans-serif", color: "#EDEAE3" }}>
            SCOPE THIS INTO A MISSION
          </h2>
          <button onClick={onClose} className="text-[#8B92A0] hover:text-[#EDEAE3]">
            <X size={18} />
          </button>
        </div>
        <p className="text-xs mb-5" style={{ color: "#8B92A0" }}>{lead.business_name}</p>

        <div className="rounded-md p-3 mb-4 text-sm" style={{ background: "#14181D", color: "#8B92A0", border: "1px solid #2B323C" }}>
          "{lead.problem_statement}"
        </div>

        <label className="block text-xs uppercase tracking-widest text-[#8B92A0] mb-1">Mission title</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. After-hours booking line"
          className="w-full rounded-md p-2.5 mb-4 text-sm outline-none"
          style={{ background: "#14181D", color: "#EDEAE3", border: "1px solid #2B323C" }}
        />

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div>
            <label className="block text-xs uppercase tracking-widest text-[#8B92A0] mb-1">Engineer</label>
            <select
              value={engineerId}
              onChange={(e) => setEngineerId(e.target.value)}
              className="w-full rounded-md p-2.5 text-sm outline-none"
              style={{ background: "#14181D", color: "#EDEAE3", border: "1px solid #2B323C" }}
            >
              {ENGINEERS.map((en) => (
                <option key={en.id} value={en.id}>{en.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-widest text-[#8B92A0] mb-1">Price (€)</label>
            <input
              value={budget}
              onChange={(e) => setBudget(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="2400"
              className="w-full rounded-md p-2.5 text-sm outline-none font-mono"
              style={{ background: "#14181D", color: "#EDEAE3", border: "1px solid #2B323C" }}
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-widest text-[#8B92A0] mb-1">Window (hrs)</label>
            <input
              value={hoursWindow}
              onChange={(e) => setHoursWindow(e.target.value.replace(/[^0-9]/g, ""))}
              className="w-full rounded-md p-2.5 text-sm outline-none font-mono"
              style={{ background: "#14181D", color: "#EDEAE3", border: "1px solid #2B323C" }}
            />
          </div>
        </div>

        <label className="block text-xs uppercase tracking-widest text-[#8B92A0] mb-1">
          Acceptance criteria — what "done" means
        </label>
        <div className="space-y-2 mb-2">
          {criteria.map((c, i) => (
            <input
              key={i}
              value={c}
              onChange={(e) => updateCriterion(i, e.target.value)}
              placeholder={`Criterion ${i + 1}`}
              className="w-full rounded-md p-2.5 text-sm outline-none"
              style={{ background: "#14181D", color: "#EDEAE3", border: "1px solid #2B323C" }}
            />
          ))}
        </div>
        <button
          onClick={addCriterionField}
          className="text-xs mb-5 hover:underline"
          style={{ color: "#4FA8A0" }}
        >
          + Add another criterion
        </button>

        {error && <div className="text-sm mb-3" style={{ color: "#C1543C" }}>{error}</div>}

        <button
          disabled={!canSubmit}
          onClick={handleSubmit}
          className="w-full rounded-md py-2.5 text-sm font-medium tracking-wide transition flex items-center justify-center gap-2"
          style={{
            background: canSubmit ? "#E8A33D" : "#2B323C",
            color: canSubmit ? "#14181D" : "#556070",
            cursor: canSubmit ? "pointer" : "not-allowed",
          }}
        >
          {submitting && <Loader2 size={14} className="animate-spin" />}
          {submitting ? "Creating mission…" : "Create mission from this lead"}
        </button>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState(false);

  const [missions, setMissions] = useState([]);
  const [missionsLoading, setMissionsLoading] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [showNew, setShowNew] = useState(false);

  const [activeTab, setActiveTab] = useState("missions");
  const [leads, setLeads] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadsError, setLeadsError] = useState(null);
  const [selectedLeadId, setSelectedLeadId] = useState(null);
  const [scopingLead, setScopingLead] = useState(null);

  async function fetchMissions() {
    setMissionsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/missions`);
      if (!res.ok) throw new Error("Failed to load missions.");
      const data = await res.json();
      setMissions(data);
      if (data.length > 0 && !selectedId) {
        setSelectedId(data[0].id);
      }
    } catch {
    } finally {
      setMissionsLoading(false);
    }
  }

  async function fetchLeads() {
    setLeadsLoading(true);
    setLeadsError(null);
    try {
      const res = await fetch(`${API_BASE}/leads`);
      if (!res.ok) throw new Error("The API responded but something went wrong loading leads.");
      const data = await res.json();
      setLeads(data);
    } catch {
      setLeadsError("Can't reach the API — is it running on " + API_BASE + "?");
    } finally {
      setLeadsLoading(false);
    }
  }

  useEffect(() => {
    fetchMissions();
    fetchLeads();
  }, []);

  async function archiveLead(leadId) {
    try {
      const res = await fetch(`${API_BASE}/leads/${leadId}/archive`, { method: "PATCH" });
      if (!res.ok) throw new Error();
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: "archived" } : l)));
    } catch {
      setLeadsError("Couldn't archive that lead — try again.");
    }
  }

  async function convertLeadToMission(lead, formValues) {
    const res = await fetch(`${API_BASE}/leads/${lead.id}/convert`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formValues),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail || "Couldn't create the mission from this lead.");
    }
    const mission = await res.json();
    await fetchMissions();
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, status: "scoped", mission_id: mission.id } : l)));
    setScopingLead(null);
    setActiveTab("missions");
    setSelectedId(mission.id);
  }

  async function createMission(data) {
    const body = {
      title: data.title,
      client_name: data.client,
      budget_cents: data.budget * 100,
      engineer_id: data.engineerId,
      deadline: new Date(data.deadline).toISOString(),
    };
    const res = await fetch(`${API_BASE}/missions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return;
    const mission = await res.json();
    await fetchMissions();
    setSelectedId(mission.id);
    setShowNew(false);
  }

  async function toggleCriterion(missionId, critId) {
    try {
      const res = await fetch(`${API_BASE}/missions/${missionId}/criteria/${critId}/toggle`, { method: "PATCH" });
      if (!res.ok) return;
      await fetchMissions();
    } catch {}
  }

  async function advancePhase(missionId) {
    try {
      const res = await fetch(`${API_BASE}/missions/${missionId}/advance`, { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        alert(body.detail || "Couldn't advance phase.");
        return;
      }
      await fetchMissions();
    } catch {}
  }

  const selected = useMemo(() => missions.find((m) => m.id === selectedId), [missions, selectedId]);
  const newLeadsCount = leads.filter((l) => l.status === "new").length;

  const engineerName = (id) => ENGINEERS.find((e) => e.id === id)?.name ?? "Unassigned";

  const phaseOrder = { scoping: 0, building: 1, client_review: 2, accepted: 3 };

  const sorted = [...missions].sort((a, b) => {
    const da = a.deadline ? new Date(a.deadline).getTime() : Infinity;
    const db = b.deadline ? new Date(b.deadline).getTime() : Infinity;
    return da - db;
  });

  if (!authenticated) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center" style={{ background: "#14181D" }}>
        <div className="w-full max-w-sm px-6">
          <div className="flex items-center gap-2 mb-8 justify-center" style={{ color: "#E8A33D" }}>
            <Radio size={20} />
            <span
              className="text-2xl tracking-wide"
              style={{ fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 700 }}
            >
              MISSIONHQ
            </span>
          </div>
          <h1 className="text-lg mb-6 text-center" style={{ fontFamily: "'Big Shoulders Display', sans-serif", color: "#EDEAE3", letterSpacing: "0.05em" }}>
            DASHBOARD ACCESS
          </h1>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && setAuthenticated(password === DASHBOARD_PASSWORD) || setAuthError(true)}
            placeholder="Enter password"
            className="w-full rounded-md p-3 text-sm outline-none mb-3 font-mono"
            style={{ background: "#14181D", color: "#EDEAE3", border: "1px solid #2B323C" }}
          />
          <button
            onClick={() => {
              if (password === DASHBOARD_PASSWORD) {
                setAuthenticated(true);
                setAuthError(false);
              } else {
                setAuthError(true);
              }
            }}
            className="w-full rounded-md py-2.5 text-sm font-medium tracking-wide transition"
            style={{
              background: password ? "#E8A33D" : "#2B323C",
              color: password ? "#14181D" : "#556070",
              cursor: password ? "pointer" : "not-allowed",
            }}
          >
            Enter
          </button>
          {authError && (
            <p className="text-sm mt-3 text-center" style={{ color: "#C1543C" }}>Incorrect password.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen w-full flex"
      style={{ background: "#14181D", color: "#EDEAE3", fontFamily: "'Inter', sans-serif" }}
    >
      {/* Sidebar */}
      <aside className="w-80 shrink-0 border-r flex flex-col" style={{ borderColor: "#2B323C" }}>
        <div className="px-5 py-5 border-b flex items-center justify-between" style={{ borderColor: "#2B323C" }}>
          <div className="flex items-center gap-2">
            <Radio size={16} color="#E8A33D" />
            <span
              className="text-lg tracking-wide"
              style={{ fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 700 }}
            >
              MISSIONHQ
            </span>
          </div>
        </div>

        <div className="flex px-5 pt-4 gap-1">
          <button
            onClick={() => setActiveTab("missions")}
            className="flex-1 rounded-md py-1.5 text-xs font-medium uppercase tracking-widest transition"
            style={{
              background: activeTab === "missions" ? "#232932" : "transparent",
              color: activeTab === "missions" ? "#EDEAE3" : "#556070",
            }}
          >
            Missions
          </button>
          <button
            onClick={() => setActiveTab("leads")}
            className="flex-1 rounded-md py-1.5 text-xs font-medium uppercase tracking-widest transition flex items-center justify-center gap-1.5"
            style={{
              background: activeTab === "leads" ? "#232932" : "transparent",
              color: activeTab === "leads" ? "#EDEAE3" : "#556070",
            }}
          >
            Leads
            {newLeadsCount > 0 && (
              <span
                className="rounded-full text-[10px] font-mono px-1.5 py-0.5"
                style={{ background: "#E8A33D", color: "#14181D" }}
              >
                {newLeadsCount}
              </span>
            )}
          </button>
        </div>

        {activeTab === "missions" && (
          <>
            <button
              onClick={() => setShowNew(true)}
              className="mx-5 mt-3 mb-2 rounded-md py-2 text-sm font-medium flex items-center justify-center gap-1.5 transition hover:brightness-110"
              style={{ background: "#E8A33D", color: "#14181D" }}
            >
              <Plus size={15} /> New mission
            </button>

            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
              {missionsLoading && (
                <div className="flex items-center gap-2 text-xs px-2 py-3" style={{ color: "#8B92A0" }}>
                  <Loader2 size={13} className="animate-spin" /> Loading missions…
                </div>
              )}
              {!missionsLoading && sorted.length === 0 && (
                <div className="text-xs px-2 py-3" style={{ color: "#556070" }}>
                  No missions yet. Create one or convert a lead.
                </div>
              )}
              {sorted.map((m) => {
                const active = m.id === selectedId;
                const deadlineMs = m.deadline ? new Date(m.deadline).getTime() : Infinity;
                const remaining = deadlineMs - Date.now();
                const phaseIdx = phaseOrder[m.phase] ?? 0;
                const overdue = remaining < 0 && phaseIdx < 3;
                return (
                  <button
                    key={m.id}
                    onClick={() => setSelectedId(m.id)}
                    className="w-full text-left rounded-md px-3 py-2.5 transition"
                    style={{
                      background: active ? "#232932" : "transparent",
                      border: active ? "1px solid #3A424E" : "1px solid transparent",
                    }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium truncate" style={{ color: "#EDEAE3" }}>{m.title}</span>
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0 ml-2"
                        style={{
                          background:
                            phaseIdx === 3 ? "#4FA8A0" : overdue ? "#C1543C" : "#E8A33D",
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs" style={{ color: "#8B92A0" }}>
                      <span className="truncate">{m.client_name}</span>
                      <span className="font-mono ml-2 shrink-0">{PHASES[phaseIdx]}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {activeTab === "leads" && (
          <>
            <div className="flex items-center justify-between mx-5 mt-3 mb-2">
              <span className="text-xs uppercase tracking-widest" style={{ color: "#8B92A0" }}>
                Incoming
              </span>
              <button onClick={fetchLeads} className="text-[#8B92A0] hover:text-[#EDEAE3]" title="Refresh">
                <RefreshCcw size={13} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
              {leadsLoading && (
                <div className="flex items-center gap-2 text-xs px-2 py-3" style={{ color: "#8B92A0" }}>
                  <Loader2 size={13} className="animate-spin" /> Loading leads…
                </div>
              )}
              {leadsError && (
                <div className="text-xs px-2 py-3 leading-relaxed" style={{ color: "#C1543C" }}>
                  {leadsError}
                </div>
              )}
              {!leadsLoading && !leadsError && leads.length === 0 && (
                <div className="text-xs px-2 py-3" style={{ color: "#556070" }}>
                  No inquiries yet. New submissions from the client intake page will show up here.
                </div>
              )}
              {leads.map((l) => {
                const active = l.id === selectedLeadId;
                return (
                  <button
                    key={l.id}
                    onClick={() => setSelectedLeadId(l.id)}
                    className="w-full text-left rounded-md px-3 py-2.5 transition"
                    style={{
                      background: active ? "#232932" : "transparent",
                      border: active ? "1px solid #3A424E" : "1px solid transparent",
                      opacity: l.status === "archived" ? 0.5 : 1,
                    }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium truncate" style={{ color: "#EDEAE3" }}>{l.business_name}</span>
                      <span
                        className="text-[10px] uppercase tracking-widest shrink-0 ml-2"
                        style={{ color: l.status === "new" ? "#E8A33D" : l.status === "scoped" ? "#4FA8A0" : "#556070" }}
                      >
                        {l.status}
                      </span>
                    </div>
                    <div className="text-xs truncate" style={{ color: "#8B92A0" }}>{l.problem_statement}</div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        {activeTab === "leads" ? (
          (() => {
            const lead = leads.find((l) => l.id === selectedLeadId);
            if (!lead) {
              return (
                <div className="h-full flex flex-col items-center justify-center gap-3 text-[#556070]">
                  <Inbox size={28} />
                  <span>Select an inquiry to review it</span>
                </div>
              );
            }
            return (
              <div className="max-w-2xl mx-auto px-10 py-10">
                <div className="text-xs uppercase tracking-widest mb-2" style={{ color: "#8B92A0" }}>
                  New inquiry · {new Date(lead.created_at).toLocaleString()}
                </div>
                <h1
                  className="text-3xl mb-5"
                  style={{ fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 700 }}
                >
                  {lead.business_name}
                </h1>

                <div className="rounded-lg border p-5 mb-6" style={{ background: "#1B2027", borderColor: "#2B323C" }}>
                  <div className="text-xs uppercase tracking-widest mb-2" style={{ color: "#8B92A0" }}>
                    In their words
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: "#EDEAE3" }}>
                    "{lead.problem_statement}"
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-8 text-sm">
                  <div>
                    <div className="text-xs uppercase tracking-widest mb-1" style={{ color: "#8B92A0" }}>Contact</div>
                    <div style={{ color: "#EDEAE3" }}>{lead.email}</div>
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-widest mb-1" style={{ color: "#8B92A0" }}>Urgency</div>
                    <div style={{ color: "#EDEAE3" }}>{URGENCY_LABELS[lead.urgency] || "—"}</div>
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-widest mb-1" style={{ color: "#8B92A0" }}>Budget in mind</div>
                    <div style={{ color: "#EDEAE3" }}>{BUDGET_LABELS[lead.budget_range] || "—"}</div>
                  </div>
                </div>

                {lead.status === "new" && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => setScopingLead(lead)}
                      className="flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition hover:brightness-110"
                      style={{ background: "#E8A33D", color: "#14181D" }}
                    >
                      <ClipboardCheck size={15} /> Scope into a mission
                    </button>
                    <button
                      onClick={() => archiveLead(lead.id)}
                      className="flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium border transition"
                      style={{ borderColor: "#3A424E", color: "#8B92A0" }}
                    >
                      <Archive size={15} /> Archive
                    </button>
                  </div>
                )}
                {lead.status === "scoped" && (
                  <div className="flex items-center gap-2 text-sm" style={{ color: "#4FA8A0" }}>
                    <Check size={16} /> Already converted into a mission.
                  </div>
                )}
                {lead.status === "archived" && (
                  <div className="flex items-center gap-2 text-sm" style={{ color: "#556070" }}>
                    <Archive size={16} /> Archived.
                  </div>
                )}
              </div>
            );
          })()
        ) : !selected ? (
          <div className="h-full flex items-center justify-center text-[#556070]">Select a mission</div>
        ) : (
          <div className="max-w-3xl mx-auto px-10 py-10">
            <div className="flex items-start justify-between mb-8">
              <div>
                <div className="text-xs uppercase tracking-widest mb-2" style={{ color: "#8B92A0" }}>
                  {selected.client_name}
                </div>
                <h1
                  className="text-3xl"
                  style={{ fontFamily: "'Big Shoulders Display', sans-serif", fontWeight: 700 }}
                >
                  {selected.title}
                </h1>
                <div className="flex items-center gap-4 mt-3 text-sm" style={{ color: "#8B92A0" }}>
                  <span className="flex items-center gap-1.5">
                    <User size={14} /> {engineerName(selected.engineer_id)}
                  </span>
                  <span className="flex items-center gap-1.5 font-mono">
                    <Banknote size={14} /> €{(selected.budget_cents / 100).toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] uppercase tracking-widest mb-1.5" style={{ color: "#8B92A0" }}>
                  {(phaseOrder[selected.phase] ?? 0) === 3 ? "Closed out" : "Time in phase"}
                </div>
                <Countdown
                  deadline={selected.deadline ? new Date(selected.deadline).getTime() : Date.now() + hrs(96)}
                  muted={(phaseOrder[selected.phase] ?? 0) === 3}
                />
              </div>
            </div>

            <div className="mb-10 rounded-lg border p-6" style={{ background: "#1B2027", borderColor: "#2B323C" }}>
              <PhaseTracker phase={phaseOrder[selected.phase] ?? 0} />
            </div>

            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs uppercase tracking-widest" style={{ color: "#8B92A0" }}>
                  Acceptance criteria
                </h2>
                <span className="text-xs font-mono" style={{ color: "#8B92A0" }}>
                  {selected.criteria?.filter((c) => c.done).length || 0}/{selected.criteria?.length || 0}
                </span>
              </div>
              <div className="rounded-lg border divide-y" style={{ borderColor: "#2B323C" }}>
                {(!selected.criteria || selected.criteria.length === 0) && (
                  <div className="p-4 text-sm" style={{ color: "#556070" }}>
                    No criteria defined yet — add what "done" means before build starts.
                  </div>
                )}
                {selected.criteria?.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => toggleCriterion(selected.id, c.id)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left transition hover:bg-[#20262E]"
                    style={{ borderColor: "#2B323C" }}
                  >
                    <span
                      className="w-5 h-5 rounded flex items-center justify-center shrink-0 border"
                      style={{
                        borderColor: c.done ? "#4FA8A0" : "#3A424E",
                        background: c.done ? "rgba(79,168,160,0.15)" : "transparent",
                      }}
                    >
                      {c.done && <Check size={13} color="#4FA8A0" />}
                    </span>
                    <span
                      className="text-sm"
                      style={{ color: c.done ? "#8B92A0" : "#EDEAE3", textDecoration: c.done ? "line-through" : "none" }}
                    >
                      {c.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {(phaseOrder[selected.phase] ?? 0) < 3 && (
              <button
                onClick={() => advancePhase(selected.id)}
                className="flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition hover:brightness-110"
                style={{ background: "#4FA8A0", color: "#0D1512" }}
              >
                Advance to {PHASES[Math.min((phaseOrder[selected.phase] ?? 0) + 1, PHASES.length - 1)]} <ChevronRight size={15} />
              </button>
            )}
            {(phaseOrder[selected.phase] ?? 0) === PHASES.length - 1 && (
              <div className="flex items-center gap-2 text-sm" style={{ color: "#4FA8A0" }}>
                <Check size={16} /> Mission accepted — payout released.
              </div>
            )}
          </div>
        )}
      </main>

      {showNew && <NewMissionModal onClose={() => setShowNew(false)} onCreate={createMission} />}
      {scopingLead && (
        <ScopeLeadModal
          lead={scopingLead}
          onClose={() => setScopingLead(null)}
          onConvert={convertLeadToMission}
        />
      )}
    </div>
  );
}
