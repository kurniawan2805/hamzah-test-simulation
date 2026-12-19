import { Send, TriangleAlert } from "lucide-react"
import { useEffect, useRef } from "react"

interface FinishConfirmDialogProps {
  open: boolean
  answeredCount: number
  totalQuestions: number
  flaggedCount: number
  onCancel: () => void
  onConfirm: () => void
}

/**
 * Confirmation shown before a manual submit. Timeout submits bypass this
 * dialog on purpose: when time runs out the exam must lock immediately.
 */
export function FinishConfirmDialog({ open, answeredCount, totalQuestions, flaggedCount, onCancel, onConfirm }: FinishConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    cancelRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, onCancel])

  if (!open) return null

  const unansweredCount = totalQuestions - answeredCount

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-sm" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="finish-confirm-title"
        aria-describedby="finish-confirm-description"
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-7"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="grid size-12 place-items-center rounded-2xl bg-[#FFF7E8] text-[#9A7B2D]">
          <TriangleAlert size={24} aria-hidden="true" />
        </span>
        <h2 id="finish-confirm-title" className="mt-4 text-xl font-bold text-slate-900">Kirim jawaban sekarang?</h2>
        <p id="finish-confirm-description" className="mt-2 text-sm leading-6 text-slate-600">
          Terjawab <strong className="text-slate-900">{answeredCount} dari {totalQuestions} soal</strong>
          {unansweredCount > 0 ? <> — masih ada <strong className="text-red-700">{unansweredCount} soal kosong</strong></> : null}
          {flaggedCount > 0 ? <> dan <strong className="text-slate-900">{flaggedCount} soal ditandai ragu</strong></> : null}
          . Setelah dikirim, jawaban tidak bisa diubah lagi.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-5 text-sm font-bold text-slate-700 transition-transform hover:bg-slate-50 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059]"
          >
            Kembali mengerjakan
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#006C35] px-5 text-sm font-bold text-white transition-transform hover:bg-[#00572B] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059]"
          >
            <Send size={16} aria-hidden="true" /> Ya, kirim
          </button>
        </div>
      </div>
    </div>
  )
}
