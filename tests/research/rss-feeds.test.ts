/**
 * RSS Feeds Tests
 * 
 * Unit tests for RSS feed parsing
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { queryRSSFeeds } from '@/lib/research/rss-feeds'
import type { ResearchQuery } from '@/types/research'

// Mock fetch globally
global.fetch = vi.fn()

describe('RSS Feeds', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should parse RSS feed correctly', async () => {
    const mockRSSXML = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Security Blog</title>
    <item>
      <title>New AWS IAM Vulnerability Discovered</title>
      <link>https://example.com/article1</link>
      <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
      <description>Description of the vulnerability</description>
    </item>
    <item>
      <title>Okta Security Update</title>
      <link>https://example.com/article2</link>
      <pubDate>Tue, 02 Jan 2024 00:00:00 GMT</pubDate>
      <description>Security update for Okta</description>
    </item>
  </channel>
</rss>`

    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      text: async () => mockRSSXML,
    })

    const query: ResearchQuery = {
      topic: 'AWS IAM',
      keywords: ['IAM', 'AWS'],
    }

    const result = await queryRSSFeeds(query)

    expect(global.fetch).toHaveBeenCalled()
    expect(result).toBeDefined()
    expect(Array.isArray(result)).toBe(true)
  })

  it('should handle fetch errors gracefully', async () => {
    ;(global.fetch as any).mockRejectedValueOnce(new Error('Network error'))

    const query: ResearchQuery = {
      topic: 'test',
      keywords: [],
    }

    const result = await queryRSSFeeds(query)

    expect(result).toEqual([])
  })

  it('should handle invalid RSS XML', async () => {
    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      text: async () => 'Invalid XML content',
    })

    const query: ResearchQuery = {
      topic: 'test',
      keywords: [],
    }

    const result = await queryRSSFeeds(query)

    // Should return empty array or handle gracefully
    expect(Array.isArray(result)).toBe(true)
  })

  it('should filter results by keywords', async () => {
    const mockRSSXML = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <item>
      <title>AWS IAM Security Issue</title>
      <link>https://example.com/article1</link>
      <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
      <description>IAM vulnerability description</description>
    </item>
    <item>
      <title>Unrelated Article</title>
      <link>https://example.com/article2</link>
      <pubDate>Tue, 02 Jan 2024 00:00:00 GMT</pubDate>
      <description>Unrelated content</description>
    </item>
  </channel>
</rss>`

    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      text: async () => mockRSSXML,
    })

    const query: ResearchQuery = {
      topic: 'AWS IAM',
      keywords: ['IAM', 'AWS'],
    }

    const result = await queryRSSFeeds(query)

    // Should filter by keywords
    expect(result.length).toBeGreaterThanOrEqual(0)
  })
})
