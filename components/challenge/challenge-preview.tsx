"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, Edit2, Save, Play, Loader2, Share2, Check, X, Users, Eye } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import type { ChallengeData, Question } from "./challenge-creator"
import type { Challenge, ChallengeCreateInput } from "@/types/challenge"
import type { ApiResponse } from "@/types/api"

interface ChallengePreviewProps {
  challenge: ChallengeData
  onChallengeUpdate: (challenge: ChallengeData) => void
  onChallengeSaved?: (challengeId: string) => void
}

export function ChallengePreview({ challenge, onChallengeUpdate, onChallengeSaved }: ChallengePreviewProps) {
  const router = useRouter()
  const [isEditing, setIsEditing] = useState(false)
  const [editedChallenge, setEditedChallenge] = useState<ChallengeData>(challenge)
  const [saving, setSaving] = useState(false)
  const [creatingSession, setCreatingSession] = useState(false)
  const [savedChallengeId, setSavedChallengeId] = useState<string | null>(challenge.id && !challenge.id.startsWith('challenge-') ? challenge.id : null)
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [linkCopied, setLinkCopied] = useState(false)
  const [hostParticipates, setHostParticipates] = useState(true) // Default: host plays

  // Update editedChallenge when challenge prop changes
  useEffect(() => {
    setEditedChallenge(challenge)
    // If challenge has a real ID (not temporary), set it as saved
    if (challenge.id && !challenge.id.startsWith('challenge-') && !challenge.id.includes('session-')) {
      setSavedChallengeId(challenge.id)
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
      if (baseUrl) {
        setShareUrl(`${baseUrl}/challenges/${challenge.id}/play`)
      }
    }
  }, [challenge])

  const handleSave = () => {
    onChallengeUpdate(editedChallenge)
    setIsEditing(false)
  }

  const handleEdit = () => {
    setIsEditing(true)
  }

  /**
   * Transform ChallengeData to ChallengeCreateInput for API
   */
  const transformChallengeDataToCreateInput = (challengeData: ChallengeData): ChallengeCreateInput => {
    return {
      title: challengeData.title,
      scenario: challengeData.scenario,
      questions: challengeData.questions.map((q, index) => ({
        type: q.type,
        text: q.text,
        correctAnswer: q.correctAnswer ?? (q.type === 'multiple-choice' ? 0 : ''),
        explanation: q.explanation,
        sources: [],
        order: index,
        options: q.type === 'multiple-choice' && q.options
          ? q.options.map((opt, optIndex) => ({
            text: opt,
            order: optIndex,
          }))
          : undefined,
      })),
    }
  }

  /**
   * Save challenge to database
   */
  const handleSaveChallenge = async () => {
    try {
      setSaving(true)

      // If challenge already has an ID, update it; otherwise create new
      if (challenge.id && challenge.id.startsWith('challenge-')) {
        // This is a temporary ID, create new challenge
        const createData = transformChallengeDataToCreateInput(editedChallenge)

        const response = await fetch('/api/challenges', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(createData),
        })

        if (!response.ok) {
          const errorData: ApiResponse<null> = await response.json()
          throw new Error(errorData.success === false ? errorData.error.message : 'Failed to save challenge')
        }

        const data: ApiResponse<Challenge> = await response.json()

        if (data.success && data.data) {
          const savedId = data.data.id
          setSavedChallengeId(savedId)

          // Generate share URL
          const baseUrl = window.location.origin
          const playUrl = `${baseUrl}/challenges/${savedId}/play`
          setShareUrl(playUrl)

          toast.success('Challenge saved successfully!', {
            description: 'You can now share it with others or play it.',
          })

          // Notify parent component
          if (onChallengeSaved) {
            onChallengeSaved(savedId)
          }
        } else {
          throw new Error('Failed to save challenge')
        }
      } else if (challenge.id) {
        // Update existing challenge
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
          const savedId = data.data.id
          setSavedChallengeId(savedId)

          // Generate share URL
          const baseUrl = window.location.origin
          const playUrl = `${baseUrl}/challenges/${savedId}/play`
          setShareUrl(playUrl)

          toast.success('Challenge updated successfully!')
        } else {
          throw new Error('Failed to update challenge')
        }
      } else {
        // Create new challenge
        const createData = transformChallengeDataToCreateInput(editedChallenge)

        const response = await fetch('/api/challenges', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(createData),
        })

        if (!response.ok) {
          const errorData: ApiResponse<null> = await response.json()
          throw new Error(errorData.success === false ? errorData.error.message : 'Failed to save challenge')
        }

        const data: ApiResponse<Challenge> = await response.json()

        if (data.success && data.data) {
          const savedId = data.data.id
          setSavedChallengeId(savedId)

          // Generate share URL
          const baseUrl = window.location.origin
          const playUrl = `${baseUrl}/challenges/${savedId}/play`
          setShareUrl(playUrl)

          toast.success('Challenge saved successfully!', {
            description: 'You can now share it with others or play it.',
          })

          // Notify parent component
          if (onChallengeSaved) {
            onChallengeSaved(savedId)
          }
        } else {
          throw new Error('Failed to save challenge')
        }
      }
    } catch (error) {
      console.error('Error saving challenge:', error)
      toast.error('Failed to save challenge', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
      })
    } finally {
      setSaving(false)
    }
  }

  /**
   * Create game session and redirect to lobby
   */
  const handlePlayNow = async () => {
    try {
      setCreatingSession(true)

      // If challenge is not saved yet, save it first
      let challengeId = savedChallengeId || challenge.id

      // Check if challenge needs to be saved (no ID or temporary ID)
      if (!challengeId || challengeId.startsWith('challenge-') || challengeId.includes('session-')) {
        // Save challenge first and get the ID
        const createData = transformChallengeDataToCreateInput(editedChallenge)

        const saveResponse = await fetch('/api/challenges', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(createData),
        })

        if (!saveResponse.ok) {
          const errorData: ApiResponse<null> = await saveResponse.json()
          throw new Error(errorData.success === false ? errorData.error.message : 'Failed to save challenge')
        }

        const saveData: ApiResponse<Challenge> = await saveResponse.json()

        if (!saveData.success || !saveData.data) {
          throw new Error('Failed to save challenge')
        }

        challengeId = saveData.data.id
        setSavedChallengeId(challengeId)

        // Generate share URL
        const baseUrl = window.location.origin
        const playUrl = `${baseUrl}/challenges/${challengeId}/play`
        setShareUrl(playUrl)

        // Notify parent component
        if (onChallengeSaved) {
          onChallengeSaved(challengeId)
        }
      }

      if (!challengeId) {
        throw new Error('Challenge ID is required to play')
      }

      // Create game session
      const response = await fetch('/api/game/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          challengeId: challengeId,
          hostParticipates: hostParticipates,
        }),
      })

      if (!response.ok) {
        const errorData: ApiResponse<null> = await response.json()
        throw new Error(errorData.success === false ? errorData.error.message : 'Failed to create game session')
      }

      const data: ApiResponse<any> = await response.json()

      if (data.success && data.data) {
        const sessionId = data.data.session?.id
        // Validate that sessionId exists before redirecting
        if (!sessionId) {
          throw new Error('Session ID not returned from server')
        }

        // Start the session immediately (solo play — skip lobby)
        const startResponse = await fetch(`/api/game/sessions/${sessionId}/start`, {
          method: 'POST',
        })

        if (!startResponse.ok) {
          const errorData = await startResponse.json()
          throw new Error(errorData.error?.message || 'Failed to start game session')
        }

        const startData: ApiResponse<{ hostPlayer: { id: string; name: string } | null }> = await startResponse.json()

        if (!startData.success || !startData.data) {
          throw new Error('Failed to start game session')
        }

        if (startData.data.hostPlayer) {
          localStorage.setItem(`player_${sessionId}`, startData.data.hostPlayer.id)
        }

        // Go directly to gameplay (no lobby)
        router.push(`/game/play/${sessionId}`)
      } else {
        throw new Error('Failed to create game session')
      }
    } catch (error) {
      console.error('Error creating game session:', error)
      toast.error('Failed to start game', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
      })
      setCreatingSession(false)
    }
  }

  /**
   * Copy share link to clipboard
   */
  const handleCopyShareLink = async () => {
    if (!shareUrl) return

    try {
      await navigator.clipboard.writeText(shareUrl)
      setLinkCopied(true)
      toast.success('Link copied to clipboard!')
      setTimeout(() => setLinkCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy to clipboard:', error)
      // Fallback for older browsers
      const input = document.createElement('input')
      input.value = shareUrl
      input.style.position = 'fixed'
      input.style.opacity = '0'
      document.body.appendChild(input)
      input.select()
      try {
        document.execCommand('copy')
        setLinkCopied(true)
        toast.success('Link copied to clipboard!')
        setTimeout(() => setLinkCopied(false), 2000)
      } catch (fallbackError) {
        toast.error('Failed to copy link', {
          description: 'Please copy the URL manually: ' + shareUrl,
        })
      } finally {
        document.body.removeChild(input)
      }
    }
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

        {/* Share Link Section (shown after saving) */}
        {savedChallengeId && shareUrl && (
          <Card className="bg-accent/5 border-accent/20">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-accent" />
                Challenge Saved Successfully!
              </CardTitle>
              <CardDescription>
                Share this link with others to let them play your challenge
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  value={shareUrl}
                  readOnly
                  className="flex-1 font-mono text-sm"
                />
                <Button
                  onClick={handleCopyShareLink}
                  variant={linkCopied ? "default" : "outline"}
                  size="default"
                >
                  {linkCopied ? (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 mr-2" />
                      Copy Link
                    </>
                  )}
                </Button>
              </div>
              {/* Host Participation Mode */}
              <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border border-border">
                <div className="flex items-center gap-3">
                  {hostParticipates ? (
                    <Users className="w-5 h-5 text-primary" />
                  ) : (
                    <Eye className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div className="flex flex-col">
                    <Label htmlFor="host-participates" className="text-sm font-medium cursor-pointer">
                      {hostParticipates ? 'Play with team' : 'Facilitate only'}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {hostParticipates
                        ? 'You will participate as a player and appear in the leaderboard'
                        : 'You will observe and facilitate, but not participate as a player'}
                    </p>
                  </div>
                </div>
                <Switch
                  id="host-participates"
                  checked={hostParticipates}
                  onCheckedChange={setHostParticipates}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => router.push(`/challenges/${savedChallengeId}`)}
                  variant="outline"
                  className="flex-1"
                >
                  View Challenge Details
                </Button>
                <Button
                  onClick={handlePlayNow}
                  disabled={creatingSession}
                  className="flex-1"
                >
                  {creatingSession ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating Session...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-2" />
                      Play Now
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Host Participation Mode (when challenge not saved yet) */}
        {!savedChallengeId && (
          <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border border-border">
            <div className="flex items-center gap-3">
              {hostParticipates ? (
                <Users className="w-5 h-5 text-primary" />
              ) : (
                <Eye className="w-5 h-5 text-muted-foreground" />
              )}
              <div className="flex flex-col">
                <Label htmlFor="host-participates-unsaved" className="text-sm font-medium cursor-pointer">
                  {hostParticipates ? 'Play with team' : 'Facilitate only'}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {hostParticipates
                    ? 'You will participate as a player and appear in the leaderboard'
                    : 'You will observe and facilitate, but not participate as a player'}
                </p>
              </div>
            </div>
            <Switch
              id="host-participates-unsaved"
              checked={hostParticipates}
              onCheckedChange={setHostParticipates}
            />
          </div>
        )}
        {/* Actions: when challenge is saved, "Play Now" is only in the success card above to avoid duplicate */}
        <div className="flex gap-2 pt-4 border-t border-border">
          <Button
            className="flex-1"
            size="lg"
            onClick={handleSaveChallenge}
            disabled={saving}
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Challenge
              </>
            )}
          </Button>
          {!savedChallengeId && (
            <Button
              variant="outline"
              size="lg"
              onClick={handlePlayNow}
              disabled={creatingSession || saving}
            >
              {creatingSession ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Play Now
                </>
              )}
            </Button>
          )}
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
              className={`flex items-center gap-2 p-2 rounded ${question.correctAnswer === optIndex
                ? "bg-accent/10 border border-accent/25"
                : "bg-muted/30"
                }`}
            >
              {question.correctAnswer === optIndex && (
                <CheckCircle2 className="w-4 h-4 text-accent" />
              )}
              {isEditing ? (
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-sm font-medium min-w-[20px]">
                    {String.fromCharCode(65 + optIndex)}.
                  </span>
                  <Input
                    value={option}
                    onChange={(e) => {
                      const updatedOptions = [...(question.options || [])]
                      updatedOptions[optIndex] = e.target.value
                      onUpdate({ ...question, options: updatedOptions })
                    }}
                    className="flex-1 text-sm"
                    placeholder={`Option ${String.fromCharCode(65 + optIndex)}`}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onUpdate({ ...question, correctAnswer: optIndex })
                    }}
                    className={`h-8 px-2 ${question.correctAnswer === optIndex ? 'bg-accent text-accent-foreground' : ''}`}
                    title="Mark as correct answer"
                  >
                    <CheckCircle2 className={`w-4 h-4 ${question.correctAnswer === optIndex ? 'text-accent' : 'text-muted-foreground'}`} />
                  </Button>
                </div>
              ) : (
                <span className="text-sm">{String.fromCharCode(65 + optIndex)}. {option}</span>
              )}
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
