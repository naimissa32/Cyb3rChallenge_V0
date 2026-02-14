# UI Designer - Design System Reference

## Color Palette

### Primary Colors
```css
--background: oklch(0.09 0 0)        /* Dark background */
--foreground: oklch(0.98 0 0)        /* Light text */
--card: oklch(0.12 0 0)              /* Card background */
--border: oklch(0.22 0 0)            /* Borders */
```

### Accent Colors
```css
--accent: oklch(0.65 0.18 35)        /* Green accent */
--accent-foreground: oklch(0.98 0 0) /* Text on accent */
```

### Semantic Colors
```css
--destructive: oklch(0.577 0.245 27.325)  /* Error/Delete */
--muted: oklch(0.18 0 0)                  /* Muted elements */
--muted-foreground: oklch(0.6 0 0)        /* Muted text */
```

## Typography

### Font Families
- **Body**: Geist (sans-serif)
- **Code/Headings**: JetBrains Mono (monospace)

### Font Sizes
```css
text-xs    /* 0.75rem / 12px */
text-sm    /* 0.875rem / 14px */
text-base  /* 1rem / 16px */
text-lg    /* 1.125rem / 18px */
text-xl    /* 1.25rem / 20px */
text-2xl   /* 1.5rem / 24px */
text-3xl   /* 1.875rem / 30px */
text-4xl   /* 2.25rem / 36px */
```

### Line Heights
- **Tight**: 1.25 (headings)
- **Normal**: 1.5 (body text)
- **Relaxed**: 1.75 (long-form content)

## Spacing Scale

```css
0.5rem  /* 8px - Tight spacing */
1rem    /* 16px - Standard spacing */
1.5rem  /* 24px - Comfortable spacing */
2rem    /* 32px - Generous spacing */
4rem    /* 64px - Maximum spacing */
```

## Border Radius

```css
0.25rem  /* 4px - Small elements (badges, tags) */
0.5rem   /* 8px - Standard (buttons, cards, inputs) */
1rem     /* 16px - Large elements (modals, containers) */
```

## Shadows & Glows

### Shadows
- **Subtle**: `shadow-sm` for elevation
- **Standard**: `shadow-md` for cards
- **Large**: `shadow-lg` for modals

### Focus Glows
```css
/* Subtle focus glow */
focus:ring-2 focus:ring-green-500/25

/* Standard focus glow */
focus:ring-2 focus:ring-green-500/50
```

## Component Patterns

### Card
```tsx
<div className="rounded-lg border border-border bg-card p-6">
  {/* Content */}
</div>
```

### Button (Primary)
```tsx
<button className="rounded-lg bg-accent px-4 py-2 text-accent-foreground hover:bg-accent/90 transition-colors">
  Button
</button>
```

### Input
```tsx
<input className="rounded-lg border border-border bg-background px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-500/25" />
```

## Animation Patterns

### Transition
```css
transition-all duration-300 ease-out
```

### Hover Scale
```css
hover:scale-[1.02] transition-transform duration-200
```

### Focus Glow
```css
focus:ring-2 focus:ring-green-500/25 transition-all duration-200
```

## Responsive Breakpoints

```css
sm: 640px   /* Small devices */
md: 768px   /* Tablets */
lg: 1024px  /* Desktops */
xl: 1280px  /* Large desktops */
```

## Accessibility

### Focus Indicators
- Always visible focus rings
- High contrast (green-500/25 minimum)
- Clear outline on interactive elements

### Touch Targets
- Minimum 44x44px for interactive elements
- Adequate spacing between touch targets
- Clear visual feedback on interaction
