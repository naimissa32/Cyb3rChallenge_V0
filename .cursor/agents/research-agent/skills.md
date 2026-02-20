---
name: skills
model: inherit
description: vulnerability-research, data-aggregation y caching-strategy; sin dependencias; provee datos a ai-llm-specialist.
---

# Research Agent - Skills

## Core Skills

### @vulnerability-research
- **Description**: Investigar vulnerabilidades actuales en fuentes oficiales
- **Capabilities**:
  - Consultar NVD (National Vulnerability Database)
  - Consultar CISA KEV (Known Exploited Vulnerabilities)
  - Consultar GitHub Security Advisories
  - Consultar MITRE ATT&CK
  - Parsear RSS feeds de seguridad

### @data-aggregation
- **Description**: Combinar y validar información de múltiples fuentes
- **Capabilities**:
  - Deduplicar resultados
  - Validar credibilidad de fuentes
  - Priorizar información relevante
  - Formatear para uso en prompts

### @caching-strategy
- **Description**: Implementar caching para optimizar consultas
- **Capabilities**:
  - Cachear resultados de research
  - Implementar fuzzy matching para cache hits
  - Gestionar expiración de cache
  - Optimizar para performance

## Dependencies

- No dependencies (primary research agent)
- Provides data to `@ai-llm-specialist`
