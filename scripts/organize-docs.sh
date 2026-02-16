#!/bin/bash

# Script para organizar archivos .md
# Elimina archivos obsoletos y mantiene solo esenciales

echo "📁 Organizando documentación..."

# Archivos a ELIMINAR (obsoletos/resueltos)
FILES_TO_DELETE=(
  "ANALISIS_EJECUCION_CHALLENGE.md"
  "ANTHROPIC_API_KEY_2_SETUP.md"
  "ANTHROPIC_SETUP_CHECKLIST.md"
  "SOLUCION_ANTHROPIC_KEY.md"
  "CONFIGURAR_ANTHROPIC.md"
  "ENV_FILE_VERIFICATION.md"
  "PHASE_8_FIXES.md"
  "RESEARCH_AGENT_FIX.md"
  "TEST_FIXES_FINAL.md"
  "TEST_FIXES_SUMMARY.md"
  "TESTING_SUMMARY.md"
  "FLOW_ANALYSIS_SUMMARY.md"
  "LLM_QUOTA_ERROR_ANALYSIS.md"
  "LLM_QUOTA_FIX_SUMMARY.md"
  "MANUAL_TESTING_GUIDE.md"
  "CURRENT_STATUS_AND_TESTING.md"
)

# Archivos a MANTENER (esenciales)
# Estos NO se eliminan:
# - README.md
# - BACKEND_DEVELOPMENT_GUIDE.md
# - TECH_STACK.md
# - AGENTS.md
# - AGENTS_WORKFLOWS.md
# - CHALLENGE_GENERATION_STRATEGY.md
# - RESEARCH_FLOW_DIAGRAM.md
# - BACKEND_ENV_SETUP.md
# - ENV_VARIABLES_SUMMARY.md
# - MVP_LAUNCH_CHECKLIST.md

echo "🗑️  Eliminando archivos obsoletos..."

for file in "${FILES_TO_DELETE[@]}"; do
  if [ -f "$file" ]; then
    echo "  - Eliminando: $file"
    rm "$file"
  else
    echo "  - No encontrado: $file"
  fi
done

echo "✅ Documentación organizada!"
echo ""
echo "📋 Archivos esenciales mantenidos:"
echo "  - README.md"
echo "  - BACKEND_DEVELOPMENT_GUIDE.md"
echo "  - TECH_STACK.md"
echo "  - AGENTS.md"
echo "  - MVP_LAUNCH_CHECKLIST.md"
echo "  - Y otros archivos esenciales..."
