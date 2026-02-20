"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { CheckCircle2, Clock } from "lucide-react"

interface Player {
    id: string
    name: string
    score: number
}

interface TeamProgressBarProps {
    current: number
    total: number
    players: Player[]
    answeredPlayerIds: string[]
    currentPlayerId?: string
}

export function TeamProgressBar({
    current,
    total,
    players,
    answeredPlayerIds,
    currentPlayerId,
}: TeamProgressBarProps) {
    const percentage = total > 0 ? Math.round((current / total) * 100) : 0

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-sm font-mono flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Team Progress
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Progress Bar */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Team Members Responded</span>
                        <span className="font-mono font-semibold">
                            {current} / {total}
                        </span>
                    </div>
                    <Progress value={percentage} className="h-2" />
                    <p className="text-xs text-center text-muted-foreground">
                        {percentage}% complete
                    </p>
                </div>

                {/* Players List */}
                <div className="space-y-2 max-h-48 overflow-y-auto">
                    {players.map((player) => {
                        const hasAnswered = answeredPlayerIds.includes(player.id)
                        const isCurrentPlayer = player.id === currentPlayerId

                        return (
                            <div
                                key={player.id}
                                className={`flex items-center justify-between p-2 rounded-lg border transition-all duration-300 ${hasAnswered
                                    ? "animate-in fade-in slide-in-from-left-2"
                                    : ""
                                    } ${isCurrentPlayer
                                        ? "bg-accent/10 border-accent"
                                        : "bg-card/50 border-border"
                                    }`}
                            >
                                <div className="flex items-center gap-2">
                                    {hasAnswered ? (
                                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                                    ) : (
                                        <Clock className="w-4 h-4 text-muted-foreground animate-pulse" />
                                    )}
                                    <span className={`text-sm ${isCurrentPlayer ? "font-semibold" : ""}`}>
                                        {player.name}
                                        {isCurrentPlayer && " (You)"}
                                    </span>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                    {hasAnswered ? "Responded" : "Thinking..."}
                                </span>
                            </div>
                        )
                    })}
                </div>
            </CardContent>
        </Card>
    )
}
