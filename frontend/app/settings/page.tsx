"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { nylasApi } from "@/lib/api"
import Sidebar from "@/components/layout/Sidebar"
import { showToast } from "@/components/ui/Toast"

export default function SettingsPage() {
  const router = useRouter()
  const [connected, setConnected] = useState(false)
  const [grantId, setGrantId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState(false)
  const [email, setEmail] = useState("")

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/auth/login"); return }
    setEmail(localStorage.getItem("email") || "")
    fetchStatus()
  }, [])

  async function fetchStatus() {
    setLoading(true)
    try {
      const res = await nylasApi.status()
      setConnected(res.data.connected)
      setGrantId(res.data.grant_id)
    } catch (err: any) {
      showToast("Failed to load connection status", "error")
    } finally {
      setLoading(false)
    }
  }

  async function handleConnect() {
    setConnecting(true)
    try {
      const res = await nylasApi.authUrl()
      // open the Nylas OAuth URL in the same tab
      window.location.href = res.data.url
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to get auth URL", "error")
      setConnecting(false)
    }
  }

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <p style={{ color: "var(--text-tertiary)", fontSize: "13px" }}>Loading...</p>
    </div>
  )

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar recruiterEmail={email} />

      <main style={{ flex: 1, padding: "40px" }}>
        <div style={{ maxWidth: "560px" }}>
          {/* header */}
          <div style={{ marginBottom: "32px" }}>
            <h1 style={{ fontSize: "24px", fontWeight: 600 }}>Settings</h1>
            <p style={{ color: "var(--text-tertiary)", fontSize: "13px", marginTop: "4px" }}>
              Manage your account and integrations
            </p>
          </div>

          {/* gmail connect card */}
          <div style={{
            background: "var(--bg)", border: "1px solid var(--border)",
            borderRadius: "8px", overflow: "hidden",
            boxShadow: "var(--shadow-sm)", marginBottom: "16px",
          }}>
            <div style={{
              padding: "16px 20px", borderBottom: "1px solid var(--border)",
            }}>
              <h2 style={{ fontSize: "14px", fontWeight: 600 }}>Gmail integration</h2>
              <p style={{ fontSize: "12px", color: "var(--text-tertiary)", marginTop: "2px" }}>
                Connect your Gmail account to send and receive emails
              </p>
            </div>

            <div style={{ padding: "20px" }}>
              {connected ? (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    {/* gmail icon */}
                    <div style={{
                      width: "40px", height: "40px",
                      background: "#fce8e6",
                      borderRadius: "8px",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "20px",
                    }}>
                      ✉
                    </div>
                    <div>
                      <p style={{ fontSize: "13px", fontWeight: 500 }}>Gmail connected</p>
                      <p style={{ fontSize: "12px", color: "var(--text-tertiary)", marginTop: "2px", fontFamily: "DM Mono, monospace" }}>
                        {grantId?.slice(0, 8)}...{grantId?.slice(-8)}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{
                      fontSize: "11px", fontWeight: 500,
                      padding: "3px 8px", borderRadius: "4px",
                      background: "var(--success-light)",
                      color: "var(--success)",
                    }}>
                      ● Connected
                    </span>
                    <button
                      onClick={handleConnect}
                      style={{
                        padding: "6px 12px", background: "transparent",
                        border: "1px solid var(--border)",
                        borderRadius: "var(--radius)",
                        fontSize: "12px", color: "var(--text-secondary)",
                        cursor: "pointer", fontFamily: "DM Sans, sans-serif",
                      }}
                      onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--border-dark)")}
                      onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}
                    >
                      Reconnect
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{
                      width: "40px", height: "40px",
                      background: "var(--bg-secondary)",
                      borderRadius: "8px",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "20px",
                    }}>
                      ✉
                    </div>
                    <div>
                      <p style={{ fontSize: "13px", fontWeight: 500 }}>Gmail not connected</p>
                      <p style={{ fontSize: "12px", color: "var(--text-tertiary)", marginTop: "2px" }}>
                        Connect to start sending emails to candidates
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleConnect}
                    disabled={connecting}
                    style={{
                      padding: "8px 16px",
                      background: connecting ? "var(--border-dark)" : "var(--text-primary)",
                      color: "white", border: "none",
                      borderRadius: "var(--radius)",
                      fontSize: "13px", fontWeight: 500,
                      cursor: connecting ? "not-allowed" : "pointer",
                      fontFamily: "DM Sans, sans-serif",
                    }}
                  >
                    {connecting ? "Connecting..." : "Connect Gmail"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* account card */}
          <div style={{
            background: "var(--bg)", border: "1px solid var(--border)",
            borderRadius: "8px", overflow: "hidden",
            boxShadow: "var(--shadow-sm)",
          }}>
            <div style={{
              padding: "16px 20px", borderBottom: "1px solid var(--border)",
            }}>
              <h2 style={{ fontSize: "14px", fontWeight: 600 }}>Account</h2>
            </div>
            <div style={{ padding: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div style={{
                  width: "40px", height: "40px",
                  background: "var(--text-primary)",
                  borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "white", fontSize: "16px", fontWeight: 600,
                }}>
                  {email?.[0]?.toUpperCase() || "R"}
                </div>
                <div>
                  <p style={{ fontSize: "13px", fontWeight: 500 }}>{email || "Recruiter"}</p>
                  <p style={{ fontSize: "12px", color: "var(--text-tertiary)" }}>Recruiter account</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}