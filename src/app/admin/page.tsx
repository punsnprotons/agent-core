"use client";

import { useEffect, useState } from "react";

type Approval = {
  id: string;
  type: string;
  title: string;
  payload: unknown;
};

type Memory = {
  id: string;
  kind: string;
  content: string;
  created_at: string;
};

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [csrf, setCsrf] = useState("");
  const [status, setStatus] = useState("");

  async function login() {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password })
    });
    const data = await response.json();
    if (!response.ok) {
      setStatus(data.error ?? "Login failed");
      return;
    }
    setCsrf(data.csrfToken);
    setStatus("Signed in");
    await refresh();
  }

  async function refresh() {
    const [approvalResponse, memoryResponse] = await Promise.all([
      fetch("/api/admin/approvals"),
      fetch("/api/admin/memory")
    ]);
    if (approvalResponse.ok) setApprovals((await approvalResponse.json()).approvals);
    if (memoryResponse.ok) setMemories((await memoryResponse.json()).memories);
  }

  async function sendChat() {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-csrf-token": csrf
      },
      body: JSON.stringify({ message })
    });
    const data = await response.json();
    if (!response.ok) {
      setStatus(data.error ?? "Chat failed");
      return;
    }
    setReply(data.reply);
    await refresh();
  }

  async function decide(id: string, decision: "approve" | "reject") {
    const response = await fetch(`/api/admin/approvals/${id}/${decision}`, {
      method: "POST",
      headers: { "x-csrf-token": csrf }
    });
    if (!response.ok) {
      const data = await response.json();
      setStatus(data.error ?? "Approval update failed");
      return;
    }
    await refresh();
  }

  useEffect(() => {
    refresh().catch(() => undefined);
  }, []);

  return (
    <main className="shell grid two">
      <section className="panel stack">
        <p className="muted">Private Admin</p>
        <h1>Agent Core Life Coach</h1>
        <div className="row">
          <input className="input" type="password" placeholder="Admin password" value={password} onChange={(event) => setPassword(event.target.value)} />
          <button className="button" onClick={login}>
            Sign in
          </button>
        </div>
        <textarea className="textarea" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask for a plan, check-in, reminder, or coaching loop." />
        <button className="button" onClick={sendChat}>
          Send
        </button>
        {status ? <p className="muted">{status}</p> : null}
        {reply ? (
          <div className="panel">
            <pre>{reply}</pre>
          </div>
        ) : null}
      </section>

      <aside className="grid">
        <section className="panel stack">
          <h2>Approvals</h2>
          {approvals.length === 0 ? <p className="muted">No pending approvals.</p> : null}
          {approvals.map((approval) => (
            <div className="panel stack" key={approval.id}>
              <strong>{approval.title}</strong>
              <small className="muted">{approval.type}</small>
              <pre>{JSON.stringify(approval.payload, null, 2)}</pre>
              <div className="row">
                <button className="button" onClick={() => decide(approval.id, "approve")}>
                  Approve
                </button>
                <button className="button danger" onClick={() => decide(approval.id, "reject")}>
                  Reject
                </button>
              </div>
            </div>
          ))}
        </section>
        <section className="panel stack">
          <h2>Memory</h2>
          {memories.length === 0 ? <p className="muted">No memories saved yet.</p> : null}
          {memories.map((memory) => (
            <div className="panel" key={memory.id}>
              <strong>{memory.kind}</strong>
              <p>{memory.content}</p>
            </div>
          ))}
        </section>
      </aside>
    </main>
  );
}
