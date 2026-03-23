"use client"

import { usePathname, useRouter } from "next/navigation"
const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: "⊞" },
  { label: "Sequences", href: "/sequences", icon: "◈" },
  { label: "Replies", href: "/replies", icon: "💬" },
  { label: "Settings", href: "/settings", icon: "⚙" },
]

export default function Sidebar({ recruiterEmail }: { recruiterEmail: string }) {
  const router = useRouter()
  const pathname = usePathname()

  function handleLogout() {
    localStorage.removeItem("token")
    localStorage.removeItem("recruiter_id")
    router.push("/auth/login")
  }

  return (
    <aside style={{
      width: "240px",
      minHeight: "100vh",
      background: "var(--bg-secondary)",
      borderRight: "1px solid var(--border)",
      display: "flex",
      flexDirection: "column",
      padding: "12px 8px",
      flexShrink: 0,
    }}>
      {/* workspace header */}
      <div
        style={{
          display: "flex", alignItems: "center", gap: "10px",
          padding: "8px 10px", marginBottom: "8px",
          borderRadius: "var(--radius)", cursor: "pointer",
        }}
        onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
      >
        <div style={{
          width: "26px", height: "26px",
          background: "var(--text-primary)",
          borderRadius: "5px",
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0,
        }}>
          <span style={{ color: "white", fontSize: "13px", fontWeight: 600 }}>J</span>
        </div>
        <div style={{ overflow: "hidden" }}>
          <p style={{
            fontSize: "13px", fontWeight: 600,
            color: "var(--text-primary)",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"
          }}>
            Jared
          </p>
          <p style={{
            fontSize: "11px", color: "var(--text-tertiary)",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"
          }}>
            {recruiterEmail}
          </p>
        </div>
      </div>

      {/* nav items */}
      <nav style={{ flex: 1 }}>
        {navItems.map((item) => (
            <a
                key={item.href}
                href={item.href}
                style={{
                    display: "flex", alignItems: "center", gap: "8px",
                    padding: "6px 10px", borderRadius: "var(--radius)",
                    fontSize: "13px", fontWeight: 500,
                    color: pathname === item.href ? "var(--text-primary)" : "var(--text-secondary)",
                    background: pathname === item.href ? "var(--bg-hover)" : "transparent",
                    textDecoration: "none",
                    transition: "background 0.1s",
                    marginBottom: "2px",
                }}
                onMouseEnter={e => {
                if (pathname !== item.href)
                    e.currentTarget.style.background = "var(--bg-hover)"
                }}
                onMouseLeave={e => {
                if (pathname !== item.href)
                    e.currentTarget.style.background = "transparent"
                }}
            >
                <span style={{ fontSize: "14px" }}>{item.icon}</span>
                {item.label}
            </a>
        ))}
      </nav>

      {/* logout */}
      <button
        onClick={handleLogout}
        style={{
          display: "flex", alignItems: "center", gap: "8px",
          padding: "6px 10px", borderRadius: "var(--radius)",
          fontSize: "13px", color: "var(--text-tertiary)",
          background: "transparent", border: "none",
          cursor: "pointer", width: "100%", textAlign: "left",
          fontFamily: "DM Sans, sans-serif",
        }}
        onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
      >
        <span>↪</span> Logout
      </button>
    </aside>
  )
}