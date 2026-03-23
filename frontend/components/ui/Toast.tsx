"use client"

import { useEffect, useState } from "react"

export type ToastType = "success" | "error" | "info"

export interface ToastMessage {
  id: string
  message: string
  type: ToastType
}

// global toast state — simple pub/sub pattern
// any component can call showToast() without prop drilling
type Listener = (toast: ToastMessage) => void
const listeners: Listener[] = []

export function showToast(message: string, type: ToastType = "info") {
  const toast: ToastMessage = {
    id: Math.random().toString(36).slice(2),
    message,
    type,
  }
  listeners.forEach(l => l(toast))
}

export default function Toast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  useEffect(() => {
    // subscribe to toast events
    const listener: Listener = (toast) => {
      setToasts(prev => [...prev, toast])
      // auto remove after 4 seconds
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== toast.id))
      }, 4000)
    }
    listeners.push(listener)
    return () => {
      const i = listeners.indexOf(listener)
      if (i > -1) listeners.splice(i, 1)
    }
  }, [])

  if (toasts.length === 0) return null

  return (
    <div style={{
      position: "fixed", bottom: "24px", right: "24px",
      display: "flex", flexDirection: "column", gap: "8px",
      zIndex: 1000,
    }}>
      {toasts.map(toast => (
        <div
          key={toast.id}
          style={{
            padding: "12px 16px",
            borderRadius: "var(--radius)",
            fontSize: "13px", fontWeight: 500,
            boxShadow: "var(--shadow)",
            display: "flex", alignItems: "center", gap: "10px",
            minWidth: "280px", maxWidth: "400px",
            animation: "slideIn 0.2s ease",
            background: toast.type === "success"
              ? "var(--success)"
              : toast.type === "error"
              ? "var(--danger)"
              : "var(--text-primary)",
            color: "white",
          }}
        >
          <span style={{ fontSize: "14px" }}>
            {toast.type === "success" ? "✓" : toast.type === "error" ? "✕" : "ℹ"}
          </span>
          {toast.message}
          <button
            onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
            style={{
              marginLeft: "auto", background: "transparent",
              border: "none", cursor: "pointer",
              color: "rgba(255,255,255,0.7)", fontSize: "14px",
              fontFamily: "DM Sans, sans-serif",
            }}
          >
            ✕
          </button>
        </div>
      ))}

      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  )
}