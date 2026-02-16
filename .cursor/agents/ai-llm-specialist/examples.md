# AI/LLM Specialist - Invocation Examples

## Example 1: Generate Challenge with Research Data

```
@ai-llm-specialist Generate a challenge using the research data provided.

Context:
- Research completed: 15 CVEs found about AWS IAM
- User requirements: 5 questions, focus on vulnerabilities, senior level
- Research data: ValidatedInformation object with CVEs and techniques

Requirements:
- Generate realistic scenario about AWS IAM compromise
- Create 5 questions (3 MCQ, 2 open-ended)
- Include explanations with references to sources
- Use research data to ensure accuracy

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase 4, Step 4.2
```

## Example 2: Optimize Prompt for Token Efficiency

```
@ai-llm-specialist Optimize the challenge generation prompt for token efficiency.

Current prompt: [show current prompt]
Issue: Using too many tokens, costs are high

Requirements:
- Reduce token usage by 30% without losing quality
- Maintain accuracy and relevance
- Keep all essential information

Reference: LLM_COST_ANALYSIS.md
```

## Example 3: Handle LLM Error

```
@ai-llm-specialist Fix LLM generation error:

Error: Anthropic API returned 429 (rate limit exceeded)
Context: Generating challenge for session abc123
Expected: Challenge should be generated successfully

Please:
1. Identify root cause (rate limit hit)
2. Implement fallback to OpenAI
3. Add retry logic with exponential backoff
4. Test that fallback works
```

## Example 4: Improve Prompt Quality

```
@ai-llm-specialist Improve the challenge generation prompt to produce more accurate technical content.

Current issues:
- Generated commands sometimes have syntax errors
- Explanations are too generic
- Questions don't always match the scenario

Requirements:
- Add few-shot examples of correct challenges
- Include validation steps in prompt
- Request LLM to verify technical accuracy

Reference: CHALLENGE_GENERATION_STRATEGY.md
```
