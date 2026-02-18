"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Search, Play, Edit2, Share2, Trash2, MoreVertical, Loader2 } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import type { Challenge } from "@/types/challenge"
import type { ApiResponse } from "@/types/api"

export function ChallengesLibrary() {
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const router = useRouter()

  useEffect(() => {
    fetchChallenges()
  }, [])

  const fetchChallenges = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/challenges')

      if (!response.ok) {
        throw new Error(`Failed to fetch challenges: ${response.statusText}`)
      }

      const data: ApiResponse<{ challenges: Challenge[]; total: number; limit: number; offset: number }> = await response.json()

      if (data.success && data.data) {
        setChallenges(data.data.challenges || [])
      } else {
        throw new Error(data.success === false ? data.error.message : 'Failed to fetch challenges')
      }
    } catch (error) {
      console.error('Error fetching challenges:', error)
      toast.error('Failed to load challenges', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (challengeId: string) => {
    if (!confirm('Are you sure you want to delete this challenge? This action cannot be undone.')) {
      return
    }

    try {
      setDeletingId(challengeId)
      const response = await fetch(`/api/challenges/${challengeId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData: ApiResponse<null> = await response.json()
        throw new Error(errorData.success === false ? errorData.error.message : 'Failed to delete challenge')
      }

      toast.success('Challenge deleted successfully')
      // Refresh the list
      fetchChallenges()
    } catch (error) {
      console.error('Error deleting challenge:', error)
      toast.error('Failed to delete challenge', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      })
    } finally {
      setDeletingId(null)
    }
  }

  const filteredChallenges = useMemo(() => {
    if (!searchQuery.trim()) return challenges

    const query = searchQuery.toLowerCase()
    return challenges.filter((challenge) =>
      challenge.title.toLowerCase().includes(query) ||
      challenge.scenario.toLowerCase().includes(query)
    )
  }, [challenges, searchQuery])

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading challenges...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-semibold font-mono">My Challenges</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage and organize your cybersecurity challenges
          </p>
        </div>
        <Link href="/create-challenge">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Create Challenge
          </Button>
        </Link>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search challenges..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Challenges Grid */}
      {filteredChallenges.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredChallenges.map((challenge) => (
            <ChallengeCard
              key={challenge.id}
              challenge={challenge}
              onDelete={handleDelete}
              isDeleting={deletingId === challenge.id}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <p className="text-muted-foreground mb-4">
            {searchQuery
              ? "No challenges found matching your search"
              : "You haven't created any challenges yet"}
          </p>
          {!searchQuery && (
            <Link href="/create-challenge">
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Challenge
              </Button>
            </Link>
          )}
        </div>
      )}
    </div>
  )
}

interface ChallengeCardProps {
  challenge: Challenge
  onDelete: (id: string) => void
  isDeleting?: boolean
}

function ChallengeCard({ challenge, onDelete, isDeleting = false }: ChallengeCardProps) {
  const router = useRouter()
  const questionCount = challenge.questions?.length || 0
  const createdAt = new Date(challenge.createdAt)

  return (
    <Card className="hover:border-accent/25 transition-colors">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <Link href={`/challenges/${challenge.id}`}>
              <CardTitle className="text-lg font-mono hover:text-accent transition-colors cursor-pointer">
                {challenge.title}
              </CardTitle>
            </Link>
            <CardDescription className="mt-1 line-clamp-2">
              {challenge.scenario}
            </CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => router.push(`/challenges/${challenge.id}`)}>
                <Edit2 className="w-4 h-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={async () => {
                const url = `${window.location.origin}/challenges/${challenge.id}`
                try {
                  await navigator.clipboard.writeText(url)
                  toast.success('Link copied to clipboard')
                } catch (error) {
                  // Fallback for browsers that don't support clipboard API
                  const input = document.createElement('input')
                  input.value = url
                  input.style.position = 'fixed'
                  input.style.opacity = '0'
                  document.body.appendChild(input)
                  input.select()
                  try {
                    document.execCommand('copy')
                    toast.success('Link copied to clipboard')
                  } catch (fallbackError) {
                    toast.error('Failed to copy link', {
                      description: 'Please copy the URL manually'
                    })
                  } finally {
                    document.body.removeChild(input)
                  }
                }
              }}>
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => onDelete(challenge.id)}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </>
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {questionCount} question{questionCount !== 1 ? "s" : ""}
            <span className="mx-2">•</span>
            {createdAt.toLocaleDateString()}
          </div>
          <Link href={`/game/lobby/${challenge.id}`}>
            <Button size="sm">
              <Play className="w-4 h-4 mr-2" />
              Play
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
