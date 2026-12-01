import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import './Nonogram.css'

type Difficulty = 'easy' | 'medium' | 'hard'
type CellState = 0 | 1 | 2
type PaintAction = { pointerId: number; nextState: CellState }
type Puzzle = {
  solution: boolean[][]
  rowClues: number[][]
  columnClues: number[][]
  filledCount: number
}

const difficulties: { id: Difficulty; label: string; density: number }[] = [
  { id: 'easy', label: 'Könnyű', density: 0.34 },
  { id: 'medium', label: 'Közepes', density: 0.45 },
  { id: 'hard', label: 'Nehéz', density: 0.56 },
]

const sizes = [10, 15, 20, 25]

function getRuns(line: boolean[]): number[] {
  const runs: number[] = []
  let length = 0

  for (const filled of line) {
    if (filled) {
      length += 1
    } else if (length > 0) {
      runs.push(length)
      length = 0
    }
  }

  if (length > 0) runs.push(length)
  return runs.length > 0 ? runs : [0]
}

function createPuzzle(size: number, difficulty: Difficulty): Puzzle {
  const level = difficulties.find((item) => item.id === difficulty)
  if (!level) throw new Error(`Unknown nonogram difficulty: ${difficulty}`)
  const density = level.density
  const solution = Array.from({ length: size }, () => (
    Array.from({ length: size }, () => Math.random() < density)
  ))
  let filledCount = solution.reduce((sum, row) => sum + row.filter(Boolean).length, 0)

  if (filledCount === 0) {
    const row = Math.floor(Math.random() * size)
    const column = Math.floor(Math.random() * size)
    solution[row][column] = true
    filledCount = 1
  }

  const rowClues = solution.map(getRuns)
  const columnClues = Array.from({ length: size }, (_, column) => (
    getRuns(solution.map((row) => row[column]))
  ))

  return { solution, rowClues, columnClues, filledCount }
}

function createEmptyGrid(size: number): CellState[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => 0))
}

function isSolved(cells: CellState[][], puzzle: Puzzle): boolean {
  const rowMatches = cells.every((row, index) => (
    JSON.stringify(getRuns(row.map((cell) => cell === 1))) === JSON.stringify(puzzle.rowClues[index])
  ))
  const columnMatches = cells.every((_, column) => (
    JSON.stringify(getRuns(cells.map((row) => row[column] === 1))) === JSON.stringify(puzzle.columnClues[column])
  ))

  return rowMatches && columnMatches
}

function formatTime(seconds: number): string {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

function Nonogram() {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [size, setSize] = useState(10)
  const [puzzle, setPuzzle] = useState(() => createPuzzle(10, 'easy'))
  const [cells, setCells] = useState<CellState[][]>(() => createEmptyGrid(10))
  const [seconds, setSeconds] = useState(0)
  const [started, setStarted] = useState(false)
  const [completed, setCompleted] = useState(false)
  const paintAction = useRef<PaintAction | null>(null)
  const markedCount = cells.reduce((sum, row) => sum + row.filter((cell) => cell === 1).length, 0)
  const cellSize = size >= 25 ? 21 : size >= 20 ? 24 : size >= 15 ? 28 : 33
  const rowClueWidth = Math.max(48, Math.max(...puzzle.rowClues.map((clue) => clue.length)) * 14 + 12)
  const clueHeight = Math.max(42, Math.max(...puzzle.columnClues.map((clue) => clue.length)) * 16 + 8)

  useEffect(() => {
    if (!started || completed) return
    const timer = window.setInterval(() => setSeconds((elapsed) => elapsed + 1), 1000)
    return () => window.clearInterval(timer)
  }, [started, completed])

  useEffect(() => {
    const stopPainting = () => {
      paintAction.current = null
    }
    window.addEventListener('pointerup', stopPainting)
    window.addEventListener('pointercancel', stopPainting)
    return () => {
      window.removeEventListener('pointerup', stopPainting)
      window.removeEventListener('pointercancel', stopPainting)
    }
  }, [])

  function startNewPuzzle(nextDifficulty = difficulty, nextSize = size) {
    paintAction.current = null
    setDifficulty(nextDifficulty)
    setSize(nextSize)
    setPuzzle(createPuzzle(nextSize, nextDifficulty))
    setCells(createEmptyGrid(nextSize))
    setSeconds(0)
    setStarted(false)
    setCompleted(false)
  }

  function setCell(rowIndex: number, columnIndex: number, nextState: CellState) {
    if (cells[rowIndex][columnIndex] === nextState) return
    const next = cells.map((row) => [...row])
    next[rowIndex][columnIndex] = nextState
    setCells(next)
    setStarted(true)
    const solved = isSolved(next, puzzle)
    setCompleted(solved)
    if (solved) paintAction.current = null
  }

  function toggleFilled(rowIndex: number, columnIndex: number) {
    setCell(rowIndex, columnIndex, cells[rowIndex][columnIndex] === 1 ? 0 : 1)
  }

  function startPainting(rowIndex: number, columnIndex: number, event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 && event.button !== 2) return
    event.preventDefault()
    const current = cells[rowIndex][columnIndex]
    const nextState = event.button === 0
      ? current === 1 ? 0 : 1
      : current === 2 ? 0 : 2
    paintAction.current = { pointerId: event.pointerId, nextState }
    setCell(rowIndex, columnIndex, nextState)
  }

  function continuePainting(rowIndex: number, columnIndex: number, pointerId: number) {
    const action = paintAction.current
    if (action?.pointerId === pointerId) setCell(rowIndex, columnIndex, action.nextState)
  }

  const statusText = completed
    ? 'Szép munka, megoldottad a nonogramot!'
    : started
      ? 'A sorok és oszlopok számai mutatják a kitöltött mezők csoportjait.'
      : 'Jelöld a kitöltött mezőket a sorok és oszlopok számai alapján.'

  return (
    <section className={`nonogram-section theme-${difficulty}`} aria-labelledby="nonogram-title">
      <div className="nonogram-intro">
        <p className="eyebrow"><span aria-hidden="true">▦</span> Véletlenszerű fejtörő</p>
        <h1 id="nonogram-title">Nonogram<span className="title-dot">.</span></h1>
        <p className="intro-copy">Fejtsd meg a képet a sorok és oszlopok számai alapján.</p>
      </div>

      <div className="nonogram-layout">
        <section className="nonogram-panel" aria-label="Nonogram játék">
          <div className="nonogram-controls">
            <div className="nonogram-control-group">
              <span className="nonogram-control-label">Nehézség</span>
              <div className="nonogram-tabs" aria-label="Nehézségi fokozat">
                {difficulties.map((level) => (
                  <button
                    className={`nonogram-tab${difficulty === level.id ? ' active' : ''}`}
                    key={level.id}
                    type="button"
                    aria-pressed={difficulty === level.id}
                    onClick={() => startNewPuzzle(level.id)}
                  >
                    {level.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="nonogram-control-group">
              <span className="nonogram-control-label">Tábla mérete</span>
              <div className="nonogram-tabs size-tabs" aria-label="Tábla mérete">
                {sizes.map((nextSize) => (
                  <button
                    className={`nonogram-tab${size === nextSize ? ' active' : ''}`}
                    key={nextSize}
                    type="button"
                    aria-pressed={size === nextSize}
                    onClick={() => startNewPuzzle(difficulty, nextSize)}
                  >
                    {nextSize}×{nextSize}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="nonogram-status">
            <span>{markedCount} / {puzzle.filledCount} mező</span>
            <strong>{formatTime(seconds)}</strong>
          </div>

          <div className="nonogram-board-scroll">
            <div
              className="nonogram-board"
              role="grid"
              aria-label={`${size}×${size} Nonogram`}
              style={{
                gridTemplateColumns: `${rowClueWidth}px repeat(${size}, ${cellSize}px)`,
                gridTemplateRows: `${clueHeight}px repeat(${size}, ${cellSize}px)`,
              }}
            >
              <div className="nonogram-corner" />
              {puzzle.columnClues.map((clue, columnIndex) => (
                <div
                  className={`nonogram-column-clue${(columnIndex + 1) % 5 === 0 ? ' group-right' : ''}`}
                  key={`column-${columnIndex}`}
                  aria-label={`Oszlop ${columnIndex + 1}: ${clue.join(', ')}`}
                >
                  {clue.map((number, clueIndex) => <span key={clueIndex}>{number}</span>)}
                </div>
              ))}
              {cells.map((_, rowIndex) => (
                <div className={`nonogram-row-clue${(rowIndex + 1) % 5 === 0 ? ' group-bottom' : ''}`} key={`row-${rowIndex}`}>
                  {puzzle.rowClues[rowIndex].map((number, clueIndex) => <span key={clueIndex}>{number}</span>)}
                </div>
              )).flatMap((rowClue, rowIndex) => [
                rowClue,
                ...cells[rowIndex].map((cell, columnIndex) => (
                  <button
                    className={[
                      'nonogram-cell',
                      cell === 1 ? 'filled' : '',
                      cell === 2 ? 'marked-empty' : '',
                      (columnIndex + 1) % 5 === 0 ? 'group-right' : '',
                      (rowIndex + 1) % 5 === 0 ? 'group-bottom' : '',
                    ].filter(Boolean).join(' ')}
                    key={`cell-${rowIndex}-${columnIndex}`}
                    type="button"
                    role="gridcell"
                    aria-label={`${rowIndex + 1}. sor, ${columnIndex + 1}. oszlop${cell === 1 ? ', kitöltve' : cell === 2 ? ', üresnek jelölve' : ', jelöletlen'}`}
                    aria-pressed={cell === 1}
                    onPointerDown={(event) => startPainting(rowIndex, columnIndex, event)}
                    onPointerEnter={(event) => continuePainting(rowIndex, columnIndex, event.pointerId)}
                    onPointerCancel={() => { paintAction.current = null }}
                    onClick={(event) => {
                      if (event.detail === 0) toggleFilled(rowIndex, columnIndex)
                    }}
                    onContextMenu={(event) => {
                      event.preventDefault()
                    }}
                  >
                    {cell === 2 ? <span aria-hidden="true">×</span> : null}
                  </button>
                )),
              ])}
            </div>
          </div>

          <div className={`nonogram-message${completed ? ' won' : ''}`} aria-live="polite">
            <span aria-hidden="true">{completed ? '✓' : '↳'}</span>
            {statusText}
          </div>
        </section>

        <aside className="nonogram-sidebar">
          <div className="nonogram-help-card">
            <h2>Hogyan játssz?</h2>
            <p>A számok megmutatják, hány kitöltött mező következik egymás után az adott sorban vagy oszlopban.</p>
            <p><strong>Kattintás:</strong> mező kitöltése</p>
            <p><strong>Jobb kattintás:</strong> üres mező megjelölése</p>
            <p><strong>Húzás:</strong> tartsd lenyomva a bal vagy jobb gombot, és húzd végig a mezőkön.</p>
          </div>
          <button className="nonogram-new-game" type="button" onClick={() => startNewPuzzle()}>
            Új véletlen pálya <span aria-hidden="true">↻</span>
          </button>
          <p className="nonogram-guarantee">Minden pályát egy véletlen megoldásból generálunk.</p>
        </aside>
      </div>
    </section>
  )
}

export default Nonogram
