"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { nylasApi } from "@/lib/api"
import { Suspense } from "react"

function NylasCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading")
  const [message, setMessage] = useState("")

  useEffect(() => {
    const code = searchParams.get("code")
    const error = searchParams.get("error")

    if (error) {
      setStatus("error")
      setMessage("Gmail authorization was denied or failed.")
      return
    }

    if (!code) {
      setStatus("error")
      setMessage("No authorization code received.")
      return
    }

    exchangeCode(code)
  }, [])

  async function exchangeCode(code: string) {
    try {
      await nylasApi.exchangeCode(code)
      setStatus("success")
      setMessage("Gmail connected successfully!")
      // redirect to settings after 2 seconds
      setTimeout(() => router.push("/settings"), 2000)
    } catch (err: any) {
      setStatus("error")
      setMessage(err.response?.data?.detail || "Failed to connect Gmail.")
    }
  }

  return (
    <div style={{
      minHeight: "100vh", display: "flex",
      alignItems: "center", justifyContent: "center",
      background: "var(--bg-secondary)",
    }}>
      <div style={{
        background: "var(--bg)", border: "1px solid var(--border)",
        borderRadius: "8px", padding: "48px 40px",
        width: "100%", maxWidth: "400px",
        textAlign: "center", boxShadow: "var(--shadow)",
      }}>
        {status === "loading" && (
          <>
            {/* spinner */}
            <div style={{
              width: "40px", height: "40px",
              border: "3px solid var(--border)",
              borderTop: "3px solid var(--text-primary)",
              borderRadius: "50%",
              margin: "0 auto 20px",
              animation: "spin 0.8s linear infinite",
            }} />
            <p style={{ fontWeight: 500, marginBottom: "4px" }}>Connecting Gmail...</p>
            <p style={{ fontSize: "13px", color: "var(--text-tertiary)" }}>
              Please wait while we set up your account
            </p>
          </>
        )}

        {status === "success" && (
          <>
            <div style={{
              width: "48px", height: "48px",
              background: "var(--success-light)",
              borderRadius: "50%",
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 20px",
              fontSize: "22px",
            }}>
              ✓
            </div>
            <p style={{ fontWeight: 600, fontSize: "16px", marginBottom: "6px" }}>
              Gmail connected!
            </p>
            <p style={{ fontSize: "13px", color: "var(--text-tertiary)", marginBottom: "20px" }}>
              Redirecting you to settings...
            </p>
            <div style={{
              height: "3px", background: "var(--border)",
              borderRadius: "2px", overflow: "hidden",
            }}>
              <div style={{
                height: "100%", background: "var(--success)",
                animation: "progress 2s linear forwards",
              }} />
            </div>
          </>
        )}

        {status === "error" && (
          <>
            <div style={{
              width: "48px", height: "48px",
              background: "var(--danger-light)",
              borderRadius: "50%",
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 20px",
              fontSize: "22px",
              color: "var(--danger)",
            }}>
              ✕
            </div>
            <p style={{ fontWeight: 600, fontSize: "16px", marginBottom: "6px" }}>
              Connection failed
            </p>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "20px" }}>
              {message}
            </p>
            <button
              onClick={() => router.push("/settings")}
              style={{
                padding: "8px 20px",
                background: "var(--text-primary)",
                color: "white", border: "none",
                borderRadius: "var(--radius)",
                fontSize: "13px", fontWeight: 500,
                cursor: "pointer", fontFamily: "DM Sans, sans-serif",
              }}
            >
              Back to settings
            </button>
          </>
        )}

        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
          @keyframes progress {
            from { width: 0%; }
            to { width: 100%; }
          }
        `}</style>
      </div>
    </div>
  )
}

export default function NylasCallbackPage() {
  return (
    <Suspense>
      <NylasCallbackContent />
    </Suspense>
  )
}