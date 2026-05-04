"use client"

/**
 * ScenarioBuilderForm — Formulario admin para crear challenges curados.
 *
 * Layout: topbar / [rail 240px · body 1fr · aux 320px] / footer
 * Schema: scenarioFormSchema (12 secciones, lib/simulation/scenario-form-schema.ts)
 * Submit: POST /api/admin/scenarios
 */

import { useState, useEffect } from "react"
import { useForm, useFieldArray, useWatch, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import {
  scenarioFormSchema,
  type ScenarioFormData,
  SCENARIO_CATEGORIES,
  DIFFICULTY_LEVELS,
  ROLE_IDS,
  NARRATIVE_FRAMES,
  NARRATIVE_FRAME_LABELS,
  NODE_KINDS,
  EDGE_KINDS,
  STAGE_IDS,
  ARTIFACT_KINDS,
  CHAT_ROLES,
  CHAT_ROLE_LABELS,
  ACTION_IDS,
  EASY_ACTION_IDS,
  TRAP_ARCHETYPES,
  TRAP_ARCHETYPE_LABELS,
  TRAP_DELIVERY_MODES,
  TRAP_DELIVERY_LABELS,
  TERMINAL_ENTRY_KINDS,
  defaultScenarioFormData,
  getActionIdsForDifficulty,
} from "@/lib/simulation/scenario-form-schema"

// ─── Constantes ───────────────────────────────────────────────────────────────

const SECTIONS = [
  { num: "01", id: "identity",        name: "Identidad",              key: "identity" },
  { num: "02", id: "fictional",       name: "Contexto ficticio",      key: "fictionalContext" },
  { num: "03", id: "narrative",       name: "Diseño narrativo",       key: "narrative" },
  { num: "04", id: "chat",            name: "Chat inicial",           key: "initialChat" },
  { num: "05", id: "graph",           name: "Grafo de ataque",        key: "attackGraph" },
  { num: "06", id: "actions",         name: "Acciones IR",            key: "actions" },
  { num: "07", id: "effects",         name: "Efectos por acción",     key: "actionEffects" },
  { num: "08", id: "artifacts",       name: "Artefactos",             key: "artifacts" },
  { num: "09", id: "events",          name: "Eventos del atacante",   key: "attackerEvents" },
  { num: "10", id: "traps",           name: "Sistema de trampas",     key: "trapMap" },
  { num: "11", id: "feedback",        name: "Feedback didáctico",     key: "actionFeedback" },
  { num: "12", id: "sequence",        name: "Secuencia óptima",       key: "optimalSequence" },
] as const

// ─── UI Primitives ────────────────────────────────────────────────────────────

function Topbar({ isDraft }: { isDraft: boolean }) {
  return (
    <header className="relative z-20 flex items-center gap-3 px-6 py-3 border-b border-white/8 font-mono text-[10.5px] tracking-[0.18em] text-white/60 bg-gradient-to-b from-white/[0.02] to-transparent shrink-0">
      <span className="flex items-center gap-2 text-white/90 font-bold tracking-[0.22em]">
        <span className="w-2 h-2 bg-green-500 [clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)] shadow-[0_0_10px_theme(colors.green.500)]" />
        CYB3RCHALLENGE
      </span>
      <span className="text-white/20">/</span>
      <span>ADMIN</span>
      <span className="text-white/20">/</span>
      <span>CHALLENGES</span>
      <span className="text-white/20">/</span>
      <span className="text-green-500">NEW · BUILDER FORM</span>
      <div className="ml-auto flex items-center gap-2">
        <span className={cn(
          "inline-flex items-center gap-1.5 px-2 py-1 text-[9.5px] tracking-[0.18em] border",
          isDraft
            ? "text-yellow-400 border-yellow-500/35 bg-yellow-500/10"
            : "text-green-400 border-green-500/35 bg-green-500/10"
        )}>
          <span className={cn("w-1.5 h-1.5 rounded-full", isDraft ? "bg-yellow-400" : "bg-green-400")} />
          {isDraft ? "DRAFT · UNSAVED" : "LISTO PARA PUBLICAR"}
        </span>
        <span className="inline-flex items-center gap-1.5 px-2 py-1 text-[9.5px] tracking-[0.18em] border border-white/14 bg-white/[0.03]">
          SCHEMA v3.0
        </span>
      </div>
    </header>
  )
}

function Rail({
  active,
  errors,
  onNavigate,
  filledCount,
}: {
  active: string
  errors: Record<string, unknown>
  onNavigate: (id: string) => void
  filledCount: number
}) {
  return (
    <aside className="border-r border-white/8 bg-gradient-to-b from-[#08080c] to-[#06060a] py-4 overflow-y-auto shrink-0">
      <div className="px-4 pb-3 font-mono text-[9.5px] tracking-[0.22em] text-white/40">
        ESTRUCTURA · 12 SECCIONES
      </div>
      <ul className="flex flex-col gap-px px-2">
        {SECTIONS.map((s) => {
          const hasError = !!errors[s.key]
          const isActive = s.id === active
          return (
            <li
              key={s.id}
              onClick={() => onNavigate(s.id)}
              className={cn(
                "grid grid-cols-[20px_1fr_auto] items-center gap-2 px-2.5 py-2 border-l-2 cursor-pointer",
                "font-mono text-[11px] tracking-[0.04em] text-white/60",
                "transition-all duration-100",
                isActive
                  ? "bg-gradient-to-r from-green-500/12 to-transparent border-green-500 text-white/90"
                  : hasError
                  ? "border-red-500/50 hover:bg-white/[0.03]"
                  : "border-transparent hover:bg-white/[0.03] hover:text-white/90"
              )}
            >
              <span className={cn(
                "w-2.5 h-2.5 rounded-[2px] border",
                hasError
                  ? "bg-red-500/15 border-red-500/45"
                  : "bg-transparent border-white/22"
              )} />
              <span>{s.name}</span>
              <span className={cn(
                "text-[9.5px] tracking-[0.1em]",
                isActive ? "text-green-500" : "text-white/40"
              )}>
                {s.num}
              </span>
            </li>
          )
        })}
      </ul>
      <div className="mx-4 mt-4 p-3 border border-white/8 bg-[#0c0c11]">
        <div className="font-mono text-[9px] tracking-[0.22em] text-white/40 mb-1.5">COMPLETADO</div>
        <div className="font-mono text-lg text-white/90 font-bold">
          {filledCount}<span className="text-green-500">/12</span>
        </div>
        <div className="h-px bg-[#1a1a22] mt-2 overflow-hidden">
          <div
            className="h-full bg-green-500 shadow-[0_0_8px_theme(colors.green.500)] transition-all"
            style={{ width: `${(filledCount / 12) * 100}%` }}
          />
        </div>
      </div>
    </aside>
  )
}

function SectionHead({
  num,
  name,
  sub,
  meta,
}: {
  num: string
  name: string
  sub: string
  meta?: string
}) {
  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-start gap-3 px-4 py-3.5 border border-white/14 bg-gradient-to-b from-[#0c0c11] to-[#0a0a0e] border-b-0">
      <span className="font-mono text-[11px] tracking-[0.18em] text-green-500 px-2 py-1 bg-green-500/15 border border-green-500/35 self-start">
        {num}
      </span>
      <div>
        <div className="text-base font-bold text-white/90 tracking-[0.01em]">{name}</div>
        <div className="mt-0.5 font-mono text-[10.5px] tracking-[0.04em] text-white/40 max-w-[64ch]">{sub}</div>
      </div>
      {meta && (
        <div className="font-mono text-[9.5px] tracking-[0.18em] text-white/40 self-start pt-1">{meta}</div>
      )}
    </div>
  )
}

function SectionBody({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-4 py-5 border border-white/14 bg-[#080810] space-y-0">
      {children}
    </div>
  )
}

function FieldRow({
  label,
  fieldKey,
  required,
  optional,
  help,
  example,
  warn,
  full,
  children,
}: {
  label: string
  fieldKey?: string
  required?: boolean
  optional?: boolean
  help?: string
  example?: string
  warn?: string
  full?: boolean
  children: React.ReactNode
}) {
  return (
    <div className={cn(
      "grid gap-4 py-3.5 border-b border-dashed border-white/8 last:border-b-0 last:pb-0",
      full ? "grid-cols-1" : "grid-cols-[1fr_280px]"
    )}>
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="font-mono text-[11px] tracking-[0.14em] text-white/90 font-semibold uppercase">
            {label}
            {required && <span className="text-orange-400 font-bold"> *</span>}
            {optional && <span className="text-white/40 text-[9px] tracking-[0.18em]"> · OPCIONAL</span>}
          </span>
          {fieldKey && (
            <span className="font-mono text-[9.5px] text-white/40 bg-white/[0.03] px-1.5 py-px border border-white/8">
              {fieldKey}
            </span>
          )}
        </div>
        {help && <div className="text-[12px] text-white/60 max-w-[60ch]">{help}</div>}
        {example && (
          <div className="font-mono text-[10.5px] text-white/40 border-l-2 border-green-500/35 pl-2.5 py-1 mt-0.5">
            <span className="text-green-500 font-semibold">EJ. </span>{example}
          </div>
        )}
        {warn && (
          <div className="font-mono text-[10.5px] text-yellow-400 border-l-2 border-yellow-500 pl-2.5 py-1 mt-0.5">
            <span className="text-yellow-300 font-bold">⚠ </span>{warn}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-1.5">{children}</div>
    </div>
  )
}

function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "w-full bg-[#0c0c12] border border-white/14 text-white/90 px-3 py-2",
        "font-sans text-[13px] outline-none transition-all duration-100",
        "focus:border-green-500 focus:bg-[#0a0e0c] focus:shadow-[0_0_0_1px_rgba(34,197,94,0.15)]",
        "placeholder:text-white/20",
        className
      )}
    />
  )
}

function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "w-full bg-[#0c0c12] border border-white/14 text-white/90 px-3 py-2",
        "font-sans text-[13px] outline-none transition-all duration-100 resize-y min-h-[64px]",
        "focus:border-green-500 focus:bg-[#0a0e0c] focus:shadow-[0_0_0_1px_rgba(34,197,94,0.15)]",
        "placeholder:text-white/20",
        className
      )}
    />
  )
}

function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        "w-full bg-[#0c0c12] border border-white/14 text-white/90 px-3 py-2",
        "font-mono text-[12px] outline-none transition-all duration-100",
        "focus:border-green-500",
        className
      )}
    >
      {children}
    </select>
  )
}

function SegCtrl({
  options,
  value,
  onChange,
  amber,
}: {
  options: { value: string; label: string }[]
  value: string
  onChange: (v: string) => void
  amber?: boolean
}) {
  return (
    <div className="inline-grid gap-px bg-white/8 p-px border border-white/14 w-fit max-w-full"
      style={{ gridAutoFlow: "column", gridAutoColumns: "1fr" }}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "bg-[#0c0c12] border-none px-3.5 py-2",
            "font-mono text-[10.5px] tracking-[0.14em] font-semibold text-center",
            "cursor-pointer transition-all duration-100",
            value === o.value
              ? amber
                ? "bg-yellow-500/15 text-yellow-400 shadow-[inset_0_0_0_1px_rgba(234,179,8,0.4)]"
                : "bg-green-500/15 text-green-400 shadow-[inset_0_0_0_1px_rgba(34,197,94,0.35)]"
              : "text-white/60 hover:text-white/90 hover:bg-white/[0.03]"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function CardBlock({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("bg-[#0a0a10] border border-white/14 p-3.5", className)}>
      {children}
    </div>
  )
}

function AddBtn({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-transparent border border-dashed border-white/22 font-mono text-[10.5px] tracking-[0.1em] text-white/60 cursor-pointer hover:text-green-400 hover:border-green-500 transition-all"
    >
      {label}
    </button>
  )
}

function RemoveBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-mono text-[10px] text-white/30 hover:text-red-400 transition-colors px-1"
    >
      ✕
    </button>
  )
}

function ErrorMsg({ msg }: { msg?: string }) {
  if (!msg) return null
  return <p className="text-[11px] text-red-400 font-mono mt-1">{msg}</p>
}

function FieldMini({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="font-mono text-[9.5px] tracking-[0.18em] text-white/40">{label}</div>
      {children}
    </div>
  )
}

// ─── Aux panel ────────────────────────────────────────────────────────────────

function AuxPanel({
  errors,
  isSubmitting,
  onSubmit,
  onDryRun,
}: {
  errors: Record<string, unknown>
  isSubmitting: boolean
  onSubmit: () => void
  onDryRun: () => void
}) {
  const errorKeys = Object.keys(errors)
  const validations = SECTIONS.map((s) => ({
    key: s.key,
    name: s.name,
    status: errors[s.key] ? ("err" as const) : ("ok" as const),
  }))

  return (
    <aside className="border-l border-white/8 bg-gradient-to-b from-[#08080c] to-[#06060a] overflow-y-auto flex flex-col gap-4 p-4 shrink-0">
      <div className="border border-green-500/35 bg-gradient-to-b from-green-500/[0.05] to-[#0a0a10] p-3.5">
        <div className="font-mono text-[9.5px] tracking-[0.22em] text-green-500 mb-2">◆ PUBLICAR CHALLENGE</div>
        <div className="text-[13px] text-white/90 font-semibold mb-1.5">Guardar como curated</div>
        <div className="text-[12px] text-white/60 leading-relaxed">
          El challenge quedará con <code className="font-mono text-green-400">status="curated"</code> y visible para el equipo.
          Marcalo como <code className="font-mono">isCatalog=true</code> para que sea público.
        </div>
        <div className="flex gap-2 mt-3 flex-wrap">
          <button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-3 py-2 bg-green-500 text-[#06060a] font-mono text-[10.5px] tracking-[0.18em] font-bold cursor-pointer hover:shadow-[0_0_18px_rgba(34,197,94,0.45)] transition-all disabled:opacity-50"
          >
            {isSubmitting ? "GUARDANDO..." : "✓ PUBLICAR"}
          </button>
          <button
            type="button"
            onClick={onDryRun}
            className="inline-flex items-center gap-2 px-3 py-2 bg-transparent text-white/90 font-mono text-[10.5px] tracking-[0.18em] border border-white/14 cursor-pointer hover:border-green-500 hover:text-green-400 transition-all"
          >
            ▶ DRY-RUN
          </button>
        </div>
        <div className="mt-2 font-mono text-[9.5px] tracking-[0.14em] text-white/30">
          POST /api/admin/scenarios
        </div>
      </div>

      <div>
        <div className="font-mono text-[9.5px] tracking-[0.22em] text-white/40 mb-2">VALIDACIÓN</div>
        <div className="border border-white/8 bg-[#0a0a10]">
          {validations.map((v) => (
            <div
              key={v.key}
              className={cn(
                "grid grid-cols-[14px_1fr_auto] gap-2.5 items-center px-3 py-2 border-b border-white/8 last:border-b-0",
                "font-mono text-[11px]"
              )}
            >
              <span className={cn(
                "w-2 h-2 rounded-full",
                v.status === "ok"
                  ? "bg-green-500 shadow-[0_0_6px_theme(colors.green.500)]"
                  : "bg-red-500 shadow-[0_0_6px_theme(colors.red.500)]"
              )} />
              <span className={v.status === "ok" ? "text-white/90" : "text-white/60"}>{v.name}</span>
              <span className={cn(
                "text-[9.5px] tracking-[0.18em]",
                v.status === "ok" ? "text-green-500" : "text-red-400"
              )}>
                {v.status === "ok" ? "OK" : "ERR"}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="border border-white/14 bg-[#0a0a10] p-3.5">
        <div className="font-mono text-[9.5px] tracking-[0.22em] text-white/40 mb-2">◆ SCHEMA REF</div>
        <div className="font-mono text-[10.5px] text-white/60 leading-[1.7] space-y-0.5">
          <div>lib/simulation/scenario-form-schema.ts</div>
          <div>lib/simulation/scenario-form-to-scenario.ts</div>
          <div>docs/scenario-form-spec.md</div>
          <div className="mt-2 text-white/30">v3.0 · phase-5</div>
        </div>
      </div>
    </aside>
  )
}

// ─── Form footer ──────────────────────────────────────────────────────────────

function Footer({
  errors,
  isSubmitting,
  onSaveDraft,
  onSubmit,
}: {
  errors: Record<string, unknown>
  isSubmitting: boolean
  onSaveDraft: () => void
  onSubmit: () => void
}) {
  const errCount = Object.keys(errors).length
  return (
    <footer className="flex items-center gap-2.5 px-6 py-3 bg-gradient-to-t from-[#06060a]/95 to-transparent border-t border-white/8 backdrop-blur-sm shrink-0">
      <div className="flex items-center gap-3 font-mono text-[10.5px] tracking-[0.14em] text-white/60">
        <span>12 SECCIONES</span>
        {errCount > 0 && (
          <>
            <span className="text-white/20">·</span>
            <span className="text-red-400">{errCount} CON ERRORES</span>
          </>
        )}
      </div>
      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={onSaveDraft}
          className="inline-flex items-center gap-2 px-3.5 py-2 border border-white/14 bg-[#0c0c12] text-white/90 font-mono text-[10.5px] tracking-[0.18em] font-bold cursor-pointer hover:border-white/30 transition-all"
        >
          ⎙ GUARDAR DRAFT
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-green-500 text-[#06060a] font-mono text-[10.5px] tracking-[0.18em] font-bold cursor-pointer hover:shadow-[0_0_18px_rgba(34,197,94,0.45)] transition-all disabled:opacity-50"
        >
          ✓ {isSubmitting ? "PUBLICANDO..." : errCount > 0 ? `PUBLICAR (${errCount} ERR)` : "PUBLICAR"}
        </button>
      </div>
    </footer>
  )
}

// ─── Section 01: Identidad ────────────────────────────────────────────────────

function Sec01({ form }: { form: ReturnType<typeof useForm<ScenarioFormData>> }) {
  const { register, control, formState: { errors } } = form
  const difficulty = useWatch({ control, name: "identity.difficulty" })
  const category = useWatch({ control, name: "identity.category" })

  const { fields: objFields, append: appendObj, remove: removeObj } = useFieldArray({
    control,
    name: "identity.objectives" as never,
  })
  const { fields: tagFields, append: appendTag, remove: removeTag } = useFieldArray({
    control,
    name: "identity.tags" as never,
  })

  return (
    <section id="identity" className="mb-5">
      <SectionHead
        num="01"
        name="Identidad del challenge"
        sub="Lo primero que ve el jugador en el catálogo. Define dificultad y categoría — calibra todo el resto."
        meta="identity · 10 campos"
      />
      <SectionBody>
        <FieldRow label="Title" fieldKey="title" required
          help="6–14 palabras. Específico, técnico. Define el ataque y el sistema afectado."
          example='"Okta session replay → escalada en AWS IAM federation"'
          warn="Evitar genéricos como 'Cloud Security 101'."
        >
          <Input {...register("identity.title")} placeholder="Ej: Okta session replay → AWS IAM escalation" />
          <ErrorMsg msg={errors.identity?.title?.message} />
        </FieldRow>

        <FieldRow label="Subtitle" fieldKey="subtitle" required
          help="Una línea de gancho para el catálogo. Insinúa el conflicto sin spoilear."
          example='"03:47 UTC. Token reutilizado. La auditoría es a las 09:00."'
        >
          <Input {...register("identity.subtitle")} placeholder="Ej: 03:47 UTC. Token reutilizado." />
          <ErrorMsg msg={errors.identity?.subtitle?.message} />
        </FieldRow>

        <FieldRow label="Category" fieldKey="category" required
          help="Categoría de amenaza principal. Define el grafo base y los stacks sugeridos."
          full
        >
          <Controller
            control={control}
            name="identity.category"
            render={({ field }) => (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-px bg-white/8 p-px border border-white/14 w-full">
                {SCENARIO_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => field.onChange(c)}
                    className={cn(
                      "py-2 px-2 font-mono text-[10px] tracking-[0.1em] bg-[#0c0c12] cursor-pointer transition-all",
                      field.value === c
                        ? "bg-green-500/15 text-green-400 shadow-[inset_0_0_0_1px_rgba(34,197,94,0.35)]"
                        : "text-white/50 hover:text-white/80"
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          />
          <ErrorMsg msg={errors.identity?.category?.message} />
        </FieldRow>

        <FieldRow label="Difficulty" fieldKey="difficulty" required
          help="Calibra acciones (easy: 7, medium/hard: 11), stages (4 ó 5) y cantidad de trampas."
          example="easy: 1 trampa · medium: 2-3 · hard: 3-4 y eventos en cascada"
        >
          <Controller
            control={control}
            name="identity.difficulty"
            render={({ field }) => (
              <SegCtrl
                options={[
                  { value: "easy", label: "EASY" },
                  { value: "medium", label: "MEDIUM" },
                  { value: "hard", label: "HARD" },
                ]}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          {difficulty === "easy" && (
            <p className="font-mono text-[10px] text-green-400/70 mt-1">
              7 acciones · 4 stages (alert, investigation, containment, debrief)
            </p>
          )}
          {(difficulty === "medium" || difficulty === "hard") && (
            <p className="font-mono text-[10px] text-green-400/70 mt-1">
              11 acciones · 5 stages (agrega discovery)
            </p>
          )}
        </FieldRow>

        <FieldRow label="Estimated minutes" fieldKey="estimatedMinutes" required
          help="Orientativo para el catálogo. Ej: '8-10 min'."
        >
          <Input {...register("identity.estimatedMinutes")} placeholder="Ej: 15-20 min" className="max-w-[140px]" />
          <ErrorMsg msg={errors.identity?.estimatedMinutes?.message} />
        </FieldRow>

        <FieldRow label="Scope" fieldKey="scope" optional
          help="Sistema o tecnología central. Aparece en el HUD."
          example='"AWS us-east-1" · "Azure East US" · "Corporate Network"'
        >
          <Input {...register("identity.scope")} placeholder="Ej: AWS us-east-1" />
        </FieldRow>

        <FieldRow label="Objectives" fieldKey="objectives[]" required
          help="Qué aprende el jugador al completar. 1-5 objetivos."
          full
        >
          <div className="space-y-1.5">
            {(form.getValues("identity.objectives") ?? []).map((_, idx) => (
              <div key={idx} className="flex gap-2">
                <Input {...register(`identity.objectives.${idx}`)} placeholder={`Objetivo ${idx + 1}`} />
                <RemoveBtn onClick={() => {
                  const curr = form.getValues("identity.objectives")
                  form.setValue("identity.objectives", curr.filter((_, i) => i !== idx))
                }} />
              </div>
            ))}
            <AddBtn onClick={() => {
              const curr = form.getValues("identity.objectives") ?? []
              form.setValue("identity.objectives", [...curr, ""])
            }} label="+ AGREGAR OBJETIVO" />
          </div>
          <ErrorMsg msg={errors.identity?.objectives?.message as string} />
        </FieldRow>

        <FieldRow label="Target role" fieldKey="targetRole" optional
          help="Rol profesional objetivo. Cambia labels de acciones y tono del chat."
        >
          <Controller
            control={control}
            name="identity.targetRole"
            render={({ field }) => (
              <div className="flex flex-wrap gap-px bg-white/8 p-px border border-white/14 w-fit">
                {ROLE_IDS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => field.onChange(field.value === r ? undefined : r)}
                    className={cn(
                      "py-1.5 px-3 font-mono text-[10px] tracking-[0.08em] bg-[#0c0c12] cursor-pointer transition-all",
                      field.value === r
                        ? "bg-green-500/15 text-green-400 shadow-[inset_0_0_0_1px_rgba(34,197,94,0.35)]"
                        : "text-white/50 hover:text-white/80"
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}
          />
        </FieldRow>

        <FieldRow label="Tags" fieldKey="tags[]" optional
          help="Para matching de perfil del jugador. Ej: aws, iam, privilege-escalation."
          full
        >
          <div className="flex flex-wrap gap-1.5 items-center">
            {(form.watch("identity.tags") ?? []).map((tag, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-2 py-1 bg-[#0a0a10] border border-white/14 font-mono text-[10.5px] text-white/90"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => {
                    const curr = form.getValues("identity.tags")
                    form.setValue("identity.tags", curr.filter((_, i) => i !== idx))
                  }}
                  className="text-white/30 hover:text-red-400 transition-colors"
                >×</button>
              </span>
            ))}
            <Input
              placeholder="+ tag"
              className="w-28 py-1 text-[12px]"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  const val = (e.target as HTMLInputElement).value.trim()
                  if (val) {
                    const curr = form.getValues("identity.tags") ?? []
                    form.setValue("identity.tags", [...curr, val])
                    ;(e.target as HTMLInputElement).value = ""
                  }
                }
              }}
            />
          </div>
        </FieldRow>

        <FieldRow label="isCatalog" fieldKey="isCatalog" optional
          help="Si está marcado, el challenge es público para usuarios free."
        >
          <Controller
            control={control}
            name="identity.isCatalog"
            render={({ field }) => (
              <SegCtrl
                options={[
                  { value: "false", label: "PRIVADO" },
                  { value: "true", label: "CATÁLOGO PÚBLICO" },
                ]}
                value={field.value ? "true" : "false"}
                onChange={(v) => field.onChange(v === "true")}
              />
            )}
          />
        </FieldRow>
      </SectionBody>
    </section>
  )
}

// ─── Section 02: Contexto ficticio ────────────────────────────────────────────

function Sec02({ form }: { form: ReturnType<typeof useForm<ScenarioFormData>> }) {
  const { register, formState: { errors } } = form
  const e = errors.fictionalContext

  return (
    <section id="fictional" className="mb-5">
      <SectionHead
        num="02"
        name="Contexto ficticio"
        sub="La empresa, el caso y el momento. Hace que el challenge se sienta como un incidente real. Aparece literalmente en el HUD."
        meta="fictionalContext · 5 campos"
      />
      <SectionBody>
        <FieldRow label="Company name" fieldKey="fictionalContext.companyName" required
          help="Empresa ficticia latinoamericana. No usar marcas reales."
          example='"Veritás Health Systems" · "TechnoNorte SA" · "Cóndor FinTech"'
        >
          <Input {...register("fictionalContext.companyName")} placeholder="Ej: Veritás Health Systems" />
          <ErrorMsg msg={e?.companyName?.message} />
        </FieldRow>

        <FieldRow label="Sector & size" fieldKey="fictionalContext.companySector" required
          help="Sector + headcount + ciudad. El jugador usa esto para priorizar (¿hay PII?, ¿es una pyme?)."
          example='"Healthcare SaaS · 1.200 empleados · Buenos Aires"'
        >
          <Input {...register("fictionalContext.companySector")} placeholder="Ej: FinTech B2B · 400 empleados · Montevideo" />
          <ErrorMsg msg={e?.companySector?.message} />
        </FieldRow>

        <FieldRow label="Case number" fieldKey="fictionalContext.caseNumber" required
          help="Formato obligatorio: INC-YYYY-NNNN"
          example='"INC-2026-0847"'
        >
          <Input {...register("fictionalContext.caseNumber")} placeholder="INC-2026-0001" className="max-w-[200px] font-mono" />
          <ErrorMsg msg={e?.caseNumber?.message} />
        </FieldRow>

        <FieldRow label="Stakes · qué hay en juego" fieldKey="fictionalContext.stakes" required
          help="UNA oración que define la presión externa. El chat-team la va a referir durante el incidente."
          example='"El regulador ANMAT audita la postura SSO mañana 09:00. Multa de 6 ceros si no hay contención."'
          warn="Si está vago, el challenge pierde tensión y el jugador no entiende por qué importa la velocidad."
        >
          <Textarea {...register("fictionalContext.stakes")} rows={3} placeholder="Ej: El regulador ANMAT audita mañana..." />
          <ErrorMsg msg={e?.stakes?.message} />
        </FieldRow>

        <FieldRow label="Time context" fieldKey="fictionalContext.timeContext" required
          help="Hora y día. Off-hours intensifica; horario laboral implica disponibilidad de equipo."
          example='"03:47 UTC, martes" · "09:15 UTC, lunes" · "viernes 17:58 UTC"'
        >
          <Input {...register("fictionalContext.timeContext")} placeholder="Ej: 03:47 UTC, martes" className="max-w-[220px] font-mono" />
          <ErrorMsg msg={e?.timeContext?.message} />
        </FieldRow>
      </SectionBody>
    </section>
  )
}

// ─── Section 03: Diseño narrativo ────────────────────────────────────────────

function Sec03({ form }: { form: ReturnType<typeof useForm<ScenarioFormData>> }) {
  const { register, control, formState: { errors } } = form
  const e = errors.narrative
  const frame = useWatch({ control, name: "narrative.narrativeFrame" })

  return (
    <section id="narrative" className="mb-5">
      <SectionHead
        num="03"
        name="Diseño narrativo"
        sub="El hilo conductor y el brief inicial. Todo el challenge debe poder rastrearse a la primera oración."
        meta="narrative · 3 campos"
      />
      <SectionBody>
        <FieldRow label="Narrative frame" fieldKey="narrative.narrativeFrame" required
          help="Cómo entra el jugador al incidente. Rotar entre challenges evita que detecte patrones."
          full
        >
          <Controller
            control={control}
            name="narrative.narrativeFrame"
            render={({ field }) => (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-px bg-white/8 p-px border border-white/14">
                  {NARRATIVE_FRAMES.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => field.onChange(f)}
                      className={cn(
                        "py-2.5 px-3 text-center bg-[#0c0c12] cursor-pointer transition-all",
                        field.value === f
                          ? "bg-green-500/15 text-green-400 shadow-[inset_0_0_0_1px_rgba(34,197,94,0.35)]"
                          : "text-white/50 hover:text-white/80"
                      )}
                    >
                      <div className="font-mono text-[11px] font-bold">{f}</div>
                      <div className="font-mono text-[9px] tracking-[0.1em] mt-0.5 text-white/40">
                        {f === "A" ? "FIRST RESPONDER"
                         : f === "B" ? "CALLED IN"
                         : f === "C" ? "LEAD REPORTING"
                         : f === "D" ? "DRILL → REAL"
                         : f === "E" ? "OUTSOURCED"
                         : "RED → BLUE"}
                      </div>
                    </button>
                  ))}
                </div>
                {frame && (
                  <div className="p-3 bg-[#0a0e0c] border-l-2 border-green-500 text-[12px] text-white/90">
                    <div className="font-mono text-[9.5px] tracking-[0.22em] text-green-500 mb-1.5">
                      FRAME {frame} — IMPLICACIONES
                    </div>
                    {NARRATIVE_FRAME_LABELS[frame]}
                  </div>
                )}
              </div>
            )}
          />
          <ErrorMsg msg={e?.narrativeFrame?.message} />
        </FieldRow>

        <FieldRow label="Hilo conductor" fieldKey="narrative.hiloConductor" required
          help="UNA sola oración que describe el ataque de punta a punta. La IA la usa como ancla de coherencia."
          example='"Un IdP comprometido (Okta) reutiliza un token de sesión vivo para asumir un role en AWS con trust-policy mal scopeada y exfiltrar S3."'
          warn="No mezcles dos historias. Si tu hilo dice 'ransomware Y supply-chain', partilo en dos challenges."
          full
        >
          <Textarea
            {...register("narrative.hiloConductor")}
            rows={2}
            placeholder="[Actor] comprometió [entry] via [técnica], [movimiento lateral], apuntando a [objetivo]."
          />
          <ErrorMsg msg={e?.hiloConductor?.message} />
        </FieldRow>

        <FieldRow label="Narrative brief" fieldKey="narrative.narrative" required
          help="El brief que lee el jugador al iniciar. Segunda persona, apertura con timestamp, urgente. 3-4 párrafos cortos, máx 3000 chars."
          warn="No decir qué comando ejecutar. No dar conclusiones. Solo crear urgencia y contexto."
          full
        >
          <Textarea
            {...register("narrative.narrative")}
            rows={8}
            placeholder={`03:47 UTC. Tu pager suena. El SIEM detectó 12 eventos AssumeRoleWithSAML desde una IP de salida TOR en los últimos 40 minutos.\n\nLa cuenta comprometida pertenece a j.duarte@veritas.io — admin con acceso a producción y sin MFA activo. El rol asumido tiene permisos sobre S3 y EC2 en us-east-1.\n\nVeritás Health Systems tiene una auditoría ANMAT en 5 horas. Si hay exfiltración de PHI sin contención documentada, las consecuencias son directas.`}
          />
          <ErrorMsg msg={e?.narrative?.message} />
        </FieldRow>
      </SectionBody>
    </section>
  )
}

// ─── Section 04: Chat inicial ─────────────────────────────────────────────────

function Sec04({ form }: { form: ReturnType<typeof useForm<ScenarioFormData>> }) {
  const { register, control, formState: { errors } } = form
  const { fields, append, remove } = useFieldArray({ control, name: "initialChat" })

  return (
    <section id="chat" className="mb-5">
      <SectionHead
        num="04"
        name="Chat inicial"
        sub="Mensajes de briefing que aparecen al inicio. Crean contexto, no dan respuestas. Junior: 4-5 msgs · SSR: 3-4 · SR: 2-3 · Expert: 1-2."
        meta="initialChat · 1-5 mensajes"
      />
      <SectionBody>
        <div className="space-y-3">
          {fields.map((field, idx) => (
            <CardBlock key={field.id}>
              <div className="flex items-center gap-2 mb-3">
                <span className="font-mono text-[9.5px] tracking-[0.18em] text-white/40">MSG {String(idx + 1).padStart(2, "0")}</span>
                <div className="flex-1" />
                <RemoveBtn onClick={() => remove(idx)} />
              </div>
              <div className="grid grid-cols-2 gap-2 mb-2">
                <FieldMini label="ROLE">
                  <Select {...register(`initialChat.${idx}.role`)}>
                    {Object.entries(CHAT_ROLE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </Select>
                </FieldMini>
                <FieldMini label="TIMESTAMP (HH:MM UTC)">
                  <Input {...register(`initialChat.${idx}.timestamp`)} placeholder="03:47 UTC" className="font-mono" />
                </FieldMini>
              </div>
              <FieldMini label="MENSAJE">
                <Textarea {...register(`initialChat.${idx}.text`)} rows={2} placeholder="Tenemos actividad rara en el pipeline..." />
              </FieldMini>
              <FieldMini label="HIGHLIGHT (palabras en verde, separadas por coma)">
                <Input
                  placeholder="Ej: pipeline, 20 minutos"
                  defaultValue={field.highlight?.join(", ")}
                  onChange={(e) => {
                    form.setValue(
                      `initialChat.${idx}.highlight`,
                      e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                    )
                  }}
                />
              </FieldMini>
            </CardBlock>
          ))}
          <AddBtn
            onClick={() => append({
              role: "security-lead",
              text: "",
              timestamp: "00:00 UTC",
              highlight: [],
            })}
            label="+ AGREGAR MENSAJE"
          />
        </div>
        <ErrorMsg msg={typeof errors.initialChat?.message === "string" ? errors.initialChat.message : undefined} />
      </SectionBody>
    </section>
  )
}

// ─── Section 05: Grafo de ataque ──────────────────────────────────────────────

function Sec05({ form }: { form: ReturnType<typeof useForm<ScenarioFormData>> }) {
  const { register, control, formState: { errors } } = form
  const {
    fields: nodeFields,
    append: appendNode,
    remove: removeNode,
  } = useFieldArray({ control, name: "attackGraph.nodes" })
  const {
    fields: edgeFields,
    append: appendEdge,
    remove: removeEdge,
  } = useFieldArray({ control, name: "attackGraph.edges" })

  return (
    <section id="graph" className="mb-5">
      <SectionHead
        num="05"
        name="Grafo de ataque"
        sub="El mapa visual del incidente. Empieza casi todo oculto y se revela al ejecutar acciones. Mín 2 nodos, 1 edge."
        meta="attackGraph · nodes + edges"
      />
      <SectionBody>
        <FieldRow label="Nodos" fieldKey="attackGraph.nodes" required
          help="Mínimo: 1 attacker + 1 identity + 1 data. Exactamente 1 nodo debe ser isEntryPoint=true (arranca como 'unknown')."
          full
        >
          <div className="space-y-2">
            {nodeFields.map((field, idx) => (
              <CardBlock key={field.id}>
                <div className="flex items-center gap-2 mb-3">
                  <span className="font-mono text-[9.5px] tracking-[0.18em] text-white/40">N{String(idx + 1).padStart(2, "0")}</span>
                  <Input {...register(`attackGraph.nodes.${idx}.label`)} placeholder="Nombre del nodo" className="flex-1" />
                  <RemoveBtn onClick={() => removeNode(idx)} />
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <FieldMini label="ID (kebab-case)">
                    <Input {...register(`attackGraph.nodes.${idx}.id`)} placeholder="Ej: okta-prod" className="font-mono text-[11px]" />
                  </FieldMini>
                  <FieldMini label="KIND">
                    <Select {...register(`attackGraph.nodes.${idx}.kind`)}>
                      {NODE_KINDS.map((k) => <option key={k}>{k}</option>)}
                    </Select>
                  </FieldMini>
                  <FieldMini label="ICON (emoji)">
                    <Input {...register(`attackGraph.nodes.${idx}.icon`)} placeholder="🔑" className="font-mono" />
                  </FieldMini>
                  <FieldMini label="ENTRY POINT">
                    <Controller
                      control={control}
                      name={`attackGraph.nodes.${idx}.isEntryPoint`}
                      render={({ field }) => (
                        <SegCtrl
                          options={[{ value: "false", label: "NO" }, { value: "true", label: "YES" }]}
                          value={field.value ? "true" : "false"}
                          onChange={(v) => field.onChange(v === "true")}
                        />
                      )}
                    />
                  </FieldMini>
                </div>
                <div className="mt-2">
                  <FieldMini label="SUBLABEL (ARN, hostname, IP)">
                    <Input {...register(`attackGraph.nodes.${idx}.sublabel`)} placeholder="Ej: arn:aws:iam::123456789:role/OrgAdmin" className="font-mono text-[11px]" />
                  </FieldMini>
                </div>
              </CardBlock>
            ))}
            <AddBtn
              onClick={() => appendNode({
                id: `node-${nodeFields.length + 1}`,
                kind: "unknown",
                label: "",
                icon: "?",
                isEntryPoint: false,
              })}
              label="+ AGREGAR NODO"
            />
          </div>
          <ErrorMsg msg={errors.attackGraph?.nodes?.message as string} />
        </FieldRow>

        <FieldRow label="Edges" fieldKey="attackGraph.edges" required
          help="Relaciones del grafo. La transform layer las inicia todas como 'hidden' — se revelan vía efectos de acciones."
          warn="Cada edge necesita source y target que existan en nodes. Verificar IDs."
          full
        >
          <div className="space-y-2">
            {edgeFields.map((field, idx) => (
              <CardBlock key={field.id}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-mono text-[9.5px] tracking-[0.18em] text-white/40">E{String(idx + 1).padStart(2, "0")}</span>
                  <div className="flex-1" />
                  <RemoveBtn onClick={() => removeEdge(idx)} />
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <FieldMini label="ID">
                    <Input {...register(`attackGraph.edges.${idx}.id`)} placeholder="e-okta-role" className="font-mono text-[11px]" />
                  </FieldMini>
                  <FieldMini label="SOURCE (node id)">
                    <Input {...register(`attackGraph.edges.${idx}.source`)} placeholder="okta-prod" className="font-mono text-[11px]" />
                  </FieldMini>
                  <FieldMini label="TARGET (node id)">
                    <Input {...register(`attackGraph.edges.${idx}.target`)} placeholder="org-admin-role" className="font-mono text-[11px]" />
                  </FieldMini>
                  <FieldMini label="KIND">
                    <Select {...register(`attackGraph.edges.${idx}.kind`)}>
                      {EDGE_KINDS.map((k) => <option key={k}>{k}</option>)}
                    </Select>
                  </FieldMini>
                </div>
                <div className="mt-2">
                  <FieldMini label="LABEL (Ej: sts:AssumeRole)">
                    <Input {...register(`attackGraph.edges.${idx}.label`)} placeholder="Ej: stolen session cookie" className="font-mono text-[11px]" />
                  </FieldMini>
                </div>
              </CardBlock>
            ))}
            <AddBtn
              onClick={() => appendEdge({
                id: `edge-${edgeFields.length + 1}`,
                source: "",
                target: "",
                kind: "lateral-movement",
              })}
              label="+ AGREGAR EDGE"
            />
          </div>
          <ErrorMsg msg={errors.attackGraph?.edges?.message as string} />
        </FieldRow>
      </SectionBody>
    </section>
  )
}

// ─── Section 06: Acciones IR ──────────────────────────────────────────────────

function Sec06({ form }: { form: ReturnType<typeof useForm<ScenarioFormData>> }) {
  const { register, control, formState: { errors } } = form
  const { fields, replace } = useFieldArray({ control, name: "actions" })
  const difficulty = useWatch({ control, name: "identity.difficulty" })

  const expectedIds = difficulty === "easy" ? EASY_ACTION_IDS : ACTION_IDS

  // Auto-populate when difficulty changes
  useEffect(() => {
    const current = form.getValues("actions")
    const currentIds = current.map((a) => a.id)
    const allPresent = expectedIds.every((id) => currentIds.includes(id))
    if (!allPresent || current.length !== expectedIds.length) {
      replace(
        expectedIds.map((id) => ({
          id,
          label: "",
          description: "",
          command: "",
          terminalOutput: [{ kind: "output" as const, text: "" }],
          targetNodeId: undefined,
        }))
      )
    }
  }, [difficulty])

  return (
    <section id="actions" className="mb-5">
      <SectionHead
        num="06"
        name="Acciones IR"
        sub="Las acciones genéricas del IR con contenido específico de este escenario. El set de IDs es fijo — solo cambia el contenido."
        meta={`actions · ${expectedIds.length} requeridas para ${difficulty}`}
      />
      <SectionBody>
        <div className="mb-3 p-3 bg-yellow-500/[0.06] border border-yellow-500/35">
          <div className="font-mono text-[10px] tracking-[0.18em] text-yellow-400 mb-1">⚠ ESTO ES LO MÁS PESADO DEL FORM</div>
          <div className="text-[12px] text-white/60">
            Cada acción necesita: label adaptado al rol, descripción, comando real y output del terminal.
            La transform layer aplica los estados iniciales automáticamente.
          </div>
        </div>
        <div className="space-y-2">
          {fields.map((field, idx) => (
            <CardBlock key={field.id}>
              <div className="flex items-center gap-2 mb-3">
                <span className="font-mono text-[9px] tracking-[0.18em] text-white/40">A{String(idx + 1).padStart(2, "0")}</span>
                <span className="font-mono text-[11px] text-green-400 bg-green-500/10 px-2 py-0.5 border border-green-500/25">
                  {field.id}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 mb-2">
                <FieldMini label="LABEL (adaptado al rol y escenario)">
                  <Input {...register(`actions.${idx}.label`)} placeholder="Ej: Evaluar actividad en CloudTrail" />
                </FieldMini>
                <FieldMini label="TARGET NODE ID (opcional · para animación)">
                  <Input {...register(`actions.${idx}.targetNodeId`)} placeholder="Ej: okta-prod" className="font-mono text-[11px]" />
                </FieldMini>
              </div>
              <FieldMini label="DESCRIPTION (qué hace en este escenario, 1 oración)">
                <Input {...register(`actions.${idx}.description`)} placeholder="Ej: Revisar la alerta de CloudTrail por reuso de credenciales SSO en horario inusual." />
              </FieldMini>
              <div className="mt-2">
                <FieldMini label="COMMAND (CLI exacto que tipea el jugador)">
                  <Input {...register(`actions.${idx}.command`)} placeholder="Ej: aws cloudtrail lookup-events --lookup-attributes AttributeKey=EventName,AttributeValue=AssumeRoleWithSAML" className="font-mono text-[11px]" />
                </FieldMini>
              </div>
              <div className="mt-2">
                <FieldMini label='TERMINAL OUTPUT (JSON · ej: [{"kind":"output","text":"Events: 12 in last 6h"}])'>
                  <Textarea
                    {...register(`actions.${idx}.terminalOutput`, {
                      setValueAs: (v) => {
                        if (typeof v === "string") {
                          try { return JSON.parse(v) } catch { return [{ kind: "output", text: v }] }
                        }
                        return v
                      },
                    })}
                    rows={3}
                    className="font-mono text-[11px]"
                    placeholder='[{"kind":"output","text":"Events: 12 in last 6h"},{"kind":"warn","text":"MFA: false · sessionDuration: 43200s"}]'
                    defaultValue={
                      Array.isArray(field.terminalOutput)
                        ? JSON.stringify(field.terminalOutput, null, 2)
                        : ""
                    }
                  />
                </FieldMini>
              </div>
            </CardBlock>
          ))}
        </div>
        <ErrorMsg msg={errors.actions?.message as string} />
      </SectionBody>
    </section>
  )
}

// ─── Section 07: Efectos por acción ──────────────────────────────────────────

function Sec07({ form }: { form: ReturnType<typeof useForm<ScenarioFormData>> }) {
  const { control, formState: { errors } } = form
  const difficulty = useWatch({ control, name: "identity.difficulty" })
  const actions = useWatch({ control, name: "actions" })
  const actionIds = actions?.map((a) => a.id).filter(Boolean) ?? []

  return (
    <section id="effects" className="mb-5">
      <SectionHead
        num="07"
        name="Efectos por acción"
        sub="Qué sucede en el juego al ejecutar cada acción. Incluye: score, node-state, edge-state, unlock-action, chat, game-over."
        meta="actionEffects · 1 entrada por ActionId"
      />
      <SectionBody>
        <div className="mb-3 p-3 bg-[#0a0a10] border border-white/8 font-mono text-[10.5px] text-white/50 leading-[1.7]">
          <div className="text-[9.5px] tracking-[0.22em] text-white/30 mb-2">TIPOS DE EFECTO DISPONIBLES</div>
          {`{ "type": "node-state", "nodeId": "str", "state": "compromised|contained|suspicious..." }\n{ "type": "edge-state", "edgeId": "str", "state": "discovered|active|blocked" }\n{ "type": "score", "delta": 100 }  // correcto: +100/+150 · trampa: -75\n{ "type": "unlock-action", "actionId": "collect-evidence" }\n{ "type": "chat", "message": { "role": "security-lead", "text": "...", "timestamp": "now", "highlight": [] } }\n{ "type": "game-over", "reason": "success" }  // OBLIGATORIO en document-findings\n{ "type": "advance-stage" }`}
        </div>
        <div className="space-y-2">
          {actionIds.filter((id) => id !== "status").map((actionId) => (
            <CardBlock key={actionId}>
              <div className="flex items-center gap-2 mb-2">
                <span className="font-mono text-[10px] text-green-400 bg-green-500/10 px-2 py-0.5 border border-green-500/25">
                  {actionId}
                </span>
                {actionId === "document-findings" && (
                  <span className="font-mono text-[9px] text-yellow-400 tracking-[0.14em]">
                    ⚠ DEBE incluir game-over: success
                  </span>
                )}
              </div>
              <FieldMini label='EFFECTS JSON ARRAY'>
                <Textarea
                  {...form.register(`actionEffects.${actionId as keyof ScenarioFormData["actionEffects"]}`, {
                    setValueAs: (v) => {
                      if (typeof v === "string") {
                        try { return JSON.parse(v) } catch { return [] }
                      }
                      return v
                    },
                  })}
                  rows={4}
                  className="font-mono text-[11px]"
                  placeholder={
                    actionId === "document-findings"
                      ? '[{"type":"score","delta":150},{"type":"game-over","reason":"success"}]'
                      : actionId === "assess-alert"
                      ? '[{"type":"score","delta":100},{"type":"unlock-action","actionId":"collect-evidence"},{"type":"node-state","nodeId":"YOUR-NODE-ID","state":"suspicious"}]'
                      : '[{"type":"score","delta":100},{"type":"unlock-action","actionId":"next-action-id"}]'
                  }
                />
              </FieldMini>
            </CardBlock>
          ))}
        </div>
      </SectionBody>
    </section>
  )
}

// ─── Section 08: Artefactos ───────────────────────────────────────────────────

function Sec08({ form }: { form: ReturnType<typeof useForm<ScenarioFormData>> }) {
  const { register, control, formState: { errors } } = form
  const { fields, append, remove } = useFieldArray({ control, name: "artifacts" })

  return (
    <section id="artifacts" className="mb-5">
      <SectionHead
        num="08"
        name="Artefactos"
        sub="Documentos que el jugador puede examinar: logs, políticas, timelines. 2 artefactos recomendados. Junior: 2 con visibleOnStart=true."
        meta="artifacts · 1-6"
      />
      <SectionBody>
        <div className="space-y-2">
          {fields.map((field, idx) => (
            <CardBlock key={field.id}>
              <div className="flex items-center gap-2 mb-3">
                <span className="font-mono text-[9.5px] tracking-[0.18em] text-white/40">ART {String(idx + 1).padStart(2, "0")}</span>
                <div className="flex-1" />
                <RemoveBtn onClick={() => remove(idx)} />
              </div>
              <div className="grid grid-cols-3 gap-2 mb-2">
                <FieldMini label="ID (kebab-case)">
                  <Input {...register(`artifacts.${idx}.id`)} placeholder="cloudtrail-log-01" className="font-mono text-[11px]" />
                </FieldMini>
                <FieldMini label="KIND">
                  <Select {...register(`artifacts.${idx}.kind`)}>
                    {ARTIFACT_KINDS.map((k) => <option key={k}>{k}</option>)}
                  </Select>
                </FieldMini>
                <FieldMini label="VISIBLE ON START">
                  <Controller
                    control={control}
                    name={`artifacts.${idx}.visibleOnStart`}
                    render={({ field }) => (
                      <SegCtrl
                        options={[{ value: "false", label: "OCULTO" }, { value: "true", label: "VISIBLE" }]}
                        value={field.value ? "true" : "false"}
                        onChange={(v) => field.onChange(v === "true")}
                      />
                    )}
                  />
                </FieldMini>
              </div>
              <FieldMini label="TITLE">
                <Input {...register(`artifacts.${idx}.title`)} placeholder="Ej: CloudTrail · AssumeRoleWithSAML events" />
              </FieldMini>
              <div className="mt-2">
                <FieldMini label="CONTENT (logs realistas · máx 2 líneas visibles)">
                  <Textarea {...register(`artifacts.${idx}.content`)} rows={3} className="font-mono text-[11px]" placeholder={`2026-05-03T03:42:18Z AssumeRoleWithSAML sourceIP=185.220.101.47 user=j.duarte@veritas.io\nMFA=false sessionDuration=43200s responseElements=AssumedRoleUser/OrgAdmin`} />
                </FieldMini>
              </div>
            </CardBlock>
          ))}
          <AddBtn
            onClick={() => append({ id: `artifact-${fields.length + 1}`, kind: "cloudtrail", title: "", content: "", visibleOnStart: false })}
            label="+ AGREGAR ARTEFACTO"
          />
        </div>
        <ErrorMsg msg={errors.artifacts?.message as string} />
      </SectionBody>
    </section>
  )
}

// ─── Section 09: Eventos del atacante ────────────────────────────────────────

function Sec09({ form }: { form: ReturnType<typeof useForm<ScenarioFormData>> }) {
  const { register, control, formState: { errors } } = form
  const { fields, append, remove } = useFieldArray({ control, name: "attackerEvents" })

  return (
    <section id="events" className="mb-5">
      <SectionHead
        num="09"
        name="Eventos del atacante"
        sub="El atacante no se queda quieto. Exactamente 2 eventos recomendados. Crean presión — NO revelan info que el jugador no descubrió."
        meta="attackerEvents · 1-3"
      />
      <SectionBody>
        <div className="mb-3 p-2.5 bg-yellow-500/[0.06] border border-yellow-500/35 font-mono text-[10px] tracking-[0.12em] text-yellow-400">
          ⚠ KNOWLEDGE FENCE — Los chat messages en effects NO pueden mencionar nodos/IPs que el jugador no descubrió aún.
        </div>
        <div className="space-y-2">
          {fields.map((field, idx) => (
            <CardBlock key={field.id}>
              <div className="flex items-center gap-2 mb-3">
                <span className="font-mono text-[9.5px] tracking-[0.18em] text-white/40">EVT {String(idx + 1).padStart(2, "0")}</span>
                <div className="flex-1" />
                <RemoveBtn onClick={() => remove(idx)} />
              </div>
              <div className="grid grid-cols-3 gap-2 mb-2">
                <FieldMini label="ID">
                  <Input {...register(`attackerEvents.${idx}.id`)} placeholder="evt-lateral-move" className="font-mono text-[11px]" />
                </FieldMini>
                <FieldMini label="TRIGGER AFTER (segundos)">
                  <Input {...register(`attackerEvents.${idx}.triggerAfterSeconds`, { valueAsNumber: true })} type="number" placeholder="180" className="font-mono" />
                </FieldMini>
                <FieldMini label="TRIGGER IF STAGE">
                  <Select {...register(`attackerEvents.${idx}.triggerIfStageIs`)}>
                    <option value="">— cualquier stage —</option>
                    {STAGE_IDS.map((s) => <option key={s}>{s}</option>)}
                  </Select>
                </FieldMini>
              </div>
              <FieldMini label='EFFECTS JSON ARRAY'>
                <Textarea
                  {...form.register(`attackerEvents.${idx}.effects`, {
                    setValueAs: (v) => {
                      if (typeof v === "string") {
                        try { return JSON.parse(v) } catch { return [] }
                      }
                      return v
                    },
                  })}
                  rows={4}
                  className="font-mono text-[11px]"
                  placeholder='[{"type":"threat","delta":20},{"type":"chat","message":{"role":"cloud-ops","text":"Veo GetObject ×4812. ¿Bloqueo?","timestamp":"now","highlight":["GetObject","bloqueo"]}}]'
                />
              </FieldMini>
            </CardBlock>
          ))}
          <AddBtn
            onClick={() => append({ id: `evt-${fields.length + 1}`, triggerAfterSeconds: 120, effects: [] })}
            label="+ AGREGAR EVENTO"
          />
        </div>
        <ErrorMsg msg={errors.attackerEvents?.message as string} />
      </SectionBody>
    </section>
  )
}

// ─── Section 10: Sistema de trampas ──────────────────────────────────────────

function Sec10({ form }: { form: ReturnType<typeof useForm<ScenarioFormData>> }) {
  const { register, control, watch } = form
  const difficulty = useWatch({ control, name: "identity.difficulty" })
  const actions = useWatch({ control, name: "actions" })
  const trapMap = watch("trapMap")
  const actionIds = (actions ?? []).map((a) => a.id).filter((id) => id && id !== "status")

  const trapCount = difficulty === "easy" ? "1" : difficulty === "medium" ? "2-3" : "3-4"

  function isTrap(actionId: string): boolean {
    return !!(trapMap as Record<string, unknown>)?.[actionId]
  }

  function toggleTrap(actionId: string) {
    const current = form.getValues("trapMap") as Record<string, unknown>
    if (current?.[actionId]) {
      const { [actionId]: _, ...rest } = current
      form.setValue("trapMap", rest as ScenarioFormData["trapMap"])
    } else {
      form.setValue("trapMap", {
        ...current,
        [actionId]: { archetype: "T1", deliveryMode: "A", stageId: "investigation" },
      } as ScenarioFormData["trapMap"])
    }
  }

  return (
    <section id="traps" className="mb-5">
      <SectionHead
        num="10"
        name="Sistema de trampas"
        sub="Acciones que parecen correctas pero evalúan sesgos cognitivos. El corazón didáctico del challenge."
        meta={`trapMap · ${trapCount} trampas para ${difficulty}`}
      />
      <SectionBody>
        <div className="mb-3 p-3 bg-yellow-500/[0.06] border border-yellow-500/35">
          <div className="font-mono text-[10px] tracking-[0.18em] text-yellow-400 mb-1">⚠ REGLA CRÍTICA</div>
          <div className="text-[12px] text-white/60">
            {difficulty === "easy" ? "1 trampa" : difficulty === "medium" ? "2-3 trampas" : "3-4 trampas"} para dificultad {difficulty}. Cada trampa debe tener un ActionId que exista en la sección 06.
          </div>
        </div>
        <div className="space-y-2">
          {actionIds.map((actionId) => {
            const trap = (trapMap as Record<string, { archetype?: string; deliveryMode?: string; stageId?: string; socialTrigger?: string }>)?.[actionId]
            const active = isTrap(actionId)

            return (
              <CardBlock key={actionId} className={cn(active ? "border-yellow-500/35 bg-gradient-to-b from-yellow-500/[0.06] to-[#0a0a10]" : "")}>
                <div className="flex items-center gap-3 mb-2">
                  <span className="font-mono text-[11px] text-white/60">{actionId}</span>
                  <button
                    type="button"
                    onClick={() => toggleTrap(actionId)}
                    className={cn(
                      "ml-auto px-3 py-1 font-mono text-[10px] tracking-[0.14em] border transition-all",
                      active
                        ? "border-yellow-500/40 bg-yellow-500/10 text-yellow-400"
                        : "border-white/14 text-white/40 hover:border-white/30 hover:text-white/60"
                    )}
                  >
                    {active ? "⚠ TRAMPA ACTIVA" : "MARCAR COMO TRAMPA"}
                  </button>
                </div>

                {active && trap && (
                  <div className="space-y-2 pt-2 border-t border-yellow-500/20">
                    <div className="grid grid-cols-2 gap-2">
                      <FieldMini label="ARQUETIPO">
                        <Controller
                          control={control}
                          name={`trapMap.${actionId as keyof ScenarioFormData["trapMap"]}.archetype`}
                          render={({ field }) => (
                            <Select value={field.value} onChange={(e) => field.onChange(e.target.value)}>
                              {TRAP_ARCHETYPES.map((a) => (
                                <option key={a} value={a}>{a}: {TRAP_ARCHETYPE_LABELS[a]?.split(" — ")[0]}</option>
                              ))}
                            </Select>
                          )}
                        />
                      </FieldMini>
                      <FieldMini label="MODO DE ENTREGA">
                        <Controller
                          control={control}
                          name={`trapMap.${actionId as keyof ScenarioFormData["trapMap"]}.deliveryMode`}
                          render={({ field }) => (
                            <SegCtrl
                              options={[
                                { value: "A", label: "A · SILENT" },
                                { value: "B", label: "B · SOCIAL" },
                                { value: "C", label: "C · EVENT" },
                              ]}
                              value={field.value ?? "A"}
                              onChange={field.onChange}
                              amber
                            />
                          )}
                        />
                      </FieldMini>
                    </div>
                    <FieldMini label="STAGE ID (en qué etapa aparece)">
                      <Controller
                        control={control}
                        name={`trapMap.${actionId as keyof ScenarioFormData["trapMap"]}.stageId`}
                        render={({ field }) => (
                          <Select value={field.value} onChange={(e) => field.onChange(e.target.value)}>
                            {STAGE_IDS.map((s) => <option key={s}>{s}</option>)}
                          </Select>
                        )}
                      />
                    </FieldMini>
                    {trap.deliveryMode === "B" && (
                      <FieldMini label="SOCIAL TRIGGER · el mensaje que empuja la trampa (MODO B requerido)">
                        <Textarea
                          {...register(`trapMap.${actionId as keyof ScenarioFormData["trapMap"]}.socialTrigger` as never)}
                          rows={2}
                          placeholder="Ej: security-lead → Cortemos las sesiones ya. Si el regulador pregunta a las 9 quiero decir contained."
                          className="font-mono text-[11px]"
                        />
                      </FieldMini>
                    )}
                    {trap.archetype && (
                      <div className="font-mono text-[10px] text-yellow-400/70">
                        {TRAP_ARCHETYPE_LABELS[trap.archetype]}
                      </div>
                    )}
                  </div>
                )}
              </CardBlock>
            )
          })}
        </div>
      </SectionBody>
    </section>
  )
}

// ─── Section 11: Feedback didáctico ──────────────────────────────────────────

function Sec11({ form }: { form: ReturnType<typeof useForm<ScenarioFormData>> }) {
  const { register, control } = form
  const actions = useWatch({ control, name: "actions" })
  const actionIds = (actions ?? []).map((a) => a.id).filter((id) => id && id !== "status")

  return (
    <section id="feedback" className="mb-5">
      <SectionHead
        num="11"
        name="Feedback didáctico"
        sub="Qué se le dice al jugador en el debrief por cada decisión. Explica por qué fue correcta o prematura."
        meta="actionFeedback · 1 por ActionId"
      />
      <SectionBody>
        <div className="space-y-2">
          {actionIds.map((actionId) => (
            <CardBlock key={actionId}>
              <div className="font-mono text-[11px] text-green-400 bg-green-500/10 px-2 py-0.5 border border-green-500/25 inline-block mb-3">
                {actionId}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <FieldMini label="CORRECT FEEDBACK (por qué fue bien)">
                  <Textarea
                    {...register(`actionFeedback.${actionId as keyof ScenarioFormData["actionFeedback"]}.correctFeedback` as never)}
                    rows={2}
                    placeholder="Ej: Triagear primero te dio el IP de origen — sin esto, contenías a ciegas."
                  />
                </FieldMini>
                <FieldMini label="PREMATURE FEEDBACK (error si se saltea)">
                  <Textarea
                    {...register(`actionFeedback.${actionId as keyof ScenarioFormData["actionFeedback"]}.prematureFeedback` as never)}
                    rows={2}
                    placeholder="Ej: Saltaste el triage. Vas a contener sin saber qué role asumió."
                  />
                </FieldMini>
                <FieldMini label="SKILL TESTED">
                  <Input
                    {...register(`actionFeedback.${actionId as keyof ScenarioFormData["actionFeedback"]}.skillTested` as never)}
                    placeholder="Ej: Metodología · IR Process"
                  />
                </FieldMini>
              </div>
            </CardBlock>
          ))}
        </div>
      </SectionBody>
    </section>
  )
}

// ─── Section 12: Secuencia óptima ────────────────────────────────────────────

function Sec12({ form }: { form: ReturnType<typeof useForm<ScenarioFormData>> }) {
  const { control, formState: { errors } } = form
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "optimalSequence" as never,
  })
  const actions = useWatch({ control, name: "actions" })
  const actionIds = (actions ?? []).map((a) => a.id).filter((id) => id && id !== "status")
  const sequence = form.watch("optimalSequence") ?? []

  return (
    <section id="sequence" className="mb-5">
      <SectionHead
        num="12"
        name="Secuencia óptima"
        sub="El orden ideal de acciones. La IA usa esto para calcular la dimensión 'methodology' del SkillProfile. Debe incluir document-findings."
        meta="optimalSequence · 5-10 ActionIds"
      />
      <SectionBody>
        <div className="mb-3">
          <div className="font-mono text-[9.5px] tracking-[0.22em] text-white/40 mb-2">SECUENCIA ACTUAL</div>
          {sequence.length === 0 ? (
            <div className="font-mono text-[11px] text-white/30 italic">— sin acciones definidas aún —</div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {sequence.map((id, idx) => (
                <span key={idx} className="flex items-center gap-1">
                  <span className={cn(
                    "inline-flex items-center gap-1 px-2 py-1 font-mono text-[10.5px] border",
                    id === "document-findings"
                      ? "bg-green-500/15 border-green-500/40 text-green-400"
                      : "bg-[#0a0a10] border-white/14 text-white/90"
                  )}>
                    <span className="text-white/30 text-[9px]">{idx + 1}</span>
                    {id as string}
                    <button
                      type="button"
                      onClick={() => {
                        const curr = form.getValues("optimalSequence")
                        form.setValue("optimalSequence", curr.filter((_, i) => i !== idx))
                      }}
                      className="text-white/20 hover:text-red-400 ml-0.5"
                    >×</button>
                  </span>
                  {idx < sequence.length - 1 && <span className="text-white/20">→</span>}
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="font-mono text-[9.5px] tracking-[0.22em] text-white/40 mb-2">AGREGAR ACCIÓN A LA SECUENCIA</div>
          <div className="flex flex-wrap gap-1.5">
            {actionIds
              .filter((id) => !(sequence as string[]).includes(id))
              .map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    const curr = form.getValues("optimalSequence") ?? []
                    form.setValue("optimalSequence", [...curr, id])
                  }}
                  className="px-2 py-1 font-mono text-[10px] border border-dashed border-white/22 text-white/50 hover:border-green-500 hover:text-green-400 transition-all"
                >
                  + {id}
                </button>
              ))}
          </div>
        </div>

        {!(sequence as string[]).includes("document-findings") && sequence.length > 0 && (
          <div className="mt-2 font-mono text-[10px] text-red-400">
            ⚠ La secuencia debe incluir "document-findings" como acción terminal
          </div>
        )}
        <ErrorMsg msg={errors.optimalSequence?.message as string} />
      </SectionBody>
    </section>
  )
}

// ─── Main form ────────────────────────────────────────────────────────────────

export function ScenarioBuilderForm() {
  const router = useRouter()
  const [activeSection, setActiveSection] = useState("identity")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<ScenarioFormData>({
    resolver: zodResolver(scenarioFormSchema),
    defaultValues: defaultScenarioFormData(),
    mode: "onChange",
  })

  const { formState: { errors } } = form

  function scrollToSection(id: string) {
    setActiveSection(id)
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  async function handleSubmit() {
    const isValid = await form.trigger()
    if (!isValid) {
      toast.error("Hay errores de validación. Revisá las secciones marcadas en rojo.")
      return
    }

    const data = form.getValues()
    setIsSubmitting(true)

    try {
      const res = await fetch("/api/admin/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      const json = await res.json()

      if (!res.ok || !json.success) {
        toast.error(json.error?.message ?? "Error al guardar el scenario.")
        return
      }

      toast.success(`Challenge curado guardado: ${json.data.slug}`)
      router.push("/admin/scenarios")
    } catch (err) {
      console.error("[ScenarioBuilderForm] submit", err)
      toast.error("Error inesperado. Revisá la consola.")
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleSaveDraft() {
    const data = form.getValues()
    localStorage.setItem("scenario-draft", JSON.stringify(data))
    toast.success("Draft guardado en localStorage.")
  }

  // Track active section on scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id)
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px" }
    )

    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [])

  const errorKeys = Object.keys(errors)
  const filledCount = SECTIONS.filter(({ key }) => !errors[key]).length

  return (
    <div className="h-screen flex flex-col bg-[#060608] text-white overflow-hidden relative">
      {/* Ambient background */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.02) 1px, transparent 1px)`,
            backgroundSize: "48px 48px",
            maskImage: "radial-gradient(ellipse at 50% 30%, black 30%, transparent 90%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: "radial-gradient(ellipse at 100% 0%, rgba(34,197,94,.04), transparent 50%), radial-gradient(ellipse at 0% 100%, rgba(249,115,22,.03), transparent 55%)",
          }}
        />
      </div>

      <Topbar isDraft={errorKeys.length > 0 || !form.formState.isSubmitted} />

      {/* 3-column body */}
      <div className="flex flex-1 overflow-hidden relative z-10">
        <div className="w-60 shrink-0">
          <Rail
            active={activeSection}
            errors={errors as Record<string, unknown>}
            onNavigate={scrollToSection}
            filledCount={filledCount}
          />
        </div>

        {/* Main form body */}
        <main className="flex-1 overflow-y-auto px-7 py-5 pb-20 scroll-smooth">
          <Sec01 form={form} />
          <Sec02 form={form} />
          <Sec03 form={form} />
          <Sec04 form={form} />
          <Sec05 form={form} />
          <Sec06 form={form} />
          <Sec07 form={form} />
          <Sec08 form={form} />
          <Sec09 form={form} />
          <Sec10 form={form} />
          <Sec11 form={form} />
          <Sec12 form={form} />
        </main>

        <div className="w-80 shrink-0">
          <AuxPanel
            errors={errors as Record<string, unknown>}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
            onDryRun={() => toast.info("Dry-run — próximamente.")}
          />
        </div>
      </div>

      <Footer
        errors={errors as Record<string, unknown>}
        isSubmitting={isSubmitting}
        onSaveDraft={handleSaveDraft}
        onSubmit={handleSubmit}
      />
    </div>
  )
}
