import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './app'
import { useExamStore } from './store/exam-store'

// jsdom lacks these browser APIs used by the chart/router.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as typeof ResizeObserver
window.scrollTo = vi.fn()

function resetDemoState(role: 'user' | 'admin', tier: string) {
  localStorage.clear()
  localStorage.setItem('hamza_demo_role', role)
  localStorage.setItem('hamza_demo_tier', tier)
  useExamStore.setState({
    activeExamId: null,
    startedAt: null,
    endsAt: null,
    submittedAt: null,
    currentIndex: 0,
    answers: {},
    bookmarks: [],
    viewedQuestionIds: [],
    audioPlays: {},
    history: [],
    customQuestions: [],
    demoAiStudySessions: {},
    demoAiStudyUsage: null,
  })
  window.history.pushState({}, '', '/')
}

describe('demo app flow (local dev: no Clerk, no PostHog)', () => {
  beforeEach(() => {
    resetDemoState('admin', 'vip_plus')
  })

  it('dashboard, tabs, exam, results, review, and history all work', { timeout: 30_000 }, async () => {
    render(<App />)

    // Dashboard renders in demo mode without any sign-in wall.
    expect(await screen.findByRole('button', { name: /Mulai simulasi/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Format Ujian/ })).toBeInTheDocument()
    expect(screen.getByText('Total Sesi')).toBeInTheDocument()

    // AI discussion tab (lazy chunk) opens for admin/VIP+.
    fireEvent.click(screen.getByRole('button', { name: /Diskusi AI/ }))
    expect(await screen.findByText('Materi, kuis, dan diskusi satu topik.')).toBeInTheDocument()
    expect(screen.getByText('Huruf Jar')).toBeInTheDocument()

    // AI study flow: topic -> lesson -> quiz -> graded result.
    fireEvent.click(screen.getByRole('button', { name: /Huruf Jar/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Mulai belajar topik ini/ }))
    expect(await screen.findByRole('button', { name: /Mulai kuis 5 soal/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Mulai kuis 5 soal/ }))
    for (let i = 0; i < 5; i++) {
      const quizQuestion = await waitFor(() => {
        const el = document.querySelector('div[dir="rtl"] h4')
        expect(el).not.toBeNull()
        return el as HTMLElement
      })
      const quizOptions = within(quizQuestion.closest('div[dir="rtl"]') as HTMLElement).getAllByRole('button')
      fireEvent.click(quizOptions[0])
      if (i < 4) fireEvent.click(screen.getByRole('button', { name: /Berikutnya/ }))
    }
    fireEvent.click(screen.getByRole('button', { name: /Kumpulkan jawaban/ }))
    expect(await screen.findByText('Skor kuis')).toBeInTheDocument()

    // Admin tabs (lazy chunks) open.
    fireEvent.click(screen.getByRole('button', { name: /History Semua User/ }))
    expect(await screen.findByText('History Semua User', { selector: 'h2' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Manajemen User/ }))
    expect(await screen.findByText('Manajemen User & Hak Akses')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Input & Revisi Soal/ }))
    expect(await screen.findByText('Input & Revisi Soal Bahasa Arab')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Upload Bundle Soal/ }))
    expect(await screen.findByText('Import Bundle Ujian Baru')).toBeInTheDocument()

    // Exam flow: instructions -> start -> answer/bookmark/navigate -> finish.
    fireEvent.click(screen.getByRole('button', { name: /Format Ujian/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Mulai simulasi/ }))
    expect(await screen.findByText('Petunjuk simulasi ujian')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Saya siap, mulai ujian/ }))
    expect(await screen.findByRole('button', { name: /Finish Test/ })).toBeInTheDocument()
    expect(screen.getByText(/^\d{2}:\d{2}$/)).toBeInTheDocument()

    const question = document.querySelector('div[dir="rtl"]')
    expect(question).not.toBeNull()
    const options = within(question as HTMLElement).getAllByRole('button')
    expect(options.length).toBeGreaterThanOrEqual(4)
    fireEvent.click(options[0])

    fireEvent.click(screen.getAllByRole('button', { name: /Tandai Ragu/ })[0])
    expect((await screen.findAllByRole('button', { name: /Ragu-ragu/ })).length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: /Berikutnya/ }))
    await waitFor(() => expect(useExamStore.getState().currentIndex).toBe(1))
    fireEvent.click(screen.getByRole('button', { name: /Sebelumnya/ }))
    await waitFor(() => expect(useExamStore.getState().currentIndex).toBe(0))

    // Session survives in the persisted store (refresh/resume source).
    expect(useExamStore.getState().activeExamId).not.toBeNull()
    expect(Object.keys(useExamStore.getState().answers)).toHaveLength(1)

    // Manual finish asks for confirmation first, showing unanswered count.
    fireEvent.click(screen.getByRole('button', { name: /Finish Test/ }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getByText(/soal kosong/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Kembali mengerjakan/ }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: /Finish Test/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Ya, kirim/ }))
    expect(await screen.findByText('Hasil latihanmu')).toBeInTheDocument()
    expect(screen.getByText(/CEFR/)).toBeInTheDocument()
    expect(screen.getByText('Performa per seksi')).toBeInTheDocument()

    // Review shows explanations after finishing.
    fireEvent.click(screen.getByRole('link', { name: /Tinjau pembahasan/ }))
    expect(await screen.findByText('Jawaban dan pembahasan')).toBeInTheDocument()
    expect(screen.getAllByText(/Pembahasan:/).length).toBeGreaterThan(0)

    // Back to dashboard: history contains the finished session.
    fireEvent.click(screen.getByRole('link', { name: /Kembali ke hasil/ }))
    fireEvent.click(await screen.findByRole('link', { name: /Dashboard/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Riwayat Saya/ }))
    expect(await screen.findByText('Riwayat Ujian Saya')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Lihat Pembahasan/ })).toBeInTheDocument()
  })
})
