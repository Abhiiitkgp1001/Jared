"use client"

import { useState } from "react"
import { messagesApi } from "@/lib/api"
import { showToast } from "@/components/ui/Toast"
import { Candidate } from "@/lib/types"

interface ReplyModalProps {
  candidate: Candidate
  onClose: () => void
  onSent: () => void
}

export default function ReplyModal({ candidate, onClose, onSent }: ReplyModalProps) {
  const latestReply = candidate.replies[0]

  const [subject, setSubject] = useState(
    latestReply ? `Re: ${latestReply.body.slice(0, 40)}` : "Following up"
  )
  const [body, setBody] = useState("")
  const [sending, setSending] = useState(false)

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    try {
      await messagesApi.reply(
        candidate.id,
        subject,
        body,
        latestReply?.nylas_message_id
      )
      showToast(`Reply sent to ${candidate.email}`, "success")
      onSent()
      onClose()
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to send reply", "error")
    } finally {
      setSending(false)
    }
  }

  return (
    // backdrop
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,0.4)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 100,
      }}
    >
      {/* modal */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: "var(--bg)",
          borderRadius: "8px",
          width: "100%", maxWidth: "520px",
          boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
          overflow: "hidden",
        }}
      >
        {/* header */}
        <div style={{
          padding: "16px 20px",
          borderBottom: "1px solid var(--border)",
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <div>
            <p style={{ fontSize: "14px", fontWeight: 600 }}>Reply to candidate</p>
            <p style={{ fontSize: "12px", color: "var(--text-tertiary)", marginTop: "2px" }}>
              {candidate.name || candidate.email}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "transparent", border: "none",
              cursor: "pointer", color: "var(--text-tertiary)",
              fontSize: "18px", lineHeight: 1,
              padding: "4px 8px", borderRadius: "var(--radius)",
              fontFamily: "DM Sans, sans-serif",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            ✕
          </button>
        </div>

        {/* previous reply preview */}
        {latestReply && (
          <div style={{
            padding: "12px 20px",
            background: "var(--bg-secondary)",
            borderBottom: "1px solid var(--border)",
          }}>
            <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--text-tertiary)", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Their reply
            </p>
            <p style={{
              fontSize: "12px", color: "var(--text-secondary)",
              lineHeight: 1.5,
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}>
              {latestReply.body.replace(/<[^>]*>/g, "").trim()}
            </p>
            <div style={{ marginTop: "6px" }}>
              <span style={{
                fontSize: "11px", fontWeight: 500,
                padding: "2px 6px", borderRadius: "4px",
                background: latestReply.sentiment === "interested" ? "var(--success-light)"
                  : latestReply.sentiment === "not_interested" ? "var(--danger-light)"
                  : "var(--accent-light)",
                color: latestReply.sentiment === "interested" ? "var(--success)"
                  : latestReply.sentiment === "not_interested" ? "var(--danger)"
                  : "var(--accent)",
              }}>
                {latestReply.sentiment?.replace("_", " ")}
              </span>
            </div>
          </div>
        )}

        {/* reply form */}
        <form onSubmit={handleSend}>
          <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <label style={{
                display: "block", fontSize: "12px",
                fontWeight: 500, color: "var(--text-secondary)", marginBottom: "5px"
              }}>
                To
              </label>
              <input
                type="text"
                value={candidate.email}
                disabled
                style={{
                  width: "100%", padding: "7px 10px",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  fontSize: "13px",
                  background: "var(--bg-secondary)",
                  color: "var(--text-tertiary)",
                }}
              />
            </div>

            <div>
              <label style={{
                display: "block", fontSize: "12px",
                fontWeight: 500, color: "var(--text-secondary)", marginBottom: "5px"
              }}>
                Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                required
                style={{
                  width: "100%", padding: "7px 10px",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  fontSize: "13px", background: "var(--bg)",
                  color: "var(--text-primary)",
                }}
              />
            </div>

            <div>
              <label style={{
                display: "block", fontSize: "12px",
                fontWeight: 500, color: "var(--text-secondary)", marginBottom: "5px"
              }}>
                Message
              </label>
              <textarea
                value={body}
                onChange={e => setBody(e.target.value)}
                placeholder="Type your reply..."
                rows={5}
                required
                style={{
                  width: "100%", padding: "7px 10px",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  fontSize: "13px", background: "var(--bg)",
                  color: "var(--text-primary)",
                  resize: "vertical",
                  fontFamily: "DM Sans, sans-serif",
                }}
              />
            </div>
          </div>

          {/* footer */}
          <div style={{
            padding: "12px 20px",
            borderTop: "1px solid var(--border)",
            display: "flex", justifyContent: "flex-end", gap: "8px",
          }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "7px 16px", background: "transparent",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius)",
                fontSize: "13px", color: "var(--text-secondary)",
                cursor: "pointer", fontFamily: "DM Sans, sans-serif",
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border-dark)")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending || !body.trim()}
              style={{
                padding: "7px 20px",
                background: sending || !body.trim() ? "var(--border-dark)" : "var(--text-primary)",
                color: "white", border: "none",
                borderRadius: "var(--radius)",
                fontSize: "13px", fontWeight: 500,
                cursor: sending || !body.trim() ? "not-allowed" : "pointer",
                fontFamily: "DM Sans, sans-serif",
              }}
            >
              {sending ? "Sending..." : "Send reply"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}