"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { sequencesApi, candidatesApi } from "@/lib/api"
import { SequenceDetail, Candidate } from "@/lib/types"
import Sidebar from "@/components/layout/Sidebar"
import { showToast } from "@/components/ui/Toast"
import ReplyModal from "@/components/ui/ReplyModal"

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

  const stateColor: Record<string, string> = {
    enrolled: "var(--text-tertiary)",
    email_sent: "var(--accent)",
    replied: "var(--warning)",
    interested: "var(--success)",
    not_interested: "var(--danger)",
  }

  const stateBg: Record<string, string> = {
    enrolled: "var(--bg-secondary)",
    email_sent: "var(--accent-light)",
    replied: "var(--warning-light)",
    interested: "var(--success-light)",
    not_interested: "var(--danger-light)",
  }

export default function SequenceDetailPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const [sequence, setSequence] = useState<SequenceDetail | null>(null)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<"steps" | "candidates" | "upload">("steps")
  const [replyCandidate, setReplyCandidate] = useState<Candidate | null>(null)

  // steps form
  const [steps, setSteps] = useState([{ subject: "", html_body: "", delay_minutes: 0 }])
  const [savingSteps, setSavingSteps] = useState(false)

  // upload
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState<any>(null)

  // start
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/auth/login"); return }
    fetchData()
  }, [id])

  async function fetchData() {
    setLoading(true)
    try {
      const [seqRes, candRes] = await Promise.all([
        sequencesApi.get(id),
        candidatesApi.list(id)
      ])
      setSequence(seqRes.data)
      setCandidates(candRes.data)

      // prefill steps if they exist
      if (seqRes.data.steps.length > 0) {
        setSteps(seqRes.data.steps.map((s: any) => ({
          subject: s.subject,
          html_body: s.html_body,
          delay_minutes: s.delay_minutes,
        })))
      }
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to load sequence", "error")
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveSteps() {
    setSavingSteps(true)
    try {
      await sequencesApi.addSteps(id, steps)
      showToast("Steps saved successfully", "success")
      await fetchData()
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to save steps", "error")
    } finally {
      setSavingSteps(false)
    }
  }

  async function handleUpload() {
    if (!file) return
    setUploading(true)
    setUploadResult(null)
    try {
      const res = await candidatesApi.upload(id, file)
      setUploadResult(res.data)
      showToast(`${res.data.enrolled} candidates enrolled`, "success")
      await fetchData()
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Upload failed"
      setUploadResult({ error: msg })
      showToast(msg, "error")
    } finally {
      setUploading(false)
    }
  }

  async function handleStart() {
    setStarting(true)
    try {
      await sequencesApi.start(id)
      showToast("Sequence started! Emails are being sent.", "success")
      await fetchData()
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to start sequence", "error")
    } finally {
      setStarting(false)
    }
  }

  function addStep() {
    setSteps([...steps, { subject: "", html_body: "", delay_minutes: 0 }])
  }

  function removeStep(i: number) {
    setSteps(steps.filter((_, idx) => idx !== i))
  }

  function updateStep(i: number, field: string, value: any) {
    setSteps(steps.map((s, idx) => idx === i ? { ...s, [field]: value } : s))
  }

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <p style={{ color: "var(--text-tertiary)", fontSize: "13px" }}>Loading...</p>
    </div>
  )

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar recruiterEmail="" />

      <main style={{ flex: 1, padding: "40px", overflowY: "auto" }}>
        {/* header */}
        <div style={{ marginBottom: "32px" }}>
          <a href="/sequences" style={{
            fontSize: "13px", color: "var(--text-tertiary)",
            textDecoration: "none", display: "inline-flex",
            alignItems: "center", gap: "4px", marginBottom: "16px",
          }}>
            ← Sequences
          </a>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <h1 style={{ fontSize: "24px", fontWeight: 600 }}>{sequence?.name}</h1>
                <span style={{
                  fontSize: "11px", fontWeight: 500,
                  padding: "3px 8px", borderRadius: "4px",
                  background: sequence?.is_active ? "var(--success-light)" : "var(--bg-secondary)",
                  color: sequence?.is_active ? "var(--success)" : "var(--text-tertiary)",
                }}>
                  {sequence?.is_active ? "Active" : "Draft"}
                </span>
              </div>
              <p style={{ color: "var(--text-tertiary)", fontSize: "13px", marginTop: "4px" }}>
                {sequence?.steps.length} steps · {candidates.length} candidates
              </p>
            </div>

            {!sequence?.is_active && (
              <button
                onClick={handleStart}
                disabled={starting}
                style={{
                  padding: "8px 20px",
                  background: starting ? "var(--border-dark)" : "var(--success)",
                  color: "white", border: "none",
                  borderRadius: "var(--radius)",
                  fontSize: "13px", fontWeight: 500,
                  cursor: starting ? "not-allowed" : "pointer",
                  fontFamily: "DM Sans, sans-serif",
                }}
              >
                {starting ? "Starting..." : "▶ Start sequence"}
              </button>
            )}
          </div>
        </div>

        {/* tabs */}
        <div style={{
          display: "flex", gap: "4px",
          borderBottom: "1px solid var(--border)",
          marginBottom: "24px",
        }}>
          {(["steps", "candidates", "upload"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: "8px 16px", border: "none",
                background: "transparent", cursor: "pointer",
                fontSize: "13px", fontWeight: 500,
                color: activeTab === tab ? "var(--text-primary)" : "var(--text-tertiary)",
                borderBottom: activeTab === tab ? "2px solid var(--text-primary)" : "2px solid transparent",
                marginBottom: "-1px", fontFamily: "DM Sans, sans-serif",
                textTransform: "capitalize",
              }}
            >
              {tab}
              {tab === "candidates" && candidates.length > 0 && (
                <span style={{
                  marginLeft: "6px", fontSize: "11px",
                  background: "var(--bg-secondary)",
                  color: "var(--text-tertiary)",
                  padding: "1px 6px", borderRadius: "10px",
                }}>
                  {candidates.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* steps tab */}
        {activeTab === "steps" && (
          <div style={{ maxWidth: "640px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "16px" }}>
              {steps.map((step, i) => (
                <div key={i} style={{
                  background: "var(--bg)", border: "1px solid var(--border)",
                  borderRadius: "8px", padding: "20px",
                  boxShadow: "var(--shadow-sm)",
                }}>
                  <div style={{
                    display: "flex", justifyContent: "space-between",
                    alignItems: "center", marginBottom: "14px",
                  }}>
                    <span style={{
                      fontSize: "11px", fontWeight: 600,
                      color: "var(--text-tertiary)",
                      textTransform: "uppercase", letterSpacing: "0.05em"
                    }}>
                      Step {i + 1}
                      {i === 0 && (
                        <span style={{ marginLeft: "6px", color: "var(--accent)", fontWeight: 400 }}>
                          — sends immediately
                        </span>
                      )}
                    </span>
                    {steps.length > 1 && (
                      <button
                        onClick={() => removeStep(i)}
                        style={{
                          background: "transparent", border: "none",
                          cursor: "pointer", color: "var(--text-tertiary)",
                          fontSize: "12px", padding: "2px 8px",
                          borderRadius: "var(--radius)",
                          fontFamily: "DM Sans, sans-serif",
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
                        Remove
                      </button>
                    )}
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div>
                      <label style={{
                        display: "block", fontSize: "12px",
                        fontWeight: 500, color: "var(--text-secondary)", marginBottom: "5px"
                      }}>
                        Subject
                      </label>
                      <input
                        type="text"
                        value={step.subject}
                        onChange={e => updateStep(i, "subject", e.target.value)}
                        placeholder="Email subject line"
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
                        Email body (HTML)
                      </label>
                      <textarea
                        value={step.html_body}
                        onChange={e => updateStep(i, "html_body", e.target.value)}
                        placeholder="<p>Hi, ...</p>"
                        rows={4}
                        style={{
                          width: "100%", padding: "7px 10px",
                          border: "1px solid var(--border)",
                          borderRadius: "var(--radius)",
                          fontSize: "13px", background: "var(--bg)",
                          color: "var(--text-primary)",
                          resize: "vertical",
                          fontFamily: "DM Mono, monospace",
                        }}
                      />
                    </div>

                    {i > 0 && (
                      <div>
                        <label style={{
                          display: "block", fontSize: "12px",
                          fontWeight: 500, color: "var(--text-secondary)", marginBottom: "5px"
                        }}>
                          Delay (minutes after previous step)
                        </label>
                        <input
                          type="number"
                          value={step.delay_minutes}
                          onChange={e => updateStep(i, "delay_minutes", parseInt(e.target.value) || 0)}
                          min={0}
                          style={{
                            width: "120px", padding: "7px 10px",
                            border: "1px solid var(--border)",
                            borderRadius: "var(--radius)",
                            fontSize: "13px", background: "var(--bg)",
                            color: "var(--text-primary)",
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <button
                onClick={addStep}
                style={{
                  padding: "7px 14px", background: "transparent",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  fontSize: "13px", color: "var(--text-secondary)",
                  cursor: "pointer", fontFamily: "DM Sans, sans-serif",
                }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border-dark)")}
                onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}
              >
                + Add step
              </button>

              <button
                onClick={handleSaveSteps}
                disabled={savingSteps}
                style={{
                  padding: "7px 16px",
                  background: savingSteps ? "var(--border-dark)" : "var(--text-primary)",
                  color: "white", border: "none",
                  borderRadius: "var(--radius)",
                  fontSize: "13px", fontWeight: 500,
                  cursor: savingSteps ? "not-allowed" : "pointer",
                  fontFamily: "DM Sans, sans-serif",
                }}
              >
                {savingSteps ? "Saving..." : "Save steps"}
              </button>
            </div>
          </div>
        )}

        {/* upload tab */}
        {activeTab === "upload" && (
          <div style={{ maxWidth: "480px" }}>
            <div style={{
              background: "var(--bg)", border: "2px dashed var(--border)",
              borderRadius: "8px", padding: "40px",
              textAlign: "center", marginBottom: "16px",
            }}>
              <p style={{ fontSize: "24px", marginBottom: "8px" }}>📄</p>
              <p style={{ fontWeight: 500, marginBottom: "4px", fontSize: "13px" }}>
                Upload candidate CSV
              </p>
              <p style={{ color: "var(--text-tertiary)", fontSize: "12px", marginBottom: "16px" }}>
                CSV must have an{" "}
                <code style={{ fontFamily: "DM Mono, monospace" }}>email</code> column.
                Optionally a{" "}
                <code style={{ fontFamily: "DM Mono, monospace" }}>name</code> column.
              </p>
                <div style={{width:'100%', justifyContent:'center', display:'flex', flexDirection:'row'}}>
                       <input
                type="file"
                accept=".csv"
                onChange={e => {
                  setFile(e.target.files?.[0] || null)
                  setUploadResult(null)
                }}
                style={{ fontSize: "13px", color: "var(--text-secondary)", justifyContent:'center', display:'flex', maxWidth:'160px' }}
              />
                </div>
            </div>

            {file && (
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                background: "var(--bg)", border: "1px solid var(--border)",
                borderRadius: "var(--radius)", padding: "10px 14px",
                marginBottom: "12px", fontSize: "13px",
              }}>
                <span style={{ color: "var(--text-secondary)" }}>📎 {file.name}</span>
                <button
                  onClick={() => setFile(null)}
                  style={{
                    background: "transparent", border: "none",
                    cursor: "pointer", color: "var(--text-tertiary)", fontSize: "12px",
                    fontFamily: "DM Sans, sans-serif",
                  }}
                >
                  ✕
                </button>
              </div>
            )}

            <button
              onClick={handleUpload}
              disabled={!file || uploading}
              style={{
                padding: "8px 20px",
                background: !file || uploading ? "var(--border-dark)" : "var(--text-primary)",
                color: "white", border: "none",
                borderRadius: "var(--radius)",
                fontSize: "13px", fontWeight: 500,
                cursor: !file || uploading ? "not-allowed" : "pointer",
                fontFamily: "DM Sans, sans-serif",
              }}
            >
              {uploading ? "Uploading..." : "Upload candidates"}
            </button>

            {uploadResult && !uploadResult.error && (
              <div style={{
                marginTop: "16px", padding: "14px",
                borderRadius: "var(--radius)",
                background: "var(--success-light)",
                border: "1px solid #b8e0da",
                fontSize: "13px", color: "var(--success)",
              }}>
                ✓ {uploadResult.enrolled} enrolled · {uploadResult.skipped} skipped
              </div>
            )}
          </div>
        )}

        {/* candidates tab */}
        {activeTab === "candidates" && (
          <div>
            {candidates.length === 0 ? (
              <div style={{
                background: "var(--bg)", border: "1px solid var(--border)",
                borderRadius: "8px", padding: "48px", textAlign: "center",
              }}>
                <p style={{ color: "var(--text-tertiary)", fontSize: "13px" }}>
                  No candidates yet.{" "}
                  <button
                    onClick={() => setActiveTab("upload")}
                    style={{
                      background: "transparent", border: "none",
                      color: "var(--accent)", cursor: "pointer",
                      fontSize: "13px", fontFamily: "DM Sans, sans-serif",
                    }}
                  >
                    Upload a CSV →
                  </button>
                </p>
              </div>
            ) : (
              <div style={{
                background: "var(--bg)", border: "1px solid var(--border)",
                borderRadius: "8px", overflow: "hidden",
                boxShadow: "var(--shadow-sm)",
              }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      {["Candidate", "State", "Step", "Replied", "Sentiment", "Last updated","Referred by", "Action"].map(col => (
                        <th key={col} style={{
                          padding: "10px 16px", textAlign: "left",
                          fontSize: "11px", fontWeight: 600,
                          color: "var(--text-tertiary)",
                          textTransform: "uppercase", letterSpacing: "0.05em",
                        }}>
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {candidates.map((c) => (
                      <tr
                        key={c.id}
                        style={{ borderBottom: "1px solid var(--border)" }}
                        onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-secondary)")}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                      >
                        <td style={{ padding: "12px 16px" }}>
                          <p style={{ fontSize: "13px", fontWeight: 500 }}>{c.name || "—"}</p>
                          <p style={{ fontSize: "12px", color: "var(--text-tertiary)" }}>{c.email}</p>
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <span style={{
                            fontSize: "11px", fontWeight: 500,
                            padding: "3px 8px", borderRadius: "4px",
                            background: stateBg[c.state] || "var(--bg-secondary)",
                            color: stateColor[c.state] || "var(--text-tertiary)",
                          }}>
                            {c.state.replace("_", " ")}
                          </span>
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: "13px", color: "var(--text-secondary)" }}>
                          {c.current_step + 1}
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: "13px" }}>
                          {c.replied
                            ? <span style={{ color: "var(--success)" }}>✓ Yes</span>
                            : <span style={{ color: "var(--text-tertiary)" }}>—</span>
                          }
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          {c.replies.length > 0 ? (
                            <span style={{
                              fontSize: "11px", fontWeight: 500,
                              padding: "3px 8px", borderRadius: "4px",
                              background: sentimentBg[c.replies[0].sentiment],
                              color: sentimentColor[c.replies[0].sentiment],
                            }}>
                              {c.replies[0].sentiment.replace("_", " ")}
                            </span>
                          ) : (
                            <span style={{ color: "var(--text-tertiary)", fontSize: "13px" }}>—</span>
                          )}
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: "12px", color: "var(--text-tertiary)" }}>
                          {new Date(c.state_changed_at).toLocaleDateString("en-US", {
                            month: "short", day: "numeric",
                            hour: "2-digit", minute: "2-digit"
                          })}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                            {c.referrer ? (
                                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                {/* avatar */}
                                <div style={{
                                    width: "20px", height: "20px",
                                    background: "var(--accent-light)",
                                    borderRadius: "50%",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    fontSize: "10px", fontWeight: 600,
                                    color: "var(--accent)", flexShrink: 0,
                                }}>
                                    {(c.referrer.name || c.referrer.email)[0].toUpperCase()}
                                </div>
                                <div>
                                    <p style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-secondary)" }}>
                                    {c.referrer.name || c.referrer.email}
                                    </p>
                                    {c.referrer.name && (
                                    <p style={{ fontSize: "11px", color: "var(--text-tertiary)" }}>
                                        {c.referrer.email}
                                    </p>
                                    )}
                                </div>
                                </div>
                            ) : (
                                <span style={{ color: "var(--text-tertiary)", fontSize: "13px" }}>—</span>
                            )}
                            </td>
                        <td style={{ padding: "12px 16px" }}>
                            {c.replied && (
                                <button
                                onClick={() => setReplyCandidate(c)}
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
                                Reply
                                </button>
                            )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
        {replyCandidate && (
            <ReplyModal
                candidate={replyCandidate}
                onClose={() => setReplyCandidate(null)}
                onSent={fetchData}
            />
        )}
      </main>
    </div>
  )
}