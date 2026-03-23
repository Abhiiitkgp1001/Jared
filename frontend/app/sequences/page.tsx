"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { sequencesApi } from "@/lib/api"
import { Sequence } from "@/lib/types"
import Sidebar from "@/components/layout/Sidebar"

export default function SequencesPage() {
  const router = useRouter()
  const [sequences, setSequences] = useState<Sequence[]>([])
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState("")

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/auth/login"); return }
    const storedEmail = localStorage.getItem("email") || ""
    setEmail(storedEmail)
    fetchSequences()
  }, [])

  async function fetchSequences() {
    try {
      const res = await sequencesApi.list()
      setSequences(res.data)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this sequence?")) return
    await sequencesApi.delete(id)
    setSequences(sequences.filter(s => s.id !== id))
  }

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <p style={{ color: "var(--text-tertiary)", fontSize: "13px" }}>Loading...</p>
    </div>
  )

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar recruiterEmail={email} />

      <main style={{ flex: 1, padding: "40px", overflowY: "auto" }}>
        {/* header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "32px" }}>
          <div>
            <h1 style={{ fontSize: "24px", fontWeight: 600 }}>Sequences</h1>
            <p style={{ color: "var(--text-tertiary)", fontSize: "13px", marginTop: "4px" }}>
              Manage your email sequences
            </p>
          </div>
          <a href="/sequences/new" style={{
            padding: "8px 16px",
            background: "var(--text-primary)",
            color: "white", borderRadius: "var(--radius)",
            fontSize: "13px", fontWeight: 500,
            textDecoration: "none",
          }}>
            + New sequence
          </a>
        </div>

        {/* sequences list */}
        {sequences.length === 0 ? (
          <div style={{
            background: "var(--bg)", border: "1px solid var(--border)",
            borderRadius: "8px", padding: "64px",
            textAlign: "center", boxShadow: "var(--shadow-sm)",
          }}>
            <p style={{ fontSize: "32px", marginBottom: "12px" }}>◈</p>
            <p style={{ fontWeight: 500, marginBottom: "6px" }}>No sequences yet</p>
            <p style={{ color: "var(--text-tertiary)", fontSize: "13px", marginBottom: "20px" }}>
              Create your first sequence to start reaching candidates
            </p>
            <a href="/sequences/new" style={{
              padding: "8px 16px", background: "var(--text-primary)",
              color: "white", borderRadius: "var(--radius)",
              fontSize: "13px", fontWeight: 500, textDecoration: "none",
            }}>
              Create sequence
            </a>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {sequences.map((seq) => (
              <div
                key={seq.id}
                style={{
                  background: "var(--bg)", border: "1px solid var(--border)",
                  borderRadius: "8px", padding: "16px 20px",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  boxShadow: "var(--shadow-sm)", cursor: "pointer",
                  transition: "border-color 0.15s",
                }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border-dark)")}
                onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}
                onClick={() => router.push(`/sequences/${seq.id}`)}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                  {/* status indicator */}
                  <div style={{
                    width: "8px", height: "8px", borderRadius: "50%",
                    background: seq.is_active ? "var(--success)" : "var(--border-dark)",
                    flexShrink: 0,
                  }} />
                  <div>
                    <p style={{ fontSize: "14px", fontWeight: 500 }}>{seq.name}</p>
                    <p style={{ fontSize: "12px", color: "var(--text-tertiary)", marginTop: "2px" }}>
                      {seq.step_count} steps · {seq.candidate_count} candidates
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                  <span style={{
                    fontSize: "11px", fontWeight: 500,
                    padding: "3px 8px", borderRadius: "4px",
                    background: seq.is_active ? "var(--success-light)" : "var(--bg-secondary)",
                    color: seq.is_active ? "var(--success)" : "var(--text-tertiary)",
                  }}>
                    {seq.is_active ? "Active" : "Draft"}
                  </span>

                  <button
                    onClick={e => { e.stopPropagation(); handleDelete(seq.id) }}
                    style={{
                      background: "transparent", border: "none",
                      cursor: "pointer", color: "var(--text-tertiary)",
                      fontSize: "13px", padding: "4px 8px",
                      borderRadius: "var(--radius)",
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = "var(--danger-light)"
                      e.currentTarget.style.color = "var(--danger)"
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = "transparent"
                      e.currentTarget.style.color = "var(--text-tertiary)"
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}