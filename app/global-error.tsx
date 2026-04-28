"use client"

// global-error.tsx replaces the root layout entirely — renders its own <html>/<body>,
// so it does NOT depend on AuthProvider or any layout-level client components.
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body style={{ backgroundColor: "#0d0d0d", color: "#fafafa", fontFamily: "monospace" }}>
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "16px",
          }}
        >
          <p style={{ color: "#22c55e", fontSize: "12px", letterSpacing: "4px", textTransform: "uppercase" }}>
            Error
          </p>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", margin: 0 }}>Something went wrong</h1>
          <button
            onClick={reset}
            style={{
              marginTop: "8px",
              padding: "8px 24px",
              border: "1px solid #22c55e",
              borderRadius: "6px",
              background: "transparent",
              color: "#22c55e",
              fontFamily: "monospace",
              fontSize: "14px",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
