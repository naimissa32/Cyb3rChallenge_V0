"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Terminal, Send, Clock, Trophy, AlertTriangle } from "lucide-react"

interface GameplayViewProps {
  sessionId: string
}

interface ChatMessage {
  id: string
  sender: "leader" | "system"
  message: string
  timestamp: Date
  type?: "alert" | "update" | "hint"
}

interface Question {
  id: string
  type: "multiple-choice" | "open-ended"
  text: string
  options?: string[]
  correctAnswer?: string | number
}

// Mock data
const MOCK_QUESTIONS: Question[] = [
  {
    id: "q1",
    type: "multiple-choice",
    text: "¿Qué comando usarías para listar las últimas 5 autenticaciones fallidas en AWS IAM?",
    options: [
      "aws iam list-users",
      "aws cloudtrail lookup-events --lookup-attributes AttributeKey=EventName,AttributeValue=ConsoleLogin",
      "aws logs filter-log-events",
      "aws s3 ls",
    ],
    correctAnswer: 1,
  },
]

const MOCK_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: "1",
    sender: "leader",
    message: "We detected suspicious activity in production AWS account. Need your immediate attention.",
    timestamp: new Date(),
    type: "alert",
  },
  {
    id: "2",
    sender: "leader",
    message: "The activity occurs at unusual hours from unrecognized IP addresses.",
    timestamp: new Date(),
    type: "update",
  },
  {
    id: "3",
    sender: "system",
    message: "New question available",
    timestamp: new Date(),
  },
]

export function GameplayView({ sessionId }: GameplayViewProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<string | number | null>(null)
  const [openEndedAnswer, setOpenEndedAnswer] = useState("")
  const [score, setScore] = useState(0)
  const [timeRemaining, setTimeRemaining] = useState(60) // seconds
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(MOCK_CHAT_MESSAGES)
  const [isAnswered, setIsAnswered] = useState(false)

  const currentQuestion = MOCK_QUESTIONS[currentQuestionIndex]

  useEffect(() => {
    // Timer countdown
    if (timeRemaining > 0 && !isAnswered) {
      const timer = setTimeout(() => setTimeRemaining(timeRemaining - 1), 1000)
      return () => clearTimeout(timer)
    } else if (timeRemaining === 0 && !isAnswered) {
      // Auto-submit on timeout
      handleSubmitAnswer()
    }
  }, [timeRemaining, isAnswered])

  const handleSubmitAnswer = () => {
    if (isAnswered) return

    const answer = currentQuestion.type === "open-ended" ? openEndedAnswer : selectedAnswer
    const isCorrect =
      currentQuestion.type === "multiple-choice"
        ? answer === currentQuestion.correctAnswer
        : answer === currentQuestion.correctAnswer

    if (isCorrect) {
      setScore(score + 100)
    }

    setIsAnswered(true)

    // Add feedback message
    const feedbackMessage: ChatMessage = {
      id: Date.now().toString(),
      sender: "leader",
      message: isCorrect
        ? "✅ Good decision! You contained the incident effectively."
        : "⚠️ That approach could lead to evidence loss. Let's review the correct solution.",
      timestamp: new Date(),
      type: isCorrect ? "update" : "alert",
    }
    setChatMessages([...chatMessages, feedbackMessage])
  }

  const handleNextQuestion = () => {
    if (currentQuestionIndex < MOCK_QUESTIONS.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
      setSelectedAnswer(null)
      setOpenEndedAnswer("")
      setIsAnswered(false)
      setTimeRemaining(60)
    } else {
      // Navigate to results
      window.location.href = `/results/${sessionId}`
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Left Panel - Chat (Slack-like) */}
      <div className="w-full lg:w-1/3 border-r border-border flex flex-col bg-card/30">
        <div className="p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-accent"></div>
            <h2 className="font-mono text-sm font-semibold">Security Lead - Ryan Chen</h2>
          </div>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${
                  msg.sender === "system" ? "justify-center" : ""
                }`}
              >
                {msg.sender !== "system" && (
                  <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                    <span className="text-xs font-mono text-accent">RC</span>
                  </div>
                )}
                <div
                  className={`flex-1 ${
                    msg.sender === "system" ? "text-center" : ""
                  }`}
                >
                  {msg.sender !== "system" && (
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono font-semibold">Ryan Chen</span>
                      <span className="text-xs text-muted-foreground">
                        {msg.timestamp.toLocaleTimeString()}
                      </span>
                      {msg.type === "alert" && (
                        <AlertTriangle className="w-3 h-3 text-destructive" />
                      )}
                    </div>
                  )}
                  <div
                    className={`text-sm rounded-lg p-3 ${
                      msg.sender === "system"
                        ? "text-muted-foreground"
                        : msg.type === "alert"
                          ? "bg-destructive/10 border border-destructive/20"
                          : "bg-card border border-border"
                    }`}
                  >
                    {msg.message}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Right Panel - Decision Console */}
      <div className="flex-1 flex flex-col">
        {/* HUD - Top Bar */}
        <div className="p-4 border-b border-border bg-card/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="font-mono text-sm">
                  {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, "0")}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-accent" />
                <span className="font-mono text-sm font-semibold">{score} pts</span>
              </div>
            </div>
            <div className="text-sm text-muted-foreground font-mono">
              Question {currentQuestionIndex + 1} / {MOCK_QUESTIONS.length}
            </div>
          </div>
        </div>

        {/* Question Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-3xl mx-auto space-y-6">
            <div>
              <h2 className="text-2xl font-semibold font-mono mb-4">What would you do now?</h2>
              <p className="text-lg text-foreground leading-relaxed">{currentQuestion.text}</p>
            </div>

            {currentQuestion.type === "multiple-choice" && currentQuestion.options && (
              <div className="space-y-3">
                {currentQuestion.options.map((option, index) => {
                  const isSelected = selectedAnswer === index
                  const isCorrect = index === currentQuestion.correctAnswer
                  const showResult = isAnswered

                  return (
                    <button
                      key={index}
                      onClick={() => !isAnswered && setSelectedAnswer(index)}
                      disabled={isAnswered}
                      className={`w-full text-left p-4 rounded-lg border transition-all ${
                        isAnswered
                          ? isCorrect
                            ? "border-accent bg-accent/10"
                            : isSelected
                              ? "border-destructive bg-destructive/10"
                              : "border-border"
                          : isSelected
                            ? "border-accent bg-accent/10"
                            : "border-border hover:border-accent/50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="font-mono text-sm text-muted-foreground min-w-[24px]">
                          {String.fromCharCode(65 + index)}.
                        </span>
                        <span className="flex-1">{option}</span>
                        {showResult && isCorrect && (
                          <span className="text-accent font-mono text-sm">✓ Correct</span>
                        )}
                        {showResult && isSelected && !isCorrect && (
                          <span className="text-destructive font-mono text-sm">✗ Incorrect</span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {currentQuestion.type === "open-ended" && (
              <Card className="bg-card/50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Terminal className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-mono text-muted-foreground">Command Line</span>
                  </div>
                  <Input
                    value={openEndedAnswer}
                    onChange={(e) => setOpenEndedAnswer(e.target.value)}
                    placeholder="Enter your command..."
                    disabled={isAnswered}
                    className="font-mono"
                  />
                </CardContent>
              </Card>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              {!isAnswered ? (
                <Button
                  onClick={handleSubmitAnswer}
                  disabled={
                    (currentQuestion.type === "multiple-choice" && selectedAnswer === null) ||
                    (currentQuestion.type === "open-ended" && !openEndedAnswer.trim())
                  }
                  className="flex-1"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Submit Answer
                </Button>
              ) : (
                <Button onClick={handleNextQuestion} className="flex-1">
                  {currentQuestionIndex < MOCK_QUESTIONS.length - 1 ? "Next Question" : "View Results"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
