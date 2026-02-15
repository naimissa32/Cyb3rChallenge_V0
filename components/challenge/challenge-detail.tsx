"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Save, Edit2, Play, Share2 } from "lucide-react"
import Link from "next/link"
import type { ChallengeData, Question } from "./challenge-creator"

interface ChallengeDetailProps {
  challengeId: string
}

// Mock data - replace with actual API call
const MOCK_CHALLENGE: ChallengeData = {
  id: "1",
  title: "AWS IAM Privilege Escalation",
  scenario: "Acme Corp utiliza Okta como SSO para acceso a sus cuentas de AWS. Recientemente se descubrieron accesos irregulares en el entorno de producción de AWS a través de credenciales federadas.",
  questions: [
    {
      id: "q1",
      type: "multiple-choice",
      text: "¿Qué tipo de vulnerabilidad en Okta podría permitir a un atacante acceder indebidamente a AWS con credenciales federadas?",
      options: [
        "Phishing de credenciales mediante página falsa de Okta",
        "Reutilización de tokens de sesión (session replay) en Okta",
        "Inyección SQL en la base de datos de usuarios de Okta",
        "Desbordamiento de búfer en el agente de Okta",
      ],
      correctAnswer: 1,
      explanation: "La reutilización de tokens de sesión es la más relevante; hubo un caso reportado donde tokens JWT de Okta no expirados se reutilizaron para acceder a AWS.",
    },
  ],
  status: "preview",
}

export function ChallengeDetail({ challengeId }: ChallengeDetailProps) {
  const [challenge, setChallenge] = useState<ChallengeData | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editedChallenge, setEditedChallenge] = useState<ChallengeData | null>(null)

  useEffect(() => {
    // TODO: Fetch challenge from API
    setChallenge(MOCK_CHALLENGE)
    setEditedChallenge(MOCK_CHALLENGE)
  }, [challengeId])

  const handleSave = () => {
    // TODO: Save to API
    setChallenge(editedChallenge)
    setIsEditing(false)
  }

  const handleCancel = () => {
    setEditedChallenge(challenge)
    setIsEditing(false)
  }

  if (!challenge) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading challenge...</p>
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
                <Button onClick={handleSave}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setIsEditing(true)}>
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit
                </Button>
                <Button variant="outline">
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
                <Link href={`/game/lobby/${challenge.id}`}>
                  <Button>
                    <Play className="w-4 h-4 mr-2" />
                    Play
                  </Button>
                </Link>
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
                  {question.options.map((option, optIndex) => (
                    <div
                      key={optIndex}
                      className={`p-3 rounded-lg border ${
                        optIndex === question.correctAnswer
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
                  ))}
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
