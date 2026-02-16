# 🔍 Flujo de Investigación (Research Flow) - Diagrama Visual

## 📊 Resumen Ejecutivo

**Cuando se crea un challenge, consultamos 5 fuentes en paralelo y combinamos TODOS los resultados.**

---

## 🎯 Fuentes Consultadas

### 1. **NVD (National Vulnerability Database)** 🔴
- **Qué es**: Base de datos oficial de vulnerabilidades (CVE)
- **Qué retorna**: Lista de CVEs con detalles (CVSS, descripción, referencias)
- **Ejemplo**: CVE-2024-1234, CVE-2024-5678
- **Uso**: Fuente principal de vulnerabilidades

### 2. **CISA KEV (Known Exploited Vulnerabilities)** 🟠
- **Qué es**: Lista de vulnerabilidades explotadas activamente
- **Qué retorna**: Lista de CVEs que están siendo explotados
- **Ejemplo**: CVE-2024-1234 (marcado como "exploited")
- **Uso**: Enriquece CVEs de NVD con estado de explotación

### 3. **GitHub Advisories** 🟡
- **Qué es**: Advisories de seguridad de GitHub
- **Qué retorna**: CVEs adicionales que pueden no estar en NVD
- **Ejemplo**: CVE-2024-9999 (solo en GitHub)
- **Uso**: Complementa NVD con CVEs adicionales (se deduplican)

### 4. **MITRE ATT&CK** 🟢
- **Qué es**: Framework de técnicas de ataque
- **Qué retorna**: Técnicas de ataque relacionadas (T1078, T1550, etc.)
- **Ejemplo**: T1078 (Valid Accounts), T1550 (Use Alternate Authentication Material)
- **Uso**: Proporciona contexto de técnicas de ataque

### 5. **RSS Feeds** 🔵
- **Qué es**: Feeds RSS de blogs y noticias de seguridad
- **Qué retorna**: Artículos, incidentes, noticias recientes
- **Fuentes incluidas**:
  - CISA Alerts
  - Microsoft Security
  - Google Security
  - Krebs on Security
  - The Hacker News
  - Y más...
- **Uso**: Proporciona contexto de incidentes reales y noticias

---

## 🔄 Flujo Completo (Diagrama)

```
┌─────────────────────────────────────────────────────────────────┐
│                    INICIO: performResearch()                     │
│                                                                  │
│  Query: { topic: "AWS IAM", services: ["AWS"], maxResults: 20 } │
└────────────────────────────┬────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  ¿Cache Hit?    │
                    └────────┬────────┘
                             │
                ┌────────────┴────────────┐
                │                         │
              SÍ │                         │ NO
                │                         │
                ▼                         ▼
        ┌──────────────┐         ┌──────────────────────┐
        │ Retorna Cache│         │ Consulta 5 Fuentes  │
        │ (instantáneo)│         │    EN PARALELO     │
        └──────────────┘         └──────────┬──────────┘
                                             │
                    ┌────────────────────────┼────────────────────────┐
                    │                        │                        │
                    ▼                        ▼                        ▼
        ┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐
        │  1. NVD API      │    │  2. CISA KEV     │    │  3. GitHub       │
        │                  │    │                  │    │     Advisories   │
        │ Retorna: CVEs    │    │ Retorna: CVEs    │    │                  │
        │ - CVE-2024-1234  │    │ explotados       │    │ Retorna: CVEs    │
        │ - CVE-2024-5678  │    │ - CVE-2024-1234  │    │ adicionales      │
        │ - CVE-2024-9999  │    │                  │    │ - CVE-2024-8888  │
        └────────┬─────────┘    └────────┬─────────┘    └────────┬─────────┘
                 │                       │                       │
                 └───────────────────────┼───────────────────────┘
                                         │
                    ┌────────────────────┼────────────────────┐
                    │                    │                    │
                    ▼                    ▼                    ▼
        ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
        │  4. MITRE ATT&CK │  │  5. RSS Feeds    │  │                  │
        │                  │  │                  │  │                  │
        │ Retorna:         │  │ Retorna:         │  │                  │
        │ Técnicas         │  │ Artículos        │  │                  │
        │ - T1078          │  │ - Incidente X    │  │                  │
        │ - T1550          │  │ - Noticia Y      │  │                  │
        └────────┬─────────┘  └────────┬─────────┘  └──────────────────┘
                 │                     │
                 └─────────────────────┘
                           │
                           ▼
        ┌──────────────────────────────────────────────────┐
        │         PROCESAMIENTO Y COMBINACIÓN              │
        └──────────────────────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ COMBINAR     │  │ ENRIQUECER   │  │ EXTRACTAR    │
│ CVEs         │  │ CVEs         │  │ INCIDENTES   │
│              │  │              │  │              │
│ - NVD CVEs   │  │ - Marcar     │  │ - De RSS     │
│ - GitHub CVEs│  │   explotados │  │   Feeds      │
│ (deduplicar) │  │   (CISA KEV) │  │              │
└──────┬───────┘  └──────┬───────┘  └──────┬───────┘
       │                 │                 │
       └─────────────────┼─────────────────┘
                         │
                         ▼
        ┌──────────────────────────────────────┐
        │   ORDENAR Y LIMITAR                  │
        │                                      │
        │  - Ordenar por CVSS (mayor primero) │
        │  - Luego por fecha (más reciente)    │
        │  - Limitar a top 20 (maxResults)    │
        └──────────────────┬───────────────────┘
                           │
                           ▼
        ┌──────────────────────────────────────┐
        │   PROCESSING AGENTS                   │
        │   (⚠️ PROBLEMA: Llamadas duplicadas) │
        └──────────────────┬───────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ extractVuln  │  │ analyzeAttack│  │ extractResol│
│              │  │              │  │              │
│ ❌ Vuelve a  │  │ ❌ Vuelve a  │  │ ✅ Solo      │
│    llamar    │  │    llamar    │  │    procesa   │
│    NVD       │  │    MITRE     │  │    texto     │
└──────────────┘  └──────────────┘  └──────────────┘
        │                  │
        └──────────────────┘
                 │
                 ▼
        ┌──────────────────────────────────────┐
        │   RESULTADO FINAL                    │
        │                                      │
        │  - Vulnerabilidades (top 20)         │
        │  - Incidentes (de RSS)               │
        │  - Técnicas MITRE                    │
        │  - Información validada              │
        └──────────────────┬───────────────────┘
                           │
                           ▼
        ┌──────────────────────────────────────┐
        │   SE ENVÍA AL LLM PARA GENERAR       │
        │   EL CHALLENGE                       │
        └──────────────────────────────────────┘
```

---

## 📈 Detalles por Fuente

### **1. NVD (National Vulnerability Database)**
```
Query: "AWS IAM"
↓
API Call: https://services.nvd.nist.gov/rest/json/cves/2.0
↓
Retorna: Array de CVEs
  - CVE-2024-1234: "AWS IAM privilege escalation"
  - CVE-2024-5678: "AWS IAM misconfiguration"
  - ... (hasta maxResults)
↓
Se guarda en: allCVEs[]
```

### **2. CISA KEV (Known Exploited Vulnerabilities)**
```
Query: "AWS IAM"
↓
API Call: https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json
↓
Retorna: Array de CVEs explotados
  - CVE-2024-1234: { cve: "CVE-2024-1234", ... }
↓
Se usa para: Marcar CVEs en allCVEs[] como "exploited"
```

### **3. GitHub Advisories**
```
Query: "AWS IAM"
↓
API Call: https://api.github.com/advisories
↓
Retorna: Array de CVEs adicionales
  - CVE-2024-8888: "AWS IAM token reuse"
↓
Se combina con: allCVEs[] (deduplicando por CVE ID)
```

### **4. MITRE ATT&CK**
```
Query: "AWS IAM"
↓
API Call: https://attack.mitre.org/api.php
↓
Retorna: Array de técnicas
  - T1078: "Valid Accounts"
  - T1550: "Use Alternate Authentication Material"
↓
Se guarda en: mitreTechniques[]
```

### **5. RSS Feeds**
```
Query: "AWS IAM"
↓
Consulta múltiples feeds en paralelo:
  - CISA Alerts
  - Microsoft Security
  - Google Security
  - Krebs on Security
  - The Hacker News
  - ... (más feeds)
↓
Retorna: Array de artículos/incidentes
  - "AWS IAM breach at Company X"
  - "New AWS IAM vulnerability discovered"
↓
Se procesa para: Extraer incidentes y contexto
```

---

## ⚠️ PROBLEMA: Llamadas Duplicadas

### **Flujo Actual (Ineficiente)**

```
1. performResearch() consulta 5 fuentes
   ✅ NVD → obtiene CVEs
   ✅ MITRE → obtiene técnicas
   
2. Processing Agents hacen llamadas ADICIONALES:
   ❌ extractVulnerabilities() → vuelve a llamar NVD
   ❌ analyzeAttackStructure() → vuelve a llamar MITRE
   ❌ validateInformation() → vuelve a llamar NVD
```

**Resultado**: 
- ⏱️ **Tiempo adicional**: +5-15 segundos
- 💰 **Costo**: Llamadas innecesarias a APIs
- ⚠️ **Riesgo**: Rate limiting más rápido

### **Flujo Optimizado (Propuesto)**

```
1. performResearch() consulta 5 fuentes
   ✅ NVD → obtiene CVEs
   ✅ MITRE → obtiene técnicas
   
2. Processing Agents reciben datos ya obtenidos:
   ✅ extractVulnerabilities(text, cvesYaObtenidos)
   ✅ analyzeAttackStructure(text, mitreYaObtenido)
   ✅ validateInformation(..., cvesYaObtenidos)
```

**Resultado**: 
- ⏱️ **Tiempo ahorrado**: -5-15 segundos
- 💰 **Costo**: Sin llamadas duplicadas
- ✅ **Riesgo**: Menor riesgo de rate limiting

---

## 📊 Ejemplo Real: Challenge "AWS IAM"

### **Input del Usuario**
```
Tema: "AWS IAM"
Servicios: ["AWS"]
Audiencia: "junior"
```

### **Fuentes Consultadas (en paralelo)**

| Fuente | Resultados | Tiempo |
|--------|-----------|--------|
| **NVD** | 15 CVEs encontrados | 2.3s |
| **CISA KEV** | 3 CVEs explotados | 1.8s |
| **GitHub** | 2 CVEs adicionales | 2.1s |
| **MITRE** | 5 técnicas | 1.5s |
| **RSS Feeds** | 8 artículos/incidentes | 3.2s |

**Tiempo total de APIs**: ~3.2s (la más lenta, porque se ejecutan en paralelo)

### **Procesamiento**

1. **Combinar CVEs**:
   - NVD: 15 CVEs
   - GitHub: 2 CVEs (nuevos, no duplicados)
   - **Total**: 17 CVEs únicos

2. **Enriquecer con CISA KEV**:
   - 3 CVEs marcados como "exploited"

3. **Ordenar y limitar**:
   - Ordenar por CVSS (mayor primero)
   - Limitar a top 20
   - **Resultado final**: 17 CVEs (todos se incluyen, < 20)

4. **Extraer incidentes de RSS**:
   - 8 artículos → 5 incidentes relevantes

5. **Processing Agents** (⚠️ actualmente hace llamadas duplicadas):
   - extractVulnerabilities → ❌ vuelve a llamar NVD
   - analyzeAttackStructure → ❌ vuelve a llamar MITRE
   - validateInformation → ❌ vuelve a llamar NVD

### **Resultado Final Enviado al LLM**

```json
{
  "vulnerabilities": [
    {
      "cve": "CVE-2024-1234",
      "title": "AWS IAM privilege escalation",
      "severity": "HIGH",
      "cvssScore": 8.5,
      "exploitability": "exploited",
      ...
    },
    ... (17 CVEs total)
  ],
  "incidents": [
    {
      "title": "AWS IAM breach at Company X",
      "summary": "...",
      ...
    },
    ... (5 incidentes)
  ],
  "mitreTechniques": [
    "T1078",
    "T1550",
    ...
  ]
}
```

---

## 🎯 Respuestas a tus Preguntas

### **1. ¿Qué fuentes usamos?**
✅ **5 fuentes**:
1. NVD (National Vulnerability Database)
2. CISA KEV (Known Exploited Vulnerabilities)
3. GitHub Advisories
4. MITRE ATT&CK
5. RSS Feeds (múltiples blogs/noticias)

### **2. ¿Cuántas fuentes consultamos?**
✅ **TODAS las 5 fuentes** se consultan en paralelo cada vez que se crea un challenge.

### **3. ¿Usamos todas o solo la primera?**
✅ **Usamos TODAS las fuentes** y combinamos los resultados:
- CVEs de NVD + GitHub (deduplicados)
- Enriquecidos con CISA KEV (marcar explotados)
- Técnicas de MITRE ATT&CK
- Incidentes de RSS Feeds

### **4. ¿Cuántos resultados obtenemos?**
- **CVEs**: Hasta 20 (configurado por `maxResults`)
- **Incidentes**: Todos los relevantes de RSS Feeds
- **Técnicas MITRE**: Todas las relacionadas

---

## ⚡ Optimización Propuesta

### **Cambio Necesario**

**ANTES** (actual):
```typescript
// Processing agents hacen llamadas adicionales
const extracted = await extractVulnerabilities(combinedText) // ❌ llama NVD
const attack = await analyzeAttackStructure(combinedText)     // ❌ llama MITRE
```

**DESPUÉS** (optimizado):
```typescript
// Processing agents reciben datos ya obtenidos
const extracted = await extractVulnerabilities(combinedText, allCVEs) // ✅ usa datos
const attack = await analyzeAttackStructure(combinedText, mitreTechniques) // ✅ usa datos
```

**Impacto**: -5-15 segundos por challenge

---

## 📝 Conclusión

1. ✅ **Consultamos 5 fuentes** en paralelo cada vez
2. ✅ **Combinamos TODOS los resultados** (no solo la primera)
3. ⚠️ **Problema actual**: Processing agents hacen llamadas duplicadas
4. ✅ **Solución**: Pasar datos ya obtenidos a processing agents

**Próximo paso**: Implementar optimización para eliminar llamadas duplicadas (Fase 11.1 del plan).
