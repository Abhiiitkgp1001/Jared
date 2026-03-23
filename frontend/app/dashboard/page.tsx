"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { dashboardApi } from "@/lib/api";
import { DashboardOverview } from "@/lib/types";
import Sidebar from "@/components/layout/Sidebar";

export default function DashboardPage() {
  const router = useRouter();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setEmail(localStorage.getItem("email") || "");
      router.push("/auth/login");
      return;
    }
    fetchOverview();
  }, []);

  async function fetchOverview() {
    try {
      const res = await dashboardApi.overview();
      setOverview(res.data);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <p style={{ color: "var(--text-tertiary)", fontSize: "13px" }}>
          Loading...
        </p>
      </div>
    );
  }

  const totalCandidates =
    overview?.sequences.reduce((s, q) => s + q.total, 0) || 0;
  const totalInterested =
    overview?.sequences.reduce((s, q) => s + q.interested, 0) || 0;
  const totalReplied =
    overview?.sequences.reduce((s, q) => s + q.replied, 0) || 0;

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar recruiterEmail={email} />

      <main style={{ flex: 1, padding: "40px", overflowY: "auto" }}>
        {/* header */}
        <div style={{ marginBottom: "32px" }}>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: 600,
              color: "var(--text-primary)",
            }}
          >
            Overview
          </h1>
          <p
            style={{
              color: "var(--text-tertiary)",
              fontSize: "13px",
              marginTop: "4px",
            }}
          >
            Your recruiting pipeline at a glance
          </p>
        </div>

        {/* stat cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "12px",
            marginBottom: "32px",
          }}
        >
          {[
            {
              label: "Sequences",
              value: overview?.total_sequences || 0,
              color: "var(--text-primary)",
            },
            {
              label: "Candidates",
              value: totalCandidates,
              color: "var(--accent)",
            },
            { label: "Replied", value: totalReplied, color: "var(--warning)" },
            {
              label: "Interested",
              value: totalInterested,
              color: "var(--success)",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                background: "var(--bg)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                padding: "20px 24px",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <p
                style={{
                  fontSize: "12px",
                  color: "var(--text-tertiary)",
                  fontWeight: 500,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                {stat.label}
              </p>
              <p
                style={{
                  fontSize: "28px",
                  fontWeight: 600,
                  color: stat.color,
                  marginTop: "6px",
                }}
              >
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* sequences table */}
        <div
          style={{
            background: "var(--bg)",
            border: "1px solid var(--border)",
            borderRadius: "8px",
            boxShadow: "var(--shadow-sm)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "16px 24px",
              borderBottom: "1px solid var(--border)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h2 style={{ fontSize: "14px", fontWeight: 600 }}>Sequences</h2>
            <a
              href="/sequences/new"
              style={{
                padding: "6px 14px",
                background: "var(--text-primary)",
                color: "white",
                borderRadius: "var(--radius)",
                fontSize: "13px",
                fontWeight: 500,
                textDecoration: "none",
              }}
            >
              + New sequence
            </a>
          </div>

          {overview?.sequences.length === 0 ? (
            <div style={{ padding: "48px", textAlign: "center" }}>
              <p style={{ color: "var(--text-tertiary)", fontSize: "13px" }}>
                No sequences yet.{" "}
                <a
                  href="/sequences/new"
                  style={{ color: "var(--accent)", textDecoration: "none" }}
                >
                  Create your first one →
                </a>
              </p>
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {[
                    "Name",
                    "Status",
                    "Candidates",
                    "Sent",
                    "Replied",
                    "Interested",
                    "Reply Rate",
                    "",
                  ].map((col) => (
                    <th
                      key={col}
                      style={{
                        padding: "10px 16px",
                        textAlign: "left",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "var(--text-tertiary)",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {overview?.sequences.map((seq) => (
                  <tr
                    key={seq.id}
                    style={{ borderBottom: "1px solid var(--border)" }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "var(--bg-secondary)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "transparent")
                    }
                  >
                    <td
                      style={{
                        padding: "12px 16px",
                        fontSize: "13px",
                        fontWeight: 500,
                      }}
                    >
                      {seq.name}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 500,
                          padding: "3px 8px",
                          borderRadius: "4px",
                          background: seq.is_active
                            ? "var(--success-light)"
                            : "var(--bg-secondary)",
                          color: seq.is_active
                            ? "var(--success)"
                            : "var(--text-tertiary)",
                        }}
                      >
                        {seq.is_active ? "Active" : "Draft"}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        fontSize: "13px",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {seq.total}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        fontSize: "13px",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {seq.sent}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        fontSize: "13px",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {seq.replied}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        fontSize: "13px",
                        color: "var(--success)",
                      }}
                    >
                      {seq.interested}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        fontSize: "13px",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {seq.reply_rate}%
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <a
                        href={`/sequences/${seq.id}`}
                        style={{
                          fontSize: "12px",
                          color: "var(--accent)",
                          textDecoration: "none",
                          fontWeight: 500,
                        }}
                      >
                        View →
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
