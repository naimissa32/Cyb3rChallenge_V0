# CYB3RCHALLENGE — Business Plan V1

> Documento vivo. Números calculados desde el código real del producto.
> Última actualización: 2026-04-09

---

## 1. RESUMEN EJECUTIVO

**CyB3rChallenge** automatiza y gamifica tabletop exercises de incident response
usando IA generativa. Elimina la necesidad de facilitador humano, laboratorios
complejos y preparación manual.

**Modelo**: SaaS B2B2C con motion PLG (Product-Led Growth)
- El analista entra gratis, juega, mejora
- El CISO ve resultados y compra para el equipo
- El equipo se expande dentro de la organización

**Mercado inmediato**: LATAM (Argentina → Brasil → México)
**Mercado futuro**: Global (US/EU)

---

## 2. EL PROBLEMA (con números)

| Dato | Fuente |
|------|--------|
| 4.8M profesionales faltantes en ciberseguridad | ISC2 2024 |
| 500-600K gap solo en LATAM | ISC2 2024 |
| 70% sigue con comportamientos riesgosos post-training | KnowBe4 |
| 25-30% rotación anual en roles de SOC | industria |
| 3-6 meses para llenar un puesto de security | industria |

**El training actual no funciona porque:**
1. Tabletop exercises funcionan pero cuestan $5K-15K por sesión y necesitan facilitador
2. Los labs técnicos (HTB, THM) entrenan hacking, no respuesta a incidentes
3. Los cursos online tienen <10% completion rate
4. Nada está en español/portugués de forma nativa

---

## 3. NUESTRA SOLUCIÓN

Challenges de incident response generados por IA en tiempo real, basados en
CVEs y amenazas reales, jugables desde el browser en 8-15 minutos.

**Qué ya tenemos funcionando (Phase 4):**
- Generación dinámica de escenarios con research de CVEs reales
- Gameplay interactivo: grafo de ataque, terminal simulada, Security Lead chat
- Debrief con skill profiling (5 dimensiones) y decision timeline
- Feed de threat intel con generación desde noticias
- Dashboard personal del analista

**Qué falta para V1 comercial:**
- Dashboard del CISO (Security Posture Report)
- Modelo de organizaciones y roles
- Onboarding personalizado
- Pagos

---

## 4. MERCADO

### 4.1 TAM/SAM/SOM

| Nivel | Descripción | Tamaño |
|-------|-------------|--------|
| **TAM** | Cybersecurity training global | $16-18B (2024), CAGR 15% |
| **SAM** | Training gamificado + simulación (segmento) | $1.5-2.5B |
| **SOM año 1** | LATAM, empresas medianas, equipos de SOC | ~$50-80M addressable |
| **SOM captura año 1** | 50-100 empresas pagando | $180K-$500K ARR |

### 4.2 Competidores directos

| Competidor | Precio individual | Precio enterprise | Debilidad principal |
|------------|-------------------|-------------------|---------------------|
| Hack The Box | $14-18/mes | $50-100/usuario/mes | Entrena hacking, no IR |
| TryHackMe | $10-14/mes | $55-120/usuario/mes | Labs técnicos, no simulación |
| Immersive Labs | Solo enterprise | $150-300/usuario/año | Caro, no LATAM |
| RangeForce | Solo enterprise | $100-250/usuario/año | Requiere infraestructura |
| Cybrary | $49/mes | $60-100/usuario/año | Cursos pasivos, no gamificado |

**En LATAM: no hay competidor directo en IR gamificado.**

### 4.3 Nuestra ventaja competitiva

1. **Precio LATAM**: 60-80% más barato que alternativas globales
2. **Sin infraestructura**: cero VMs, cero labs, solo browser
3. **Español nativo**: no es traducción, es producto pensado en español
4. **Contenido infinito**: IA genera challenges nuevos cada vez, no es catálogo fijo
5. **Time-to-value**: 5 minutos entre registro y primer challenge
6. **CISO dashboard**: el diferenciador B2B que nadie en el rango de precio ofrece

---

## 5. ESTRUCTURA DE COSTOS (calculada desde el código)

### 5.1 Costo por challenge — desglose real

Basado en el análisis del pipeline actual (`scenario-generator.ts`, `tavily-client.ts`,
`anthropic-client.ts`):

#### Escenario A: Haiku como generador primario (actual)

| Componente | Tokens | Costo |
|------------|--------|-------|
| Tavily search ×2 (basic tier) | N/A | $0.008 |
| Claude Haiku input (~9K tokens) | 9K × $0.80/1M | $0.0072 |
| Claude Haiku output (~10K tokens) | 10K × $4.00/1M | $0.040 |
| Retry con Sonnet (30% de las veces) | ~22K tokens | $0.213 × 0.30 = $0.064 |
| **Subtotal por escenario** | | **$0.119** |

#### Escenario B: Sonnet como generador primario (propuesto en el plan)

| Componente | Tokens | Costo |
|------------|--------|-------|
| Tavily search ×2 | N/A | $0.008 |
| Claude Sonnet input (~9K tokens) | 9K × $3.00/1M | $0.027 |
| Claude Sonnet output (~10K tokens) | 10K × $15.00/1M | $0.150 |
| Sin retry necesario (~5% falla) | | $0.010 |
| **Subtotal por escenario** | | **$0.195** |

#### Escenario C: Haiku + Validador semántico (mi recomendación)

| Componente | Tokens | Costo |
|------------|--------|-------|
| Tavily search ×3 (con mitigaciones) | N/A | $0.012 |
| Claude Haiku generación | ~19K tokens | $0.047 |
| Claude Haiku validación | ~8K tokens | $0.026 |
| Retry con Sonnet (20% post-validación) | | $0.213 × 0.20 = $0.043 |
| **Subtotal por escenario** | | **$0.128** |

### 5.2 Comparación de escenarios

| Escenario | Costo/challenge | Calidad estimada | Margin a $9/mes (25 ch) |
|-----------|----------------|------------------|-------------------------|
| A: Haiku solo | $0.119 | Media (30% retry) | **67%** ($5.98 variable) |
| B: Sonnet solo | $0.195 | Alta (5% retry) | **46%** ($4.88 variable) |
| C: Haiku + validador | $0.128 | Alta (20% retry) | **64%** ($5.80 variable) |

**Recomendación: Escenario C** — calidad comparable a Sonnet por 35% menos costo.
Si calidad no alcanza, escalar a Sonnet solo en generación (Escenario B) es el fallback.

### 5.3 Infraestructura fija mensual

| Servicio | Tier | Costo/mes | Escala hasta |
|----------|------|-----------|--------------|
| Supabase | Pro | $25 | ~10K usuarios activos |
| Vercel | Pro | $20 | ~100K requests/día |
| Tavily | Basic (10K búsquedas) | $40 | ~5K challenges/mes |
| Dominio + DNS | - | $2 | - |
| **Total infraestructura** | | **$87/mes** | |

### 5.4 Cuándo escalar infraestructura

| Hito | Trigger | Upgrade | Costo nuevo |
|------|---------|---------|-------------|
| 200 usuarios activos | Tavily agotado | Tavily Growth | +$110/mes |
| 500 usuarios activos | Supabase límites | Supabase Team | +$574/mes |
| 1000 usuarios activos | Vercel bandwidth | Vercel Enterprise | Custom |

---

## 6. MODELO DE PRICING

### 6.1 Principio: pricing LATAM realista

Referencia: el salario mensual de un analista SOC en Argentina es ~$800-1,500 USD.
Un budget de training de $9-29/mes es razonable. Para empresas, $49-99/usuario/mes
está dentro del rango de herramientas de seguridad.

### 6.2 Tiers

```
┌─────────────────────────────────────────────────────────────────────┐
│                         PRICING V1                                  │
├──────────┬────────────┬─────────────┬──────────────┬───────────────┤
│          │   FREE     │    PRO      │    TEAM      │  ENTERPRISE   │
│          │   $0       │   $9/mes    │  $29/seat/mes│  Custom       │
├──────────┼────────────┼─────────────┼──────────────┼───────────────┤
│ Challenges│ 3/día     │ 20/día      │ 50/día/team  │ Ilimitado     │
│ Historial│ Últimos 5  │ Completo    │ Completo     │ Completo      │
│ Debrief  │ Básico     │ Completo    │ Completo     │ Completo      │
│ Skill    │ -          │ ✓           │ ✓            │ ✓             │
│ Profile  │            │             │              │               │
│ CISO     │ -          │ -           │ ✓            │ ✓             │
│ Dashboard│            │             │              │               │
│ Posture  │ -          │ -           │ ✓            │ ✓             │
│ Report   │            │             │              │               │
│ Intel Hub│ Solo feed  │ Feed +      │ Feed +       │ Full +        │
│          │            │ Generate    │ Generate +   │ API +         │
│          │            │             │ Slack        │ Integrations  │
│ Soporte  │ Community  │ Email       │ Priority     │ Dedicated     │
│ Analistas│ 1          │ 1           │ Hasta 20     │ Ilimitado     │
│ Export   │ -          │ PNG         │ PNG + PDF    │ PNG + PDF +   │
│          │            │             │              │ API           │
└──────────┴────────────┴─────────────┴──────────────┴───────────────┘
```

### 6.3 Por qué esta estructura

**Free → Pro** (conversión individual):
El analista juega gratis, ve que el debrief básico no tiene Skill Profile ni
recomendaciones completas. $9/mes es lo que cuesta un café por semana en BA.
La barrera es baja.

**Pro → Team** (expansión B2B):
El analista muestra resultados a su jefe. El CISO quiere ver el dashboard
del equipo y el Security Posture Report. Necesita Team a $29/seat.
Esto es el motion PLG: el usuario trae a la empresa.

**Team → Enterprise**:
Empresas con >20 analistas, necesidades de compliance, SSO, integraciones.
Pricing custom basado en seats y features.

### 6.4 Pricing global (futuro, no V1)

| Tier | LATAM | Global | Multiplicador |
|------|-------|--------|---------------|
| Pro | $9 | $19 | 2.1x |
| Team | $29/seat | $59/seat | 2.0x |
| Enterprise | Custom | Custom | 1.5-2x |

---

## 7. UNIT ECONOMICS

### 7.1 Por tier — usuario promedio

**Assumptions:**
- Free user: 10-15 challenges/mes (engagement real, no máximo permitido)
- Pro user: 20-30 challenges/mes
- Team user: 15-20 challenges/mes/analista (asignados por CISO)
- Costo por challenge: $0.128 (Escenario C)
- Churn mensual: Free N/A, Pro 8%, Team 4%

| Métrica | Free | Pro ($9) | Team ($29/seat) |
|---------|------|----------|-----------------|
| Challenges/mes | 12 | 25 | 17/analista |
| Costo variable/mes | $1.54 | $3.20 | $2.18/analista |
| Infra asignada/mes | $0.50 | $0.80 | $0.60/analista |
| **Costo total/mes** | **$2.04** | **$4.00** | **$2.78/analista** |
| Revenue/mes | $0 | $9.00 | $29.00/seat |
| **Gross margin** | **-$2.04** | **$5.00 (56%)** | **$26.22 (90%)** |
| Monthly churn | - | 8% | 4% |
| Avg lifetime | - | 12.5 meses | 25 meses |
| **LTV** | **-$25.50** | **$62.50** | **$655.50/seat** |

### 7.2 La math del free tier

Cada usuario free cuesta ~$2.04/mes. Para que el modelo funcione:
- Necesitás que **>4% de free users conviertan a Pro** para que los free se paguen
- O que **>0.3% de free users generen un deal Team** (1 analista trae 10 seats)

Benchmark de la industria: HTB/THM convierten ~3-4% free-to-paid.
Con el hook del Skill Profile bloqueado en free, apuntamos a **5%**.

**Límite de free users sostenibles:**
- Si tenés 1,000 free users = $2,040/mes de costo
- Necesitás ~50 Pro ($450) + ~2 Team deals de 10 seats ($580) = $1,030
- Déficit: ~$1,000/mes → cubierto por el LTV a largo plazo de Team conversions

**Regla de negocio: máximo 20:1 ratio free:paid**
Si el ratio supera 20:1, hay que reducir el free tier (ej: 2/día, historial últimos 3).

### 7.3 Costo de adquisición (CAC) estimado

| Canal | CAC estimado | Conversión a paid | Payback |
|-------|-------------|-------------------|---------|
| Orgánico (LinkedIn, comunidades) | $5-15 | 5-8% | 1-2 meses |
| Content marketing (blog, YouTube) | $20-40 | 3-5% | 3-5 meses |
| Referral (analista → CISO) | $0 (PLG) | 15-25% | Inmediato |
| Outbound B2B (CISO directo) | $500-1,500 | 10-20% | 6-12 meses |

**El canal más importante es PLG**: el analista juega gratis, mejora, muestra
resultados al CISO, el CISO compra Team. CAC efectivo: ~$0 para el deal B2B.

### 7.4 LTV:CAC por canal

| Segmento | LTV | CAC | Ratio | Veredicto |
|----------|-----|-----|-------|-----------|
| Pro (orgánico) | $62.50 | $10 | 6.3:1 | Excelente |
| Pro (content) | $62.50 | $30 | 2.1:1 | Marginal |
| Team (PLG) | $6,555* | $0-50 | >100:1 | El sweet spot |
| Team (outbound) | $6,555* | $1,000 | 6.6:1 | Viable |

*Team LTV = $655.50/seat × 10 seats promedio

---

## 8. PROYECCIÓN FINANCIERA — AÑO 1

### 8.1 Escenario conservador

**Assumptions:**
- Lanzamiento mes 3 (post-desarrollo V1)
- Crecimiento orgánico + 2 CISO outreach/semana
- Conversión free→pro: 4%, pro→team: 2%/mes
- Team deal promedio: 8 seats

| Mes | Free users | Pro | Team deals | Team seats | MRR |
|-----|-----------|-----|------------|------------|-----|
| 3 | 50 | 2 | 0 | 0 | $18 |
| 4 | 120 | 5 | 0 | 0 | $45 |
| 5 | 200 | 10 | 1 | 8 | $322 |
| 6 | 350 | 18 | 2 | 16 | $626 |
| 7 | 500 | 28 | 3 | 24 | $948 |
| 8 | 700 | 40 | 4 | 32 | $1,288 |
| 9 | 900 | 55 | 6 | 48 | $1,887 |
| 10 | 1,100 | 72 | 8 | 64 | $2,504 |
| 11 | 1,300 | 90 | 10 | 80 | $3,130 |
| 12 | 1,500 | 110 | 13 | 104 | $4,006 |

**ARR al mes 12: ~$48K**
**Total revenue año 1: ~$15K** (considerando ramp-up)

### 8.2 Escenario optimista

Si el PLG motion funciona bien (1 de cada 10 Pro users trae un Team deal):

| Mes | Free users | Pro | Team deals | Team seats | MRR |
|-----|-----------|-----|------------|------------|-----|
| 6 | 500 | 25 | 3 | 24 | $921 |
| 9 | 1,500 | 80 | 12 | 96 | $3,504 |
| 12 | 3,000 | 160 | 30 | 240 | $8,400 |

**ARR al mes 12: ~$100K**

### 8.3 Estructura de costos mensual — mes 12 (conservador)

| Categoría | Costo/mes | % |
|-----------|-----------|---|
| **APIs (LLM + Tavily)** | |
| - Free users (1,500 × 12 ch × $0.128) | $2,304 | |
| - Pro users (110 × 25 ch × $0.128) | $352 | |
| - Team users (104 × 17 ch × $0.128) | $226 | |
| **Subtotal APIs** | **$2,882** | **72%** |
| **Infraestructura** | |
| - Supabase Pro | $25 | |
| - Vercel Pro | $20 | |
| - Tavily Growth | $150 | |
| - Redis (rate limiting) | $10 | |
| - Dominio/DNS | $2 | |
| **Subtotal infra** | **$207** | **5%** |
| **Operaciones** | |
| - Monitoring/logging | $20 | |
| - Email (transaccional) | $10 | |
| **Subtotal ops** | **$30** | **1%** |
| **Marketing** | |
| - Content/ads básico | $500 | |
| **Subtotal marketing** | **$500** | **12%** |
| **Equipo** (asumiendo founders) | $0* | 0% |
| **Payment processing** (5% MRR) | $200 | 5% |
| | | |
| **TOTAL COSTOS** | **$3,819** | |
| **REVENUE (MRR)** | **$4,006** | |
| **RESULTADO** | **+$187** | |

*Founders sin salario hasta Series A o $10K MRR

### 8.4 El problema de los free users

**El 72% del costo son APIs, y el 80% de ese costo son free users.**

Costo API de free users: $2,304/mes
Revenue que generan: $0

Opciones para controlar:
1. **Reducir challenges free**: 3/día → 2/día (reduce costo 33%)
2. **Usar modelo más barato para free**: Haiku sin validador ($0.055/ch vs $0.128)
3. **Limitar features costosas**: free users no generan escenarios completos,
   solo juegan escenarios pre-generados del catálogo
4. **Cachear escenarios populares**: si 50 users juegan el mismo CVE, generar 1 vez

**Recomendación: opción 3 + 4 combinadas**
- Free users juegan escenarios del catálogo (costo marginal: $0)
- Solo Pro+ genera escenarios nuevos con IA
- Escenarios generados por Pro se agregan al catálogo después de validación

Esto cambia la estructura dramáticamente:

| Métrica | Sin optimización | Con catálogo para free |
|---------|-----------------|----------------------|
| Costo API free/mes | $2,304 | ~$100 (solo serving) |
| Costo total/mes | $3,819 | ~$1,615 |
| Breakeven MRR | ~$3,800 | ~$1,600 |
| Mes de breakeven | Mes 10 | Mes 6 |

---

## 9. MODELO DE MONETIZACIÓN — DECISIONES CLAVE

### 9.1 Qué vendemos exactamente

No vendemos "challenges". Vendemos tres cosas diferentes a tres compradores:

| Qué vendemos | A quién | Tier mínimo | Willingness to pay |
|-------------|---------|-------------|-------------------|
| **Mejora personal** de skills de IR | Analista individual | Pro ($9) | Baja-media |
| **Visibilidad** del nivel del equipo | CISO / Security Manager | Team ($29/seat) | Alta |
| **Compliance evidence** de training | Compliance Officer | Enterprise | Muy alta |

**El CISO no compra challenges. Compra la respuesta a "¿mi equipo está preparado?"**

El Security Posture Report y el CISO Dashboard son el producto B2B.
Los challenges son el mecanismo de delivery.

### 9.2 Expansión de revenue por cuenta

```
Mes 1:  Analista se registra gratis, juega 3 challenges
Mes 2:  Compra Pro ($9), quiere Skill Profile completo
Mes 3:  Muestra resultados al CISO
Mes 4:  CISO compra Team para 8 analistas ($232/mes)
Mes 6:  Equipo crece a 15 analistas ($435/mes)
Mes 12: Empresa pide Enterprise con SSO y API ($99/seat × 50 = $4,950/mes)
```

**Net Revenue Retention objetivo: 130%+**
Cada cuenta que se queda genera más revenue por expansión de seats.

### 9.3 Palancas de pricing a futuro (no V1)

1. **Challenge packs temáticos** ($5-15 one-time): "Cloud Security Week", "Ransomware Bootcamp"
2. **Certificados de completion** ($20-50 one-time): validación institucional
3. **API access** ($99-299/mes): empresas que quieren integrar en su LMS
4. **White-label** ($500+/mes): consultoras que quieren ofrecer bajo su marca
5. **Marketplace**: creadores de challenges cobran, nosotros comisionamos 30%

---

## 10. MÉTRICAS DE NEGOCIO — QUÉ MEDIR

### 10.1 North Star Metric

**"Challenges completados por semana"**

Por qué: correlaciona con engagement (retención), uso de APIs (costo),
valor entregado (producto), y expansión (B2B motion).

### 10.2 Métricas operativas

| Métrica | Target mes 6 | Target mes 12 | Alarma |
|---------|-------------|---------------|--------|
| MRR | $600 | $4,000 | <$200 mes 6 |
| Free→Pro conversion | 5% | 5% | <3% |
| Pro→Team conversion | 2%/mes | 3%/mes | <1% |
| Monthly churn Pro | <8% | <6% | >10% |
| Monthly churn Team | <4% | <3% | >6% |
| Challenge completion rate | >70% | >80% | <50% |
| Day 7 return rate | >20% | >30% | <15% |
| NPS | >40 | >50 | <20 |
| API cost per dollar revenue | <$0.80 | <$0.50 | >$1.00 |

### 10.3 La métrica que mata startups: API cost per dollar revenue

```
Si gastás $1 en APIs por cada $1 de revenue → estás subsidiando, no vendiendo.
```

**Target saludable: <$0.50 de API cost por $1 de revenue.**

Hoy (mes 12 conservador): $2,882 API / $4,006 revenue = **$0.72** → marginal.
Con catálogo para free: $578 API / $4,006 revenue = **$0.14** → excelente.

---

## 11. GO-TO-MARKET — LATAM FIRST

### 11.1 Por qué LATAM primero

1. **Sin competidor**: nadie hace IR gamificado en español
2. **Pricing favorable**: $9/mes es accesible, el costo de APIs es en USD para todos
3. **Regulación impulsando**: Chile (Ley Marco), Argentina (proyecto), Brasil (LGPD)
4. **Network del equipo**: Argentina base, expansión natural a BR/MX

### 11.2 Canales de adquisición (orden de prioridad)

**Mes 1-3 (pre-revenue):**
1. LinkedIn personal de founders → compartir challenges públicos
2. Comunidades de ciberseguridad LATAM (Telegram, Discord, Slack)
3. 5-10 CISOs conocidos para beta privada

**Mes 4-6 (primeros clientes):**
1. Blog técnico con challenges basados en CVEs del mes
2. Webinars mensuales: "El CVE del mes en 15 minutos"
3. Partnership con 2-3 universidades/bootcamps (free Team tier)

**Mes 7-12 (escalar):**
1. Referral program: "Invitá a tu equipo, primer mes gratis"
2. Integration con Slack (notificaciones de challenges al canal del SOC)
3. Outbound selectivo a empresas medianas con SOC

### 11.3 Pricing por geografía

| País | Pro | Team | Método de pago |
|------|-----|------|----------------|
| Argentina | $9 USD / ~$8,100 ARS | $29/seat USD | Mercado Pago |
| Brasil | $9 USD / ~R$45 | $29/seat USD | PIX / Stripe |
| México | $9 USD / ~$155 MXN | $29/seat USD | Stripe |
| Chile | $9 USD / ~$8,500 CLP | $29/seat USD | Stripe |
| Global | $19 USD | $59/seat USD | Stripe |

### 11.4 Payment processing

| Procesador | Comisión | Mercado | Implementación |
|------------|----------|---------|----------------|
| Mercado Pago | 3.49% + $0.35 | Argentina | SDK JS, V1 |
| Stripe | 2.9% + $0.30 | Global | Stripe Billing, V1.5 |

Para V1: empezar con Mercado Pago para Argentina + Stripe para el resto.
No implementar los dos desde el día 1. **Mercado Pago primero** porque
el primer mercado es Argentina.

---

## 12. RIESGOS Y MITIGACIONES

### 12.1 Riesgos de negocio

| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|-------------|---------|------------|
| Free users drenan APIs sin convertir | Alta | Alto | Catálogo para free, generación solo Pro+ |
| CISOs no ven valor sin métricas reales | Media | Alto | Security Posture Report desde V1 |
| Churn alto en Pro (training fatigue) | Alta | Medio | Weekly CVE challenges, skill progression visible |
| Competidor grande entra a LATAM | Baja | Alto | Velocidad de ejecución, moat de contenido en español |
| Cambio de pricing de APIs (Anthropic/OpenAI) | Media | Alto | Multi-provider, cacheo agresivo, catálogo |

### 12.2 Riesgos técnicos

| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|-------------|---------|------------|
| Calidad de challenges inconsistente | Media | Alto | Validador semántico + feedback loop |
| Rate limiter in-memory no escala | Alta | Medio | Migrar a Redis antes de lanzamiento |
| Supabase free tier insuficiente | Alta | Bajo | Ya en Pro plan ($25/mes) |
| LLM genera contenido técnicamente incorrecto | Media | Alto | Feedback de usuarios + regeneración automática |

---

## 13. HITOS Y DECISIONES GO/NO-GO

### 13.1 Pre-lanzamiento (meses 1-3)

| Hito | Criterio de éxito | Decisión si NO |
|------|-------------------|----------------|
| 5 CISOs en beta | 3/5 completan al menos 5 challenges | Pivotar UX antes de lanzar |
| Pipeline quality | >70% validation pass rate primer intento | Mejorar prompts, no lanzar |
| CISO Dashboard | 2/5 CISOs dicen "esto lo compro" | Iterar dashboard antes de pricing |

### 13.2 Post-lanzamiento (meses 4-6)

| Hito | Criterio de éxito | Decisión si NO |
|------|-------------------|----------------|
| 200 free signups | Orgánico, sin ads | Canal de adquisición no funciona, probar otro |
| 5% free→Pro | Al menos 10 Pro users | Value prop no es clara, A/B test onboarding |
| 1 Team deal cerrado | 1 empresa pagando $29/seat | PLG motion no funciona, ir outbound |
| Day 7 return >20% | Medido sobre >100 users | El challenge no engancha, iterar gameplay |

### 13.3 Escalar o pivotar (meses 7-12)

| Hito | Criterio de éxito | Decisión si NO |
|------|-------------------|----------------|
| $2K MRR | Sostenido 2 meses | Reducir costos o buscar funding |
| 5 Team deals | Empresas retenidas >3 meses | Producto no retiene B2B, pivotar pricing |
| API cost <$0.50/$1 rev | Margen positivo sostenido | Catálogo más agresivo, reducir free |

---

## 14. ESCENARIOS DE FUNDING

### 14.1 Bootstrap (escenario actual)

- Founders sin salario
- Costo mensual: $87 infra + APIs variable
- Runway con $5K: ~6-8 meses hasta breakeven
- Viable si el PLG motion funciona rápido

### 14.2 Pre-seed ($100-250K)

**Cuándo buscarlo:** si al mes 6 hay tracción (>5 Team deals) pero
necesitás velocidad para no perder ventana.

**Uso de fondos:**
| Categoría | % | Monto (sobre $150K) |
|-----------|---|---------------------|
| Producto (1 dev contratado) | 50% | $75K |
| Go-to-market (content, events) | 25% | $37.5K |
| Infra + APIs | 15% | $22.5K |
| Legal + operaciones | 10% | $15K |

**Métricas para levantar pre-seed:**
- $4K+ MRR
- 10+ Team deals
- 30% month-over-month growth
- >70% challenge completion rate

### 14.3 Seed ($500K-1.5M)

**Cuándo:** $15K+ MRR, modelo probado, listo para Brasil/México.

No necesitás pensar en esto ahora.

---

## 15. DECISIONES INMEDIATAS

Estas son las decisiones que necesitás tomar antes de implementar V1:

### Decisión 1: ¿Free users generan challenges o juegan catálogo?

| Opción | Pro | Contra |
|--------|-----|--------|
| A: Free genera con IA | Mejor experiencia | 80% del costo de APIs |
| B: Free juega catálogo | Costo marginal ~$0 | Peor primera experiencia |
| **C: Híbrido** | 1 generación gratis/día + catálogo ilimitado | Equilibrio |

**Mi recomendación: Opción C.** El primer challenge debe ser WOW (generado por IA
sobre el tema que el usuario elige). Los siguientes del día son del catálogo.

### Decisión 2: ¿Haiku + validador o Sonnet directo?

Si el validador semántico logra que Haiku pase en >80% de los casos,
el ahorro es de $0.067/challenge (35% menos). A 5,000 challenges/mes
son $335/mes de diferencia. **Empezar con Haiku + validador, escalar a
Sonnet si la calidad no alcanza.**

### Decisión 3: ¿Mercado Pago primero o Stripe primero?

Argentina primero → **Mercado Pago**. Es más friccional de implementar
pero es el método de pago que usan tus primeros usuarios.

### Decisión 4: ¿Cuánto free tier es sostenible?

Regla: **el costo de free users no debe superar el 50% del MRR.**
Monitorear mensualmente y ajustar límites si se excede.

### Decisión 5: ¿Team pricing por seat o flat?

**Por seat.** El flat pricing ($99/mes para 10 users) parece más simple
pero penaliza la expansión. Si el CISO quiere agregar 5 analistas más,
$29/seat es una decisión fácil. $99→$198 flat es una negociación.

---

## APÉNDICE A: CÁLCULOS DETALLADOS

### Tokens y costos por modelo (referencia rápida)

```
Claude Haiku 4.5:   $0.80/1M input,  $4.00/1M output
Claude Sonnet 4.5:  $3.00/1M input,  $15.00/1M output
GPT-4o:             $2.50/1M input,  $10.00/1M output
GPT-4o-mini:        $0.15/1M input,  $0.60/1M output
Tavily basic:       $0.004/búsqueda  (tier $40/10K)
```

### Costo por operación completa

```
Escenario simulado (Haiku + validador):     $0.128
Escenario simulado (Sonnet):                $0.195
Challenge MCQ (GPT-4o):                     $0.077
Challenge MCQ (GPT-4o-mini):                $0.012
Validación semántica (Haiku):               $0.026
Research (2x Tavily):                       $0.008
Research (3x Tavily):                       $0.012
```

### Escenarios de margen por volumen mensual

| Challenges/mes | Costo API | Revenue necesario para 70% margin |
|----------------|-----------|-----------------------------------|
| 1,000 | $128 | $427 |
| 5,000 | $640 | $2,133 |
| 10,000 | $1,280 | $4,267 |
| 50,000 | $6,400 | $21,333 |

---

## APÉNDICE B: COMPARACIÓN CON COMPETIDORES

### Costo de producción de contenido

| Plataforma | Costo por challenge/lab | Tiempo de creación | Escalabilidad |
|------------|------------------------|--------------------|----|
| Hack The Box | $500-2,000 (manual) | 1-4 semanas | Baja |
| TryHackMe | $200-1,000 (manual) | 3-14 días | Baja |
| Immersive Labs | $1,000-5,000 (equipo) | 2-6 semanas | Muy baja |
| **CyB3rChallenge** | **$0.13 (IA)** | **60 segundos** | **Infinita** |

Este es el moat: el costo marginal de contenido nuevo tiende a cero.
Los competidores necesitan equipos de content creators. Nosotros necesitamos
un buen prompt y $0.13 de API.

---

*Este documento debe actualizarse mensualmente con datos reales una vez
que el producto esté en producción.*
