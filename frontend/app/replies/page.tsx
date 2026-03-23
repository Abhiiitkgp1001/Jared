"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { sequencesApi, candidatesApi } from "@/lib/api"
import { Sequence, Candidate } from "@/lib/types"
import Sidebar from "@/components/layout/Sidebar"
import ReplyModal from "@/components/ui/ReplyModal"
import { showToast } from "@/components/ui/Toast"

interface ReplyRow {
  candidate: Candidate
  sequenceName: string
  replyBody: string
  sentiment: string
  receivedAt: string
  nylasMessageId: string
}

export default function RepliesPage() {
  const router = useRouter()
  const [replies, setReplies] = useState<ReplyRow[]>([])
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState("")
  const [filter, setFilter] = useState<string>("all")
  const [replyCandidate, setReplyCandidate] = useState<Candidate | null>(null)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/auth/login"); return }
    setEmail(localStorage.getItem("email") || "")
    fetchReplies()
  }, [])

  async function fetchReplies() {
    setLoading(true)
    try {
      // get all sequences first
      const seqRes = await sequencesApi.list()
      const sequences: Sequence[] = seqRes.data

      // for each sequence get all candidates with replies
      const allReplies: ReplyRow[] = []

      await Promise.all(sequences.map(async (seq) => {
        try {
          const candRes = await candidatesApi.list(seq.id, { replied: true })
          const candidates: Candidate[] = candRes.data

          candidates.forEach(candidate => {
            candidate.replies.forEach(reply => {
              allReplies.push({
                candidate,
                sequenceName: seq.name,
                replyBody: reply.body,
                sentiment: reply.sentiment,
                receivedAt: reply.received_at,
                nylasMessageId: reply.nylas_message_id,
              })
            })
          })
        } catch (err) {
          // skip sequences that fail
        }
      }))

      // sort by most recent first
      allReplies.sort((a, b) =>
        new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
      )

      setReplies(allReplies)
    } catch (err: any) {
      showToast("Failed to load replies", "error")
    } finally {
      setLoading(false)
    }
  }

  const sentimentColor: Record<string, string> = {
    interested: "var(--success)",
    not_interested: "var(--danger)",
    referral: "var(--accent)",
    neutral: "var(--text-tertiary)",
  }

  const sentimentBg: Record<string, string> = {
    interested: "var(--success-light)",
    not_interested: "var(--danger-light)",
    referral: "var(--accent-light)",
    neutral: "var(--bg-secondary)",
  }

  const filtered = filter === "all"
    ? replies
    : replies.filter(r => r.sentiment === filter)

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
            <h1 style={{ fontSize: "24px", fontWeight: 600 }}>Replies</h1>
            <p style={{ color: "var(--text-tertiary)", fontSize: "13px", marginTop: "4px" }}>
              All candidate replies across your sequences
            </p>
          </div>
          <span style={{
            fontSize: "13px", color: "var(--text-tertiary)",
            background: "var(--bg)", border: "1px solid var(--border)",
            padding: "6px 12px", borderRadius: "var(--radius)",
          }}>
            {replies.length} total
          </span>
        </div>

        {/* sentiment filter tabs */}
        <div style={{
          display: "flex", gap: "4px",
          borderBottom: "1px solid var(--border)",
          marginBottom: "24px",
        }}>
          {[
            { key: "all", label: "All" },
            { key: "interested", label: "Interested" },
            { key: "not_interested", label: "Not interested" },
            { key: "referral", label: "Referral" },
            { key: "neutral", label: "Neutral" },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              style={{
                padding: "8px 16px", border: "none",
                background: "transparent", cursor: "pointer",
                fontSize: "13px", fontWeight: 500,
                color: filter === tab.key ? "var(--text-primary)" : "var(--text-tertiary)",
                borderBottom: filter === tab.key ? "2px solid var(--text-primary)" : "2px solid transparent",
                marginBottom: "-1px", fontFamily: "DM Sans, sans-serif",
              }}
            >
              {tab.label}
              <span style={{
                marginLeft: "6px", fontSize: "11px",
                background: "var(--bg-secondary)",
                color: "var(--text-tertiary)",
                padding: "1px 6px", borderRadius: "10px",
              }}>
                {tab.key === "all"
                  ? replies.length
                  : replies.filter(r => r.sentiment === tab.key).length
                }
              </span>
            </button>
          ))}
        </div>

        {/* replies list */}
        {filtered.length === 0 ? (
          <div style={{
            background: "var(--bg)", border: "1px solid var(--border)",
            borderRadius: "8px", padding: "64px", textAlign: "center",
            boxShadow: "var(--shadow-sm)",
          }}>
            <p style={{ fontSize: "24px", marginBottom: "8px" }}>💬</p>
            <p style={{ fontWeight: 500, marginBottom: "4px" }}>No replies yet</p>
            <p style={{ color: "var(--text-tertiary)", fontSize: "13px" }}>
              Replies from candidates will appear here
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {filtered.map((row, i) => (
              <div
                key={i}
                style={{
                  background: "var(--bg)", border: "1px solid var(--border)",
                  borderRadius: "8px", padding: "16px 20px",
                  boxShadow: "var(--shadow-sm)",
                  transition: "border-color 0.15s",
                }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border-dark)")}
                onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                  {/* candidate info */}
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{
                      width: "32px", height: "32px",
                      background: "var(--bg-secondary)",
                      borderRadius: "50%",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "13px", fontWeight: 600,
                      color: "var(--text-secondary)", flexShrink: 0,
                    }}>
                      {(row.candidate.name || row.candidate.email)[0].toUpperCase()}
                    </div>
                    <div>
                      <p style={{ fontSize: "13px", fontWeight: 500 }}>
                        {row.candidate.name || row.candidate.email}
                        {row.candidate.referrer && (
                            <span style={{
                                fontSize: "11px", fontWeight: 500,
                                padding: "2px 8px", borderRadius: "4px",
                                background: "var(--accent-light)",
                                color: "var(--accent)",
                                display: "inline-flex", alignItems: "center", gap: "4px",
                            }}>
                                ↗ referred by {row.candidate.referrer.name || row.candidate.referrer.email}
                            </span>
                            )}
                      </p>
                      <p style={{ fontSize: "12px", color: "var(--text-tertiary)" }}>
                        {row.candidate.email} · {row.sequenceName}
                      </p>
                    </div>
                  </div>

                  {/* right side */}
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{
                      fontSize: "11px", fontWeight: 500,
                      padding: "3px 8px", borderRadius: "4px",
                      background: sentimentBg[row.sentiment] || "var(--bg-secondary)",
                      color: sentimentColor[row.sentiment] || "var(--text-tertiary)",
                    }}>
                      {row.sentiment?.replace("_", " ")}
                    </span>
                    <span style={{ fontSize: "12px", color: "var(--text-tertiary)" }}>
                      {new Date(row.receivedAt).toLocaleDateString("en-US", {
                        month: "short", day: "numeric",
                        hour: "2-digit", minute: "2-digit"
                      })}
                    </span>
                  </div>
                </div>

                {/* reply body */}
                <p style={{
                  fontSize: "13px", color: "var(--text-secondary)",
                  lineHeight: 1.6,
                  padding: "10px 12px",
                  background: "var(--bg-secondary)",
                  borderRadius: "var(--radius)",
                  marginBottom: "10px",
                  display: "-webkit-box",
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}>
                  {row.replyBody.replace(/<[^>]*>/g, "").trim()}
                </p>

                {/* reply button */}
                <button
                  onClick={() => setReplyCandidate(row.candidate)}
                  style={{
                    padding: "5px 12px", background: "transparent",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius)",
                    fontSize: "12px", color: "var(--text-secondary)",
                    cursor: "pointer", fontFamily: "DM Sans, sans-serif",
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = "var(--border-dark)"
                    e.currentTarget.style.background = "var(--bg-secondary)"
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = "var(--border)"
                    e.currentTarget.style.background = "transparent"
                  }}
                >
                  ↩ Reply
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* reply modal */}
      {replyCandidate && (
        <ReplyModal
          candidate={replyCandidate}
          onClose={() => setReplyCandidate(null)}
          onSent={fetchReplies}
        />
      )}
    </div>
  )
}