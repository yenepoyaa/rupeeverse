import React, { useState } from "react";
import { Plus, Edit2, Trash2, Check, X, Bell, Award } from "lucide-react";

export default function SubscriptionManager({
  subscriptions,
  onAdd,
  onEdit,
  onDelete,
  onTogglePaid,
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");

  const resetForm = () => {
    setName("");
    setAmount("");
    setDue("");
    setIsAdding(false);
    setEditingId(null);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!name.trim() || Number(amount) <= 0) return;
    const item = {
      name: name.trim(),
      amount: Number(amount),
      due: due.trim() || "Monthly • 1st",
    };
    if (editingId) {
      onEdit(editingId, item);
    } else {
      onAdd(item);
    }
    resetForm();
  };

  const startEdit = (sub) => {
    setEditingId(sub.id);
    setName(sub.name);
    setAmount(String(sub.amount));
    setDue(sub.due);
    setIsAdding(false);
  };

  const formatINR = (val) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val || 0);

  return (
    <div className="neon-card">
      <div className="card-header">
        <h2 className="card-title">
          <Bell size={21} color="#f43f5e" />
          Subscriptions Manager
        </h2>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setIsAdding(true);
          }}
          className="btn-primary"
          style={{ padding: "0.55rem 1.15rem", fontSize: "0.84rem" }}
        >
          <Plus size={16} /> Add Subscription
        </button>
      </div>

      {(isAdding || editingId) && (
        <form
          onSubmit={handleSave}
          style={{
            background: "rgba(5, 8, 17, 0.94)",
            border: "2px solid rgba(56, 189, 248, 0.35)",
            borderRadius: "18px",
            padding: "1.15rem",
            marginBottom: "1.1rem",
          }}
        >
          <div style={{ fontSize: "0.86rem", fontWeight: 800, marginBottom: "0.7rem", color: "#38bdf8" }}>
            {editingId ? "Edit Subscription" : "New Subscription"}
          </div>
          <div className="input-group" style={{ marginTop: 0 }}>
            <input
              type="text"
              placeholder="Subscription name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="clean-input"
              required
            />
            <input
              type="number"
              placeholder="Amount (₹)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="clean-input"
              required
            />
            <input
              type="text"
              placeholder="Due info (e.g. Monthly • 10th)"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="clean-input"
            />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem", marginTop: "0.85rem" }}>
            <button type="button" onClick={resetForm} className="pill-btn">
              <X size={15} /> Cancel
            </button>
            <button type="submit" className="btn-primary" style={{ padding: "0.55rem 1.25rem", fontSize: "0.85rem" }}>
              <Check size={16} /> Save
            </button>
          </div>
        </form>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        {subscriptions.length === 0 && (
          <div style={{ fontSize: "0.88rem", color: "#94a3b8", textAlign: "center", padding: "1.25rem" }}>
            No subscriptions tracked yet. Click "Add Subscription" to add one.
          </div>
        )}

        {subscriptions.map((sub) => (
          <div key={sub.id} className="sub-row">
            <div>
              <div style={{ fontWeight: 800, fontSize: "1rem", color: "#f8fafc" }}>{sub.name}</div>
              <div style={{ fontSize: "0.78rem", color: "#94a3b8", marginTop: "0.15rem" }}>{sub.due}</div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
              <span style={{ fontWeight: 900, fontSize: "1.05rem", color: "#38bdf8" }}>
                {formatINR(sub.amount)}
              </span>

              <button
                type="button"
                onClick={() => onTogglePaid(sub)}
                className={sub.paid ? "paid-stamp-3d" : "pill-btn"}
              >
                {sub.paid ? (
                  <>
                    <Award size={16} style={{ color: "#fbbf24" }} />
                    Paid ✨ ✓
                  </>
                ) : (
                  <>
                    <Check size={15} /> Mark Paid
                  </>
                )}
              </button>

              <button type="button" onClick={() => startEdit(sub)} className="pill-btn" title="Edit">
                <Edit2 size={15} />
              </button>

              <button
                type="button"
                onClick={() => onDelete(sub.id)}
                className="pill-btn"
                style={{ color: "#fb7185", borderColor: "rgba(244, 63, 94, 0.38)" }}
                title="Delete"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}