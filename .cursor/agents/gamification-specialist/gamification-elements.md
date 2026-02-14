# Gamification Specialist - Game Elements Reference

## Scoring System

### Score Display
```tsx
// Clean, readable score display
<div className="flex items-center gap-2">
  <span className="font-mono text-2xl font-bold">{score}</span>
  <span className="text-sm text-muted-foreground">points</span>
</div>
```

### Score Animation
```tsx
// Subtle count-up animation
const [displayedScore, setDisplayedScore] = useState(0)

useEffect(() => {
  if (displayedScore < score) {
    const timer = setTimeout(() => {
      setDisplayedScore(prev => Math.min(prev + 1, score))
    }, 20)
    return () => clearTimeout(timer)
  }
}, [displayedScore, score])
```

## Leaderboard

### Leaderboard Table
```tsx
// Clean, professional leaderboard
<div className="rounded-lg border border-border bg-card">
  <table className="w-full">
    <thead>
      <tr className="border-b border-border">
        <th className="px-4 py-3 text-left text-sm font-medium">Rank</th>
        <th className="px-4 py-3 text-left text-sm font-medium">Player</th>
        <th className="px-4 py-3 text-right text-sm font-medium">Score</th>
      </tr>
    </thead>
    <tbody>
      {players.map((player, index) => (
        <tr 
          key={player.id}
          className={cn(
            "border-b border-border last:border-b-0",
            player.isCurrentUser && "bg-accent/5"
          )}
        >
          <td className="px-4 py-3 font-mono text-sm">#{index + 1}</td>
          <td className="px-4 py-3 text-sm">{player.name}</td>
          <td className="px-4 py-3 text-right font-mono text-sm">{player.score}</td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

## Progress Indicators

### Progress Bar
```tsx
// Minimal, elegant progress bar
<div className="w-full bg-muted rounded-full h-1">
  <div 
    className="bg-accent h-1 rounded-full transition-all duration-300"
    style={{ width: `${(current / total) * 100}%` }}
  />
</div>
```

### Step Indicator
```tsx
// Step-by-step progress
<div className="flex items-center gap-2">
  {steps.map((step, index) => (
    <div key={step.id} className="flex items-center">
      <div className={cn(
        "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
        step.completed 
          ? "bg-accent text-accent-foreground" 
          : step.current
          ? "bg-accent/20 text-accent border-2 border-accent"
          : "bg-muted text-muted-foreground"
      )}>
        {step.completed ? <Check className="w-4 h-4" /> : index + 1}
      </div>
      {index < steps.length - 1 && (
        <div className={cn(
          "w-12 h-0.5",
          step.completed ? "bg-accent" : "bg-muted"
        )} />
      )}
    </div>
  ))}
</div>
```

## Feedback Messages

### Success Feedback
```tsx
// Subtle success feedback
<div className="rounded-lg border border-green-500/25 bg-green-500/5 p-4">
  <div className="flex items-center gap-2">
    <CheckCircle2 className="w-5 h-5 text-green-500" />
    <span className="text-sm text-green-500">Correct answer!</span>
  </div>
</div>
```

### Error Feedback
```tsx
// Gentle error feedback
<div className="rounded-lg border border-red-500/25 bg-red-500/5 p-4">
  <div className="flex items-center gap-2">
    <XCircle className="w-5 h-5 text-red-500/70" />
    <span className="text-sm text-red-500/70">Incorrect. Try again!</span>
  </div>
</div>
```

## Celebration Animations

### Subtle Glow Effect
```tsx
// Elegant celebration glow
<div className="relative">
  <div className="absolute -inset-1 bg-accent/20 rounded-lg blur-xl animate-pulse" />
  <div className="relative rounded-lg bg-card p-6">
    {/* Content */}
  </div>
</div>
```

### Gentle Scale Animation
```tsx
// Smooth scale animation
<div 
  className="transition-transform duration-300 ease-out"
  style={{
    transform: isCelebrating ? 'scale(1.02)' : 'scale(1)'
  }}
>
  {/* Content */}
</div>
```

## Timer

### Subtle Timer Display
```tsx
// Professional timer (not alarming)
<div className="flex items-center gap-2">
  <Clock className="w-4 h-4 text-muted-foreground" />
  <span className="font-mono text-sm text-muted-foreground">
    {formatTime(remaining)}
  </span>
</div>
```

## Examples

### ✅ Good Gamification
- Subtle green glow on correct answer
- Clean leaderboard table
- Minimal progress bar
- Elegant completion animation
- Professional feedback messages

### ❌ Bad Gamification
- Confetti on correct answer
- Bright, flashy leaderboard
- Decorative progress meter
- Excessive celebration animation
- Cartoonish feedback messages
