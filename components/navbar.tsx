"use client"

import type React from "react"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Menu, X } from "lucide-react"
import { useAuth } from "@/lib/contexts/auth-context"
import { NavbarUserMenu } from "@/components/navbar-user-menu"

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const { user, loading } = useAuth()

  const handleSmoothScroll = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault()
    const targetId = href.replace("#", "")
    const element = document.getElementById(targetId)
    if (element) {
      element.scrollIntoView({
        behavior: "smooth",
        block: "start",
      })
    }
    setIsOpen(false)
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            
            <span className="text-lg font-semibold tracking-tight font-mono">Cyb3rChallenge</span>
          </Link>
          <nav className="hidden items-center gap-6 md:flex">
            {user ? (
              <>
                <Link
                  href="/challenges"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  Challenges
                </Link>
                <Link
                  href="/create-challenge"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  Create
                </Link>
              </>
            ) : (
              <>
                <a
                  href="#problems"
                  onClick={(e) => handleSmoothScroll(e, "#problems")}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
                >
                  Problems
                </a>
                <a
                  href="#solution"
                  onClick={(e) => handleSmoothScroll(e, "#solution")}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
                >
                  Solution
                </a>
                <a
                  href="#how-it-works"
                  onClick={(e) => handleSmoothScroll(e, "#how-it-works")}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
                >
                  How It Works
                </a>
                <Link href="/news" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                  Threat Feed
                </Link>
                <a
                  href="#features"
                  onClick={(e) => handleSmoothScroll(e, "#features")}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
                >
                  Features
                </a>
                <a
                  href="#pricing"
                  onClick={(e) => handleSmoothScroll(e, "#pricing")}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
                >
                  Pricing
                </a>
                <a
                  href="#enterprise"
                  onClick={(e) => handleSmoothScroll(e, "#enterprise")}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
                >
                  Enterprise
                </a>
              </>
            )}
          </nav>
        </div>
        <div className="hidden items-center gap-4 md:flex">
          {loading ? (
            <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
          ) : user ? (
            <NavbarUserMenu />
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/signup">Get Started</Link>
              </Button>
            </>
          )}
        </div>
        <button className="md:hidden" onClick={() => setIsOpen(!isOpen)} aria-label="Toggle menu">
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {isOpen && (
        <div className="border-t border-border/40 bg-background md:hidden">
          <nav className="flex flex-col gap-4 px-4 py-6">
            {!user && (
              <>
                <a
                  href="#problems"
                  onClick={(e) => handleSmoothScroll(e, "#problems")}
                  className="text-sm text-muted-foreground cursor-pointer"
                >
                  Problems
                </a>
                <a
                  href="#solution"
                  onClick={(e) => handleSmoothScroll(e, "#solution")}
                  className="text-sm text-muted-foreground cursor-pointer"
                >
                  Solution
                </a>
                <a
                  href="#how-it-works"
                  onClick={(e) => handleSmoothScroll(e, "#how-it-works")}
                  className="text-sm text-muted-foreground cursor-pointer"
                >
                  How It Works
                </a>
                <Link
                  href="/news"
                  className="text-sm text-muted-foreground cursor-pointer"
                  onClick={() => setIsOpen(false)}
                >
                  Threat Feed
                </Link>
                <a
                  href="#features"
                  onClick={(e) => handleSmoothScroll(e, "#features")}
                  className="text-sm text-muted-foreground cursor-pointer"
                >
                  Features
                </a>
                <a
                  href="#pricing"
                  onClick={(e) => handleSmoothScroll(e, "#pricing")}
                  className="text-sm text-muted-foreground cursor-pointer"
                >
                  Pricing
                </a>
                <a
                  href="#enterprise"
                  onClick={(e) => handleSmoothScroll(e, "#enterprise")}
                  className="text-sm text-muted-foreground cursor-pointer"
                >
                  Enterprise
                </a>
              </>
            )}
            <div className="flex flex-col gap-2 pt-4">
              {loading ? (
                <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
              ) : user ? (
                <>
                  <Link
                    href="/challenges"
                    className="text-sm text-muted-foreground py-1"
                    onClick={() => setIsOpen(false)}
                  >
                    Challenges
                  </Link>
                  <Link
                    href="/create-challenge"
                    className="text-sm text-muted-foreground py-1"
                    onClick={() => setIsOpen(false)}
                  >
                    Create
                  </Link>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/profile">Profile</Link>
                  </Button>
                  <form action="/auth/signout" method="POST">
                    <Button type="submit" variant="ghost" size="sm" className="w-full justify-start">
                      Log out
                    </Button>
                  </form>
                </>
              ) : (
                <>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/login">Sign in</Link>
                  </Button>
                  <Button size="sm" asChild>
                    <Link href="/signup">Get Started</Link>
                  </Button>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
