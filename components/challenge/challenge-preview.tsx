"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, Edit2, Save, Play } from "lucide-react"
import type { ChallengeData, Question } from "./challenge-creator"

interface ChallengePreviewProps {
  challenge: ChallengeData
  onChallengeUpdate: (challenge: ChallengeData) => void
}

export function ChallengePreview({ challenge, onChallengeUpdate }: ChallengePreviewProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editedChallenge, setEditedChallenge] = useState<ChallengeData>(challenge)

  const handleSave = () => {
    onChallengeUpdate(editedChallenge)
    setIsEditing(false)
  }

  const handleEdit = () => {
    setIsEditing(true)
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold font-mono">Challenge Preview</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Review and edit your challenge before saving
            </p>
          </div>
          <div className="flex gap-2">
            {isEditing ? (
              <Button onClick={handleSave} size="sm">
                <Save className="w-4 h-4 mr-2" />
                Save
              </Button>
            ) : (
              <Button onClick={handleEdit} variant="outline" size="sm">
                <Edit2 className="w-4 h-4 mr-2" />
                Edit
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-6 space-y-6">
        {/* Title */}
        <Card>
          <CardHeader>
            <CardTitle>Title</CardTitle>
          </CardHeader>
          <CardContent>
            {isEditing ? (
              <input
                type="text"
                value={editedChallenge.title}
                onChange={(e) =>
                  setEditedChallenge({ ...editedChallenge, title: e.target.value })
                }
                className="w-full bg-background border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-500/25"
              />
            ) : (
              <p className="text-lg font-medium">{challenge.title}</p>
            )}
          </CardContent>
        </Card>

        {/* Scenario */}
        <Card>
          <CardHeader>
            <CardTitle>Scenario</CardTitle>
            <CardDescription>
              The narrative context for your challenge
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isEditing ? (
              <textarea
                value={editedChallenge.scenario}
                onChange={(e) =>
                  setEditedChallenge({ ...editedChallenge, scenario: e.target.value })
                }
                rows={6}
                className="w-full bg-background border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-500/25 resize-none"
              />
            ) : (
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {challenge.scenario}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Questions */}
        <Card>
          <CardHeader>
            <CardTitle>Questions</CardTitle>
            <CardDescription>
              {challenge.questions.length} question{challenge.questions.length !== 1 ? "s" : ""}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {challenge.questions.map((question, index) => (
              <QuestionPreview
                key={question.id}
                question={question}
                index={index}
                isEditing={isEditing}
                onUpdate={(updatedQuestion) => {
                  const updatedQuestions = [...editedChallenge.questions]
                  updatedQuestions[index] = updatedQuestion
                  setEditedChallenge({ ...editedChallenge, questions: updatedQuestions })
                }}
              />
            ))}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-2 pt-4 border-t border-border">
          <Button className="flex-1" size="lg">
            <Save className="w-4 h-4 mr-2" />
            Save Challenge
          </Button>
          <Button variant="outline" size="lg">
            <Play className="w-4 h-4 mr-2" />
            Play Now
          </Button>
        </div>
      </div>
    </div>
  )
}

interface QuestionPreviewProps {
  question: Question
  index: number
  isEditing: boolean
  onUpdate: (question: Question) => void
}

function QuestionPreview({ question, index, isEditing, onUpdate }: QuestionPreviewProps) {
  return (
    <div className="border border-border rounded-lg p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-medium text-muted-foreground">
              Question {index + 1}
            </span>
            <span className="text-xs px-2 py-1 rounded bg-muted text-muted-foreground">
              {question.type === "multiple-choice" ? "Multiple Choice" : "Open Ended"}
            </span>
          </div>
          {isEditing ? (
            <textarea
              value={question.text}
              onChange={(e) => onUpdate({ ...question, text: e.target.value })}
              rows={2}
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500/25 resize-none"
            />
          ) : (
            <p className="text-sm font-medium">{question.text}</p>
          )}
        </div>
      </div>

      {question.type === "multiple-choice" && question.options && (
        <div className="space-y-2 ml-4">
          {question.options.map((option, optIndex) => (
            <div
              key={optIndex}
              className={`flex items-center gap-2 p-2 rounded ${
                question.correctAnswer === optIndex
                  ? "bg-accent/10 border border-accent/25"
                  : "bg-muted/30"
              }`}
            >
              {question.correctAnswer === optIndex && (
                <CheckCircle2 className="w-4 h-4 text-accent" />
              )}
              <span className="text-sm">{String.fromCharCode(65 + optIndex)}. {option}</span>
            </div>
          ))}
        </div>
      )}

      {question.explanation && (
        <div className="ml-4 p-3 rounded-lg bg-muted/30">
          <p className="text-xs font-medium text-muted-foreground mb-1">Explanation:</p>
          <p className="text-xs text-muted-foreground">{question.explanation}</p>
        </div>
      )}
    </div>
  )
}
