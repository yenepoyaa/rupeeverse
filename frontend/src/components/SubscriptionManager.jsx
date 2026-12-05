import React, { useState } from "react";
import { Plus, Edit2, Trash2, Check, X, Bell, CheckCircle2 } from "lucide-react";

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
          <Bell size={19} color="#f43f5e" />
          Subscriptions Manager
        </h2>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setIsAdding(true);
          }}
          className="pill-btn"
          style={{
            background: "rgba(16, 185, 129, 0.16)",
            borderColor: "rgba(16, 185, 129, 0.4)",
            color: "#34d399",
          }}
        >
          <Plus size={14} /> Add
        </button>
      </div>

      {(isAdding || editingId) && (
        <form
          onSubmit={handleSave}
          style={{
            background: "rgba(7, 11, 20, 0.85)",
            border: "1px solid rgba(56, 189, 248, 0.3)",
            borderRadius: "16px",
            padding: "1rem",
            marginBottom: "1rem",
          }}
        >
          <div style={{ fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.6rem", color: "#38bdf8" }}>
            {editingId ? "Edit Subscription" : "Add Subscription"}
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
              placeholder="Due info (e.g., Monthly • 10th)"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="clean-input"
            />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.75rem" }}>
            <button type="button" onClick={resetForm} className="pill-btn">
              <X size={14} /> Cancel
            </button>
            <button type="submit" className="btn-primary" style={{ padding: "0.45rem 1rem", fontSize: "0.82rem" }}>
              <Check size={14} /> Save
            </button>
          </div>
        </form>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
        {subscriptions.length === 0 && (
          <div style={{ fontSize: "0.84rem", color: "#94a3b8", textAlign: "center", padding: "0.85rem" }}>
            No subscriptions yet. Click "Add" to create one.
          </div>
        )}

        {subscriptions.map((sub) => (
          <div key={sub.id} className="sub-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.94rem" }}>{sub.name}</div>
              <div style={{ fontSize: "0.76rem", color: "#94a3b8" }}>{sub.due}</div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <span style={{ fontWeight: 800, fontSize: "0.95rem", marginRight: "0.2rem" }}>
                {formatINR(sub.amount)}
              </span>

              <button
                type="button"
                onClick={() => onTogglePaid(sub)}
                className="pill-btn"
                style={{
                  background: sub.paid ? "rgba(16, 185, 129, 0.2)" : undefined,
                  borderColor: sub.paid ? "#10b981" : undefined,
                  color: sub.paid ? "#34d399" : undefined,
                }}
              >
                <CheckCircle2 size={13} />
                {sub.paid ? "Paid" : "Pay"}
              </button>

              <button type="button" onClick={() => startEdit(sub)} className="pill-btn" title="Edit">
                <Edit2 size={13} />
              </button>

              <button
                type="button"
                onClick={() => onDelete(sub.id)}
                className="pill-btn"
                style={{ color: "#fb7185", borderColor: "rgba(244, 63, 94, 0.3)" }}
                title="Delete"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}