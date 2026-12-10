import { useState, useEffect, useMemo } from 'react'
import type { ScriptBlock } from '../types'

interface Props {
  script: ScriptBlock[]
  onSave: (script: ScriptBlock[]) => Promise<void>
  onRegenerate: () => Promise<void>
  regenerating: boolean
}

export default function ScriptEditor({ script, onSave, onRegenerate, regenerating }: Props) {
  const [blocks, setBlocks] = useState(script)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  // Sincronizar automáticamente cuando el backend devuelve un guion nuevo tras "Reescribir"
  useEffect(() => {
    setBlocks(script)
    setDirty(false)
  }, [script])

  // 1. Recuento real de palabras de todos los bloques
  const totalWords = useMemo(() => {
    return blocks.reduce((acc, b) => {
      return acc + (b.text ? b.text.trim().split(/\s+/).filter(Boolean).length : 0)
    }, 0)
  }, [blocks])

  // 2. Cálculo real según la velocidad de Álvaro en Azure (+6% -> 2.45 palabras/segundo)
  const totalSeconds = useMemo(() => {
    return Math.round(totalWords / 2.45)
  }, [totalWords])

  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  const formattedTime = `${mins}m ${secs < 10 ? '0' : ''}${secs}s`

  const updateText = (id: string, text: string) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, text } : b)))
    setDirty(true)
  }

  const save = async () => {
    setSaving(true)
    try {
      await onSave(blocks)
      setDirty(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-3 flex-wrap">
        <button
          onClick={onRegenerate}
          disabled={regenerating}
          className="bg-signal text-ink font-medium text-sm px-3 py-1.5 rounded-md disabled:opacity-40 hover:brightness-110 transition cursor-pointer"
        >
          {regenerating ? 'Reescribiendo...' : 'Reescribir'}
        </button>

        {/* Muestra la duración real formateada (ej: 18m 48s) y el conteo de palabras */}
        <span className="font-mono text-xs text-muted">
          <strong className="text-signal font-semibold">{formattedTime} real</strong> · {totalWords.toLocaleString()} palabras
        </span>

        {dirty && (
          <button
            onClick={save}
            disabled={saving}
            className="font-mono text-xs text-signal hover:underline ml-auto disabled:opacity-40 cursor-pointer"
          >
            {saving ? 'guardando...' : 'guardar cambios'}
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {blocks.map((block) => {
          const wordsInBlock = block.text ? block.text.trim().split(/\s+/).filter(Boolean).length : 0
          // Tiempo individual exacto del bloque a 2.45 palabras/segundo
          const blockSeconds = Math.max(1, Math.round(wordsInBlock / 2.45))

          return (
            <div key={block.id} className="border border-line rounded-md bg-panel-raised p-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-mono text-xs text-muted">bloque {block.order}</span>
                <span className="font-mono text-xs text-muted">
                  <span className="text-signal font-mono font-medium">{blockSeconds}s</span> ({wordsInBlock} pal.)
                </span>
              </div>
              <textarea
                value={block.text}
                onChange={(e) => updateText(block.id, e.target.value)}
                rows={2}
                className="w-full bg-transparent outline-none resize-none text-sm leading-relaxed"
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}