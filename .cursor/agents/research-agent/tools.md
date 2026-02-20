---
name: tools
model: inherit
description: NVD, CISA KEV, GitHub Advisories, MITRE ATT&CK APIs y parser RSS; lib/research/*, cache; NVD_API_KEY opcional.
---

# Research Agent - Tools

## Primary Tools

- **NVD API**: `https://services.nvd.nist.gov/rest/json/cves/2.0`
- **CISA KEV API**: `https://www.cisa.gov/known-exploited-vulnerabilities-catalog`
- **GitHub Advisories API**: `https://api.github.com/advisories`
- **MITRE ATT&CK API**: `https://attack.mitre.org/api`
- **RSS Feed Parser**: Custom parser for security feeds

## Code Locations

- `lib/research/research-agent.ts` - Main research service
- `lib/research/nvd-api.ts` - NVD API client
- `lib/research/cisa-kev.ts` - CISA KEV API client
- `lib/research/github-advisories.ts` - GitHub Advisories client
- `lib/research/mitre-attack.ts` - MITRE ATT&CK client
- `lib/research/rss-feeds.ts` - RSS feed parser

## Environment Variables

- `NVD_API_KEY` (optional) - For higher rate limits

## Utilities

- `lib/utils/timeout.ts` - Timeout helpers (10s for APIs)
- `lib/utils/logger.ts` - Structured logging
- `lib/research/cache.ts` - Research result caching
