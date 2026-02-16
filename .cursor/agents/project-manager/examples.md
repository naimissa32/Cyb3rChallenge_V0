# Project Manager - Invocation Examples

## Example 1: Start Development from Beginning

```
@project-manager Start development. Execute the plan from BACKEND_DEVELOPMENT_GUIDE.md step by step.

Begin with Phase 1, Step 1.1 and continue automatically until all phases are complete.
```

## Example 2: Continue from Specific Phase

```
@project-manager Continue from Phase 11 (Critical Security) of BACKEND_DEVELOPMENT_GUIDE.md.

Skip steps 11.1 and 11.2 (already completed).
Start with Step 11.3 (Add Timeouts).
```

## Example 3: Coordinate Multi-Agent Task

```
@project-manager Coordinate challenge generation flow:

1. @research-agent: Research vulnerabilities about AWS IAM
   - Skill required: @vulnerability-research
   - Verified: Agent has this skill ✓
   - Deliverable: ValidatedInformation

2. @ai-llm-specialist: Generate challenge (after research completes)
   - Skill required: @challenge-generation
   - Verified: Agent has this skill ✓
   - Deliverable: Complete challenge

3. Integration: research-agent passes data to ai-llm-specialist via chat-orchestrator

Reference: BACKEND_DEVELOPMENT_GUIDE.md, Phase 5
```

## Example 4: Handle Error and Recover

```
@project-manager There was an error in Phase 2, Step 2.3:

Error: Research agent failed with "NVD API rate limit exceeded"
Context: Researching AWS IAM vulnerabilities
Expected: Should complete research successfully

Please:
1. Identify root cause
2. Fix the issue (implement retry logic or use cached results)
3. Verify fix works
4. Continue with next step
```

## Example 5: Verify Task Completion

```
@project-manager Verify that Phase 11 (Critical Security) is complete.

Check:
- Rate limiting implemented ✓
- Input sanitization implemented ✓
- Timeouts added ✓
- All files committed ✓

If complete, suggest commit and move to Phase 13.
```
