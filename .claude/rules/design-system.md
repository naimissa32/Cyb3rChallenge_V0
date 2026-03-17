---
name: design-system
description: Dark minimalist design system rules for Cyb3rChallenge
globs: ["**/*.tsx", "**/*.css"]
---

# Design System

Minimalist dark theme inspired by Jony Ive. Cyberpunk/war room aesthetic.

## Colors

| Role | Value | Usage |
|------|-------|-------|
| Background | `oklch(0.09 0 0)` / near-black | Page backgrounds |
| Foreground | `oklch(0.98 0 0)` / near-white | Primary text |
| Accent | `green-500` (#00FF41) | CTAs, highlights, brand |
| Muted | `green-500/8` to `green-500/25` | Focus states, subtle fills |

**Rules:**
- Only `green-500` accent — no new brand colors
- Gradients: only subtle established ones (e.g., `from-white via-white to-green-500/80`)

## Typography

- **Geist**: body text, UI labels, general copy
- **JetBrains Mono** (`font-mono`): code, technical content, headings
- Use `font-mono` class for headings and monospace content

## Spacing

- Section padding: `py-16` → `py-32` (responsive)
- Container: `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`
- Cards: `p-6` minimum

## Components

- **Cards**: `rounded-lg border border-border bg-background/50 backdrop-blur-sm p-6`
- **Buttons**: green accent for primary, ghost for secondary. Transitions 200–400ms
- **Inputs**: clean border, green `ring` focus state
- **No decorative elements**: no ornamental graphics or purely decorative borders
- **Animations**: subtle only. No bouncing or spinning

## Responsive

Mobile-first. Tailwind breakpoints: `sm:640px`, `md:768px`, `lg:1024px`, `xl:1280px`

## Cyberpunk Aesthetic

- Terminal green (#00FF41), deep black (#0D0D0D), dark grays
- Components should feel like **real hacker tools**, not generic SaaS
- Tone: urgent, technical, immersive — real operation, not academic exercise
- Second-person narratives: "Tu objetivo es...", "Detectamos actividad sospechosa..."
