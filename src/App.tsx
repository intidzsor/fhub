import { useCallback, useEffect, useState } from 'react'
import './App.css'

type Difficulty = 'easy' | 'medium' | 'hard'
type Puzzle = { label: string; description: string; rows: string[] }

const solution = [
  '123456789',
  '456789123',
  '789123456',
  '234567891',
  '567891234',
  '891234567',
  '345678912',
  '678912345',
  '912345678',
]

const puzzles: Record<Difficulty, Puzzle> = {
  easy: {
    label: 'Könnyű',
    description: '42 szám megadva',
    rows: [
      '100450000',
      '000009003',
      '080020456',
      '204007000',
      '560001234',
      '801030007',
      '045078902',
      '670902345',
      '902345600',
    ],
  },
  medium: {
    label: 'Közepes',
    description: '36 szám megadva',
    rows: [
      '100450000',
      '000009003',
      '000020456',
      '204000000',
      '560001234',
      '801030000',
      '005070902',
      '670902345',
      '902305600',
    ],
  },
  hard: {
    label: 'Nehéz',
    description: '30 szám megadva',
    rows: [
      '100450000',
      '000009003',
      '000020456',
      '204000000',
      '560001230',
      '801030000',
      '000070000',
      '670002345',
      '002305600',
    ],
  },
}

const digits = Array.from({ length: 9 }, (_, index) => index + 1)

function getPuzzleValues(difficulty: Difficulty): (number | null)[] {
  return puzzles[difficulty].rows.join('').split('').map((value) => (
    value === '0' ? null : Number(value)
  ))
}

function isGivenCell(difficulty: Difficulty, index: number): boolean {
  return puzzles[difficulty].rows[Math.floor(index / 9)][index % 9] !== '0'
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}

function App() {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [values, setValues] = useState<(number | null)[]>(() => getPuzzleValues('easy'))
  const [selected, setSelected] = useState<number | null>(null)
  const [seconds, setSeconds] = useState(0)
  const [started, setStarted] = useState(false)
  const [checked, setChecked] = useState(false)
  const [completed, setCompleted] = useState(false)
  const filledCount = values.filter((value) => value !== null).length
  const incorrectCount = values.filter((value, index) => (
    value !== null && value !== Number(solution[Math.floor(index / 9)][index % 9])
  )).length

  useEffect(() => {
    if (!started || completed) return
    const timer = window.setInterval(() => setSeconds((elapsed) => elapsed + 1), 1000)
    return () => window.clearInterval(timer)
  }, [started, completed])

  function startNewGame(nextDifficulty = difficulty) {
    setDifficulty(nextDifficulty)
    setValues(getPuzzleValues(nextDifficulty))
    setSelected(null)
    setSeconds(0)
    setStarted(false)
    setChecked(false)
    setCompleted(false)
  }

  const enterDigit = useCallback((digit: number | null) => {
    if (selected === null || isGivenCell(difficulty, selected) || completed) return
    setStarted(true)
    setChecked(false)
    const next = [...values]
    next[selected] = digit
    setValues(next)
    if (next.every((value, index) => value === Number(solution[Math.floor(index / 9)][index % 9]))) {
      setCompleted(true)
    }
  }, [completed, difficulty, selected, values])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && ['SELECT', 'INPUT'].includes(event.target.tagName)) {
        return
      }

      if (/^[1-9]$/.test(event.key)) {
        event.preventDefault()
        enterDigit(Number(event.key))
      } else if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault()
        enterDigit(null)
      } else if (selected !== null && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault()
        const row = Math.floor(selected / 9)
        const column = selected % 9
        const nextRow = event.key === 'ArrowUp' ? (row + 8) % 9 : event.key === 'ArrowDown' ? (row + 1) % 9 : row
        const nextColumn = event.key === 'ArrowLeft' ? (column + 8) % 9 : event.key === 'ArrowRight' ? (column + 1) % 9 : column
        setSelected(nextRow * 9 + nextColumn)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enterDigit, selected])

  const selectedValue = selected === null ? null : values[selected]
  const moodText = difficulty === 'easy'
    ? 'Egy kis nyugalom a napodba'
    : difficulty === 'medium'
      ? 'Melegítsd be az agytekervényeid'
      : 'Lépj be az árnyékok közé'
  const statusText = completed
    ? 'Remek munka, sikerült megoldanod!'
    : checked
      ? incorrectCount > 0 ? 'A hibás mezők kiemelve. Próbáld újra!' : 'Eddig minden beírás helyes!'
      : started
        ? 'Jól haladsz — folytasd a megoldást!'
        : 'Válassz egy üres mezőt, és kezdődhet a játék!'

  return (
    <main className={`app-shell theme-${difficulty}`}>
      <header className="site-header">
        <a className="brand" href="/" aria-label="therianfeetlover's website">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>therianfeetlover's website</span>
        </a>
        <nav className="site-nav" aria-label="Fő navigáció">
          <a className="nav-tab active" href="/" aria-current="page">Sudoku</a>
          <span className="nav-tab upcoming" aria-disabled="true" title="Hamarosan">Nonogram</span>
          <span className="nav-tab upcoming" aria-disabled="true" title="Hamarosan">Minesweeper</span>
        </nav>
        <span className="header-note">{moodText}</span>
      </header>

      <section className="game-section" aria-labelledby="game-title">
        <div className="game-intro">
          <p className="eyebrow"><span aria-hidden="true">✳</span> A napi fejtörő</p>
          <h1 id="game-title">Sudoku<span className="title-dot">.</span></h1>
          <p className="intro-copy">Töltsd ki a rácsot úgy, hogy minden sorban, oszlopban<br className="desktop-break" /> és 3×3-as négyzetben 1-től 9-ig minden szám szerepeljen.</p>
        </div>

        <div className="game-layout">
          <section className="game-panel" aria-label="Sudoku tábla">
            <div className="panel-topline">
              <span className="puzzle-label"><span className="live-dot" /> ÚJ FELADVÁNY</span>
              <span className="puzzle-number"># 009</span>
            </div>

            <div className="difficulty-tabs" aria-label="Nehézségi fokozat">
              {(Object.keys(puzzles) as Difficulty[]).map((level) => (
                <button
                  className={`difficulty-tab${difficulty === level ? ' active' : ''}`}
                  key={level}
                  type="button"
                  aria-pressed={difficulty === level}
                  onClick={() => startNewGame(level)}
                >
                  {puzzles[level].label}
                </button>
              ))}
            </div>

            <div className="board-frame">
              <div className="sudoku-board" role="grid" aria-label={`${puzzles[difficulty].label} Sudoku`}>
                {values.map((value, index) => {
                  const row = Math.floor(index / 9)
                  const column = index % 9
                  const isSelected = selected === index
                  const sameValue = selectedValue !== null && selectedValue === value
                  const related = selected !== null && (
                    row === Math.floor(selected / 9)
                    || column === selected % 9
                    || (Math.floor(row / 3) === Math.floor(selected / 9 / 3)
                      && Math.floor(column / 3) === Math.floor((selected % 9) / 3))
                  )
                  const isWrong = checked && value !== null
                    && value !== Number(solution[row][column])
                  const classNames = [
                    'sudoku-cell',
                    isGivenCell(difficulty, index) ? 'given' : 'editable',
                    isSelected ? 'selected' : '',
                    related && !isSelected ? 'related' : '',
                    sameValue && !isSelected ? 'same-value' : '',
                    isWrong ? 'wrong' : '',
                    column === 2 || column === 5 ? 'box-right' : '',
                    row === 2 || row === 5 ? 'box-bottom' : '',
                  ].filter(Boolean).join(' ')

                  return (
                    <button
                      className={classNames}
                      key={index}
                      type="button"
                      role="gridcell"
                      aria-label={`${row + 1}. sor, ${column + 1}. oszlop: ${value ?? 'üres'}${isGivenCell(difficulty, index) ? ', megadott szám' : ''}`}
                      aria-selected={isSelected}
                      onClick={() => setSelected(index)}
                    >
                      {value}
                    </button>
                  )
                })}
              </div>
            </div>

            <p className={`game-message${completed ? ' won' : checked ? ' error' : ''}`} aria-live="polite">
              <span className="message-symbol" aria-hidden="true">{completed ? '✦' : checked ? '!' : '↳'}</span>
              {statusText}
            </p>
          </section>

          <aside className="game-sidebar">
            <div className="stats-card">
              <div className="stat-block">
                <span className="stat-label">ELTELT IDŐ</span>
                <strong className="timer-value">{formatTime(seconds)}</strong>
              </div>
              <span className="stat-divider" />
              <div className="stat-block progress-block">
                <span className="stat-label">KITÖLTVE</span>
                <strong className="progress-value">{filledCount}<span> / 81</span></strong>
              </div>
            </div>

            <div className="number-card">
              <div className="side-heading">
                <h2>Válassz számot</h2>
                <span>1 — 9</span>
              </div>
              <div className="number-pad" aria-label="Számválasztó">
                {digits.map((digit) => (
                  <button
                    className={`number-button${selectedValue === digit ? ' active' : ''}`}
                    key={digit}
                    type="button"
                    onClick={() => enterDigit(digit)}
                    aria-label={`${digit} beírása`}
                  >
                    {digit}
                  </button>
                ))}
              </div>
              <button className="erase-button" type="button" onClick={() => enterDigit(null)}>
                <span aria-hidden="true">⌫</span> Mező törlése
              </button>
            </div>

            <div className="actions">
              <button
                className="check-button"
                type="button"
                onClick={() => {
                  setChecked(true)
                  setSelected(null)
                }}
                disabled={completed}
              >
                <span aria-hidden="true">✓</span> Megoldás ellenőrzése
              </button>
              <button className="new-game-button" type="button" onClick={() => startNewGame()}>
                Új játék <span aria-hidden="true">↻</span>
              </button>
            </div>

            <p className="keyboard-hint">TIPP <span>Használd az 1–9 billentyűket a gyors kitöltéshez.</span></p>
            <p className="level-note">{puzzles[difficulty].description}</p>
          </aside>
        </div>
      </section>

      <footer className="site-footer">
        <span>© SUDOKU</span>
        <span>Gondolkodj. Lazíts. Játssz.</span>
      </footer>
    </main>
  )
}

export default App
