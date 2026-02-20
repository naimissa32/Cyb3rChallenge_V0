"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Save, Edit2, Play, Trash2, Loader2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ShareButton } from "./share-button"
import type { ChallengeData, Question } from "./challenge-creator"
import type { Challenge, ChallengeCreateInput } from "@/types/challenge"
import type { ApiResponse } from "@/types/api"

interface ChallengeDetailProps {
  challengeId: string
}

/**
 * Transform Challenge from API to ChallengeData for component
 */
const transformChallengeToChallengeData = (challenge: Challenge): ChallengeData => {
  return {
    id: challenge.id,
    title: challenge.title,
    scenario: challenge.scenario,
    status: challenge.status === 'published' ? 'preview' : 'preview',
    questions: challenge.questions.map((q) => ({
      id: q.id,
      type: q.type,
      text: q.text,
      correctAnswer: typeof q.correctAnswer === 'number' ? q.correctAnswer : q.correctAnswer,
      explanation: q.explanation,
      options: q.options?.map(opt => opt.text) || [],
      validationCriteria: q.type === 'open-ended' ? String(q.correctAnswer) : undefined,
    })),
  }
}

/**
 * Transform ChallengeData to ChallengeCreateInput for API
 */
const transformChallengeDataToCreateInput = (challenge: ChallengeData): Partial<ChallengeCreateInput> => {
  return {
    title: challenge.title,
    scenario: challenge.scenario,
    questions: challenge.questions.map((q, index) => ({
      type: q.type,
      text: q.text,
      correctAnswer: q.correctAnswer ?? (q.type === 'multiple-choice' ? 0 : ''),
      explanation: q.explanation,
      sources: [],
      order: index,
      options: q.type === 'multiple-choice' && q.options
        ? q.options.map((opt, idx) => ({
          text: opt,
          order: idx,
        }))
        : undefined,
    })),
  }
}

export function ChallengeDetail({ challengeId }: ChallengeDetailProps) {
  const [challenge, setChallenge] = useState<ChallengeData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editedChallenge, setEditedChallenge] = useState<ChallengeData | null>(null)
  const router = useRouter()

  useEffect(() => {
    fetchChallenge()
  }, [challengeId])

  const fetchChallenge = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/challenges/${challengeId}`)

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Challenge not found')
        }
        if (response.status === 403) {
          throw new Error('You do not have permission to view this challenge')
        }
        throw new Error(`Failed to fetch challenge: ${response.statusText}`)
      }

      const data: ApiResponse<Challenge> = await response.json()

      if (data.success && data.data) {
        const challengeData = transformChallengeToChallengeData(data.data)
        setChallenge(challengeData)
        setEditedChallenge(challengeData)
      } else {
        throw new Error(data.success === false ? data.error.message : 'Failed to fetch challenge')
      }
    } catch (error) {
      console.error('Error fetching challenge:', error)
      toast.error('Failed to load challenge', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      })
      router.push('/challenges')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!editedChallenge || !challenge?.id) return

    // Basic validation
    if (!editedChallenge.title.trim()) {
      toast.error('Title is required')
      return
    }

    if (!editedChallenge.scenario.trim()) {
      toast.error('Scenario is required')
      return
    }

    if (editedChallenge.questions.length === 0) {
      toast.error('At least one question is required')
      return
    }

    // Validate each question
    for (const q of editedChallenge.questions) {
      if (!q.text.trim()) {
        toast.error('All questions must have text')
        return
      }
      if (q.type === 'multiple-choice' && (!q.options || q.options.length < 2)) {
        toast.error('Multiple choice questions must have at least 2 options')
        return
      }
    }

    try {
      setSaving(true)
      const updateData = transformChallengeDataToCreateInput(editedChallenge)

      const response = await fetch(`/api/challenges/${challenge.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      })

      if (!response.ok) {
        const errorData: ApiResponse<null> = await response.json()
        throw new Error(errorData.success === false ? errorData.error.message : 'Failed to update challenge')
      }

      const data: ApiResponse<Challenge> = await response.json()

      if (data.success && data.data) {
        const challengeData = transformChallengeToChallengeData(data.data)
        setChallenge(challengeData)
        setEditedChallenge(challengeData)
        setIsEditing(false)
        toast.success('Challenge updated successfully')
      } else {
        throw new Error('Failed to update challenge')
      }
    } catch (error) {
      console.error('Error saving challenge:', error)
      toast.error('Failed to save challenge', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!challenge?.id) return

    if (!confirm('Are you sure you want to delete this challenge? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`/api/challenges/${challenge.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData: ApiResponse<null> = await response.json()
        throw new Error(errorData.success === false ? errorData.error.message : 'Failed to delete challenge')
      }

      toast.success('Challenge deleted successfully')
      router.push('/challenges')
    } catch (error) {
      console.error('Error deleting challenge:', error)
      toast.error('Failed to delete challenge', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      })
    }
  }

  const handleCancel = () => {
    setEditedChallenge(challenge)
    setIsEditing(false)
  }


  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading challenge...</span>
        </div>
      </div>
    )
  }

  if (!challenge) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">Challenge not found</p>
          <Link href="/challenges">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Challenges
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <Link href="/challenges">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Challenges
          </Button>
        </Link>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            {isEditing ? (
              <Input
                value={editedChallenge?.title || ""}
                onChange={(e) =>
                  setEditedChallenge({
                    ...editedChallenge!,
                    title: e.target.value,
                  })
                }
                className="text-3xl font-semibold font-mono mb-2"
              />
            ) : (
              <h1 className="text-3xl font-semibold font-mono mb-2">{challenge.title}</h1>
            )}
            <p className="text-sm text-muted-foreground">
              {challenge.questions.length} question{challenge.questions.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <Button variant="outline" onClick={handleCancel}>
                  Cancel
                </Button>
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setIsEditing(true)}>
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit
                </Button>
                <ShareButton
                  challengeId={challengeId}
                  challengeTitle={challenge?.title}
                  variant="outline"
                />
                <Button
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={handleDelete}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </Button>
                <Button
                  onClick={async () => {
                    try {
                      // Create game session
                      const response = await fetch('/api/game/sessions', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                          challengeId: challenge.id,
                        }),
                      })

                      if (!response.ok) {
                        const errorData = await response.json()
                        throw new Error(errorData.error?.message || 'Failed to create game session')
                      }

                      const data: ApiResponse<any> = await response.json()

                      if (data.success && data.data) {
                        const sessionId = data.data.session?.id
                        if (!sessionId) {
                          throw new Error('Session ID not returned from server')
                        }
                        router.push(`/game/lobby/${sessionId}`)
                      } else {
                        throw new Error('Failed to create game session')
                      }
                    } catch (error) {
                      console.error('Error creating game session:', error)
                      toast.error('Failed to start game', {
                        description: error instanceof Error ? error.message : 'An unexpected error occurred',
                      })
                    }
                  }}
                >
                  <Play className="w-4 h-4 mr-2" />
                  Play
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Scenario */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="font-mono">Scenario</CardTitle>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <Textarea
              value={editedChallenge?.scenario || ""}
              onChange={(e) =>
                setEditedChallenge({
                  ...editedChallenge!,
                  scenario: e.target.value,
                })
              }
              className="min-h-[120px] font-mono text-sm"
            />
          ) : (
            <p className="text-muted-foreground leading-relaxed">{challenge.scenario}</p>
          )}
        </CardContent>
      </Card>

      {/* Questions */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold font-mono">Questions</h2>
        {challenge.questions.map((question, index) => (
          <Card key={question.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <CardTitle className="font-mono text-lg">
                  Question {index + 1}
                  {question.type === "multiple-choice" && (
                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                      (Multiple Choice)
                    </span>
                  )}
                  {question.type === "open-ended" && (
                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                      (Open Ended)
                    </span>
                  )}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {isEditing ? (
                <Textarea
                  value={question.text}
                  onChange={(e) => {
                    const updatedQuestions = [...(editedChallenge?.questions || [])]
                    updatedQuestions[index] = { ...question, text: e.target.value }
                    setEditedChallenge({
                      ...editedChallenge!,
                      questions: updatedQuestions,
                    })
                  }}
                  className="min-h-[80px]"
                />
              ) : (
                <p className="text-foreground">{question.text}</p>
              )}

              {question.type === "multiple-choice" && question.options && (
                <div className="space-y-2 mt-4">
                  {question.options.map((option, optIndex) => {
                    const isCorrect = typeof question.correctAnswer === 'number'
                      ? optIndex === question.correctAnswer
                      : optIndex === parseInt(String(question.correctAnswer), 10)
                    return (
                      <div
                        key={optIndex}
                        className={`p-3 rounded-lg border ${isCorrect
                          ? "border-accent bg-accent/10"
                          : "border-border"
                          }`}
                      >
                        <div className="flex items-start gap-2">
                          <span className="font-mono text-sm text-muted-foreground min-w-[24px]">
                            {String.fromCharCode(65 + optIndex)}.
                          </span>
                          {isEditing ? (
                            <Input
                              value={option}
                              onChange={(e) => {
                                const updatedQuestions = [...(editedChallenge?.questions || [])]
                                const updatedOptions = [...(question.options || [])]
                                updatedOptions[optIndex] = e.target.value
                                updatedQuestions[index] = {
                                  ...question,
                                  options: updatedOptions,
                                }
                                setEditedChallenge({
                                  ...editedChallenge!,
                                  questions: updatedQuestions,
                                })
                              }}
                              className="flex-1"
                            />
                          ) : (
                            <span className="text-sm">{option}</span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {question.type === "open-ended" && (
                <div className="mt-4 p-3 rounded-lg border border-border bg-card">
                  <p className="text-sm text-muted-foreground mb-2">Expected Answer:</p>
                  <p className="font-mono text-sm">{question.correctAnswer}</p>
                </div>
              )}

              <div className="mt-4 pt-4 border-t border-border">
                <p className="text-sm font-semibold mb-2">Explanation:</p>
                {isEditing ? (
                  <Textarea
                    value={question.explanation}
                    onChange={(e) => {
                      const updatedQuestions = [...(editedChallenge?.questions || [])]
                      updatedQuestions[index] = { ...question, explanation: e.target.value }
                      setEditedChallenge({
                        ...editedChallenge!,
                        questions: updatedQuestions,
                      })
                    }}
                    className="min-h-[80px]"
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">{question.explanation}</p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
