import type { Metadata } from "next"
import "./globals.css"
import Toast from "@/components/ui/Toast"

export const metadata: Metadata = {
  title: "Jared",
  description: "Email sequence automation for recruiters",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "DM Sans, sans-serif" }}>
        {children}
        <Toast />
      </body>
    </html>
  )
}