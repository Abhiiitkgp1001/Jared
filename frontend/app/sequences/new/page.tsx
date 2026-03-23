"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { sequencesApi } from "@/lib/api"
import Sidebar from "@/components/layout/Sidebar"

export default function NewSequencePage() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    try {
      const res = await sequencesApi.create(name)
      router.push(`/sequences/${res.data.id}`)
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to create sequence")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar recruiterEmail="" />

      <main style={{ flex: 1, padding: "40px" }}>
        <div style={{ maxWidth: "560px" }}>
          {/* back */}
          <a href="/sequences" style={{
            fontSize: "13px", color: "var(--text-tertiary)",
            textDecoration: "none", display: "inline-flex",
            alignItems: "center", gap: "4px", marginBottom: "24px",
          }}>
            ← Back to sequences
          </a>

          <h1 style={{ fontSize: "24px", fontWeight: 600, marginBottom: "8px" }}>
            New sequence
          </h1>
          <p style={{ color: "var(--text-tertiary)", fontSize: "13px", marginBottom: "32px" }}>
            Give your sequence a name to get started
          </p>

          {error && (
            <div style={{
              background: "var(--danger-light)", color: "var(--danger)",
              padding: "10px 14px", borderRadius: "var(--radius)",
              fontSize: "13px", marginBottom: "16px",
              border: "1px solid #f5c0bc",
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleCreate}>
            <div style={{ marginBottom: "16px" }}>
              <label style={{
                display: "block", fontSize: "13px",
                fontWeight: 500, color: "var(--text-secondary)", marginBottom: "6px"
              }}>
                Sequence name
              </label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Senior Engineer Outreach"
                required
                autoFocus
                style={{
                  width: "100%", padding: "8px 12px",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  fontSize: "14px", background: "var(--bg)",
                  color: "var(--text-primary)",
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !name.trim()}
              style={{
                padding: "8px 20px",
                background: loading || !name.trim() ? "var(--border-dark)" : "var(--text-primary)",
                color: "white", border: "none",
                borderRadius: "var(--radius)",
                fontSize: "13px", fontWeight: 500,
                cursor: loading || !name.trim() ? "not-allowed" : "pointer",
                fontFamily: "DM Sans, sans-serif",
              }}
            >
              {loading ? "Creating..." : "Create sequence →"}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}