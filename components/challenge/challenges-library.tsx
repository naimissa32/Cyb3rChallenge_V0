"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Search, Play, Edit2, Share2, Trash2, MoreVertical } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import Link from "next/link"

// Mock data - replace with actual API call
const MOCK_CHALLENGES = [
  {
    id: "1",
    title: "AWS IAM Privilege Escalation",
    description: "Challenge sobre vulnerabilidades IAM en AWS y Okta",
    questionCount: 5,
    createdAt: new Date("2024-01-15"),
  },
  {
    id: "2",
    title: "Kubernetes Security",
    description: "Desafío de configuración y seguridad en Kubernetes",
    questionCount: 4,
    createdAt: new Date("2024-01-10"),
  },
]

export function ChallengesLibrary() {
  const [challenges] = useState(MOCK_CHALLENGES)
  const [searchQuery, setSearchQuery] = useState("")

  const filteredChallenges = challenges.filter((challenge) =>
    challenge.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    challenge.description.toLowerCase().includes(searchQuery.toLowerCase())
  )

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
            <ChallengeCard key={challenge.id} challenge={challenge} />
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
  challenge: {
    id: string
    title: string
    description: string
    questionCount: number
    createdAt: Date
  }
}

function ChallengeCard({ challenge }: ChallengeCardProps) {
  return (
    <Card className="hover:border-accent/25 transition-colors">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg font-mono">{challenge.title}</CardTitle>
            <CardDescription className="mt-1">{challenge.description}</CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <Edit2 className="w-4 h-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </DropdownMenuItem>
              <DropdownMenuItem className="text-destructive">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {challenge.questionCount} question{challenge.questionCount !== 1 ? "s" : ""}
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
