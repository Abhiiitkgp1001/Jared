"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { authApi } from "@/lib/api"

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    try {
      const res = await authApi.login(email, password)
      localStorage.setItem("token", res.data.token)
      localStorage.setItem("recruiter_id", res.data.recruiter_id)
      // after successful login add this line
        localStorage.setItem("email", email)
      router.push("/dashboard")
    } catch (err: any) {
      setError(err.response?.data?.detail || "Login failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "var(--bg-secondary)",
    }}>
      <div style={{
        background: "var(--bg)",
        border: "1px solid var(--border)",
        borderRadius: "8px",
        padding: "40px",
        width: "100%",
        maxWidth: "400px",
        boxShadow: "var(--shadow)",
      }}>
        {/* logo */}
        <div style={{ marginBottom: "32px" }}>
          <div style={{
            width: "32px", height: "32px",
            background: "var(--text-primary)",
            borderRadius: "6px",
            display: "flex", alignItems: "center", justifyContent: "center",
            marginBottom: "16px",
          }}>
            <span style={{ color: "white", fontSize: "16px", fontWeight: 600 }}>J</span>
          </div>
          <h1 style={{ fontSize: "20px", fontWeight: 600, color: "var(--text-primary)" }}>
            Welcome back
          </h1>
          <p style={{ color: "var(--text-secondary)", marginTop: "4px", fontSize: "13px" }}>
            Sign in to your Jared workspace
          </p>
        </div>

        {error && (
          <div style={{
            background: "var(--danger-light)",
            color: "var(--danger)",
            padding: "10px 14px",
            borderRadius: "var(--radius)",
            fontSize: "13px",
            marginBottom: "16px",
            border: "1px solid #f5c0bc",
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <label style={{
              display: "block", fontSize: "13px",
              fontWeight: 500, color: "var(--text-secondary)",
              marginBottom: "6px"
            }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              style={{
                width: "100%", padding: "8px 12px",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius)",
                fontSize: "14px", background: "var(--bg)",
                color: "var(--text-primary)",
                transition: "border-color 0.15s",
              }}
            />
          </div>

          <div>
            <label style={{
              display: "block", fontSize: "13px",
              fontWeight: 500, color: "var(--text-secondary)",
              marginBottom: "6px"
            }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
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
            disabled={loading}
            style={{
              width: "100%", padding: "9px",
              background: loading ? "var(--border-dark)" : "var(--text-primary)",
              color: "white", border: "none",
              borderRadius: "var(--radius)",
              fontSize: "14px", fontWeight: 500,
              cursor: loading ? "not-allowed" : "pointer",
              transition: "opacity 0.15s",
              fontFamily: "DM Sans, sans-serif",
            }}
          >
            {loading ? "Signing in..." : "Continue"}
          </button>
        </form>

        <p style={{
          textAlign: "center", fontSize: "13px",
          color: "var(--text-tertiary)", marginTop: "20px"
        }}>
          No account?{" "}
          <a href="/auth/register" style={{ color: "var(--accent)", textDecoration: "none" }}>
            Create one
          </a>
        </p>
      </div>
    </div>
  )
}