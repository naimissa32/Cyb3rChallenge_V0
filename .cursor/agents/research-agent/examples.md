# Research Agent - Invocation Examples

## Example 1: Research Vulnerabilities for Challenge

```
@research-agent Research vulnerabilities for challenge generation.

Query:
- Topic: AWS IAM and Okta integration
- Services: ["AWS", "Okta"]
- Keywords: ["IAM", "SSO", "federation", "OIDC"]
- Time range: Last 12 months

Requirements:
- Find at least 5 relevant CVEs
- Include CISA KEV entries if available
- Get recent GitHub advisories
- Find MITRE ATT&CK techniques
- Parse RSS feeds for recent incidents

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase 2, Step 2.1
```

## Example 2: Research with Specific Focus

```
@research-agent Research vulnerabilities with specific focus.

Query:
- Topic: Kubernetes security
- Focus: RBAC misconfigurations
- Services: ["Kubernetes", "K8s"]
- Keywords: ["RBAC", "service account", "pod security"]

Requirements:
- Prioritize CVEs with high CVSS scores
- Include real-world attack examples
- Find remediation guides
- Get OWASP Kubernetes security guidelines

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase 2
```

## Example 3: Handle Research Error

```
@research-agent Fix research error:

Error: NVD API returned 429 (rate limit exceeded)
Context: Researching AWS IAM vulnerabilities
Expected: Should get CVE data successfully

Please:
1. Identify root cause (rate limit)
2. Implement retry with exponential backoff
3. Add fallback to cached results if available
4. Test that error handling works
```
