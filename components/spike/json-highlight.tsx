// Lightweight JSON syntax highlighter — avoids the weight of Monaco for the spike.
// Renders nested JSON with terminal-style colors matching the project palette.

import { Fragment } from "react"

interface JsonHighlightProps {
  value: unknown
  indent?: number
}

export function JsonHighlight({ value, indent = 0 }: JsonHighlightProps): React.ReactElement {
  return (
    <pre className="font-mono text-[11px] leading-[1.55] text-white/85 whitespace-pre-wrap break-all">
      {renderValue(value, indent)}
    </pre>
  )
}

function renderValue(value: unknown, indent: number): React.ReactNode {
  if (value === null) return <span className="text-white/30">null</span>
  if (typeof value === "boolean") return <span className="text-amber-400">{String(value)}</span>
  if (typeof value === "number") return <span className="text-green-400">{value}</span>
  if (typeof value === "string") return <span className="text-amber-300">{JSON.stringify(value)}</span>

  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-white/40">[]</span>
    return (
      <>
        <span className="text-white/40">{"["}</span>
        {value.map((item, i) => (
          <Fragment key={i}>
            {"\n"}
            {pad(indent + 2)}
            {renderValue(item, indent + 2)}
            {i < value.length - 1 ? <span className="text-white/30">,</span> : null}
          </Fragment>
        ))}
        {"\n"}
        {pad(indent)}
        <span className="text-white/40">{"]"}</span>
      </>
    )
  }

  if (typeof value === "object" && value !== null) {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) return <span className="text-white/40">{"{}"}</span>
    return (
      <>
        <span className="text-white/40">{"{"}</span>
        {entries.map(([k, v], i) => (
          <Fragment key={k}>
            {"\n"}
            {pad(indent + 2)}
            <span className="text-cyan-400">{JSON.stringify(k)}</span>
            <span className="text-white/40">: </span>
            {renderValue(v, indent + 2)}
            {i < entries.length - 1 ? <span className="text-white/30">,</span> : null}
          </Fragment>
        ))}
        {"\n"}
        {pad(indent)}
        <span className="text-white/40">{"}"}</span>
      </>
    )
  }

  return <span className="text-white/50">{String(value)}</span>
}

function pad(n: number): string {
  return " ".repeat(n)
}
