import { useCallback, useEffect, useState } from 'react'
import { sudokuPresets, type Difficulty, type SudokuPreset } from './data/sudokuPresets'
import Nonogram from './components/Nonogram'
import Minesweeper from './components/Minesweeper'
import './App.css'

type AppRoute = '/home' | '/sudoku' | '/nonogram' | '/minesweeper'

const difficultyLabels: Record<Difficulty, string> = {
  easy: 'Könnyű',
  medium: 'Közepes',
  hard: 'Nehéz',
}

const difficulties: Difficulty[] = ['easy', 'medium', 'hard']
const digits = Array.from({ length: 9 }, (_, index) => index + 1)

function getPuzzleValues(preset: SudokuPreset): (number | null)[] {
  return preset.rows.join('').split('').map((value) => (
    value === '0' ? null : Number(value)
  ))
}

function isGivenCell(preset: SudokuPreset, index: number): boolean {
  return preset.rows[Math.floor(index / 9)][index % 9] !== '0'
}

function getPuzzleSolution(preset: SudokuPreset, index: number): number {
  return Number(preset.solution[Math.floor(index / 9)][index % 9])
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}

function getRouteFromPath(): AppRoute {
  const path = window.location.pathname.replace(/\/+$/, '')
  if (!path || path === '/') {
    window.history.replaceState(null, '', '/home')
    return '/home'
  }
  if (path === '/home' || path === '/sudoku' || path === '/nonogram' || path === '/minesweeper') return path

  window.history.replaceState(null, '', '/home')
  return '/home'
}

function HomePage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  return (
    <section className="home-section" aria-labelledby="home-title">
      <p className="eyebrow"><span aria-hidden="true">✳</span> Üdvözöllek</p>
      <h1 id="home-title">therianfeetlover's website<span className="title-dot">.</span></h1>
      <p className="home-intro">Válassz egy játékot, és tarts egy kis szünetet.</p>
      <div className="home-games">
        <a className="home-game-card" href="/sudoku" onClick={(event) => { event.preventDefault(); onNavigate('/sudoku') }}>
          <span className="home-game-icon">9×9</span>
          <span className="home-game-copy">
            <strong>Sudoku</strong>
            <small>Három nehézség, tíz pálya</small>
          </span>
          <span className="home-game-arrow" aria-hidden="true">→</span>
        </a>
        <a className="home-game-card" href="/nonogram" onClick={(event) => { event.preventDefault(); onNavigate('/nonogram') }}>
          <span className="home-game-icon">▦</span>
          <span className="home-game-copy">
            <strong>Nonogram</strong>
            <small>Véletlen pályák, négy méret</small>
          </span>
          <span className="home-game-arrow" aria-hidden="true">→</span>
        </a>
        <a className="home-game-card" href="/minesweeper" onClick={(event) => { event.preventDefault(); onNavigate('/minesweeper') }}>
          <span className="home-game-icon">✳</span>
          <span className="home-game-copy">
            <strong>Minesweeper</strong>
            <small>Három nehézség, találgatás nélkül</small>
          </span>
          <span className="home-game-arrow" aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  )
}

function App() {
  const [route, setRoute] = useState<AppRoute>(getRouteFromPath)
  const [presetIndex, setPresetIndex] = useState(0)
  const currentPreset = sudokuPresets[presetIndex]
  const difficulty = currentPreset.difficulty
  const [values, setValues] = useState<(number | null)[]>(() => getPuzzleValues(sudokuPresets[0]))
  const [selected, setSelected] = useState<number | null>(null)
  const [seconds, setSeconds] = useState(0)
  const [started, setStarted] = useState(false)
  const [checked, setChecked] = useState(false)
  const [showErrorChoices, setShowErrorChoices] = useState(false)
  const [completed, setCompleted] = useState(false)
  const filledCount = values.filter((value) => value !== null).length
  const incorrectCount = values.filter((value, index) => (
    value !== null && value !== getPuzzleSolution(currentPreset, index)
  )).length

  useEffect(() => {
    function handlePopState() {
      setRoute(getRouteFromPath())
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (route !== '/sudoku' || !started || completed) return
    const timer = window.setInterval(() => setSeconds((elapsed) => elapsed + 1), 1000)
    return () => window.clearInterval(timer)
  }, [route, started, completed])

  function navigateTo(nextRoute: AppRoute) {
    if (window.location.pathname !== nextRoute) {
      window.history.pushState(null, '', nextRoute)
    }
    setRoute(nextRoute)
    window.scrollTo({ top: 0 })
  }

  function startNewGame(nextPresetIndex = presetIndex) {
    const nextPreset = sudokuPresets[nextPresetIndex]
    setPresetIndex(nextPresetIndex)
    setValues(getPuzzleValues(nextPreset))
    setSelected(null)
    setSeconds(0)
    setStarted(false)
    setChecked(false)
    setShowErrorChoices(false)
    setCompleted(false)
  }

  const enterDigit = useCallback((digit: number | null) => {
    if (selected === null || isGivenCell(currentPreset, selected) || completed) return
    setStarted(true)
    setChecked(false)
    setShowErrorChoices(false)
    const next = [...values]
    next[selected] = digit
    setValues(next)
    if (next.every((value, index) => value === getPuzzleSolution(currentPreset, index))) {
      setCompleted(true)
    }
  }, [completed, currentPreset, selected, values])

  function checkSolution() {
    setSelected(null)
    if (incorrectCount > 0) {
      setChecked(false)
      setShowErrorChoices(true)
      return
    }

    setShowErrorChoices(false)
    setChecked(true)
  }

  function clearIncorrectEntries() {
    setValues((current) => current.map((value, index) => (
      value !== null
      && !isGivenCell(currentPreset, index)
      && value !== getPuzzleSolution(currentPreset, index)
        ? null
        : value
    )))
    setChecked(false)
    setShowErrorChoices(false)
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (route !== '/sudoku') return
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
  }, [enterDigit, route, selected])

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
    <main className={`app-shell ${route === '/sudoku' ? `theme-${difficulty}` : 'theme-easy'}`}>
      <header className="site-header">
        <a
          className="brand"
          href="/home"
          aria-label="therianfeetlover's website"
          onClick={(event) => {
            event.preventDefault()
            navigateTo('/home')
          }}
        >
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>therianfeetlover's website</span>
        </a>
        <nav className="site-nav" aria-label="Fő navigáció">
          <a
            className={`nav-tab${route === '/sudoku' ? ' active' : ''}`}
            href="/sudoku"
            aria-current={route === '/sudoku' ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault()
              navigateTo('/sudoku')
            }}
          >
            Sudoku
          </a>
          <a
            className={`nav-tab${route === '/nonogram' ? ' active' : ''}`}
            href="/nonogram"
            aria-current={route === '/nonogram' ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault()
              navigateTo('/nonogram')
            }}
          >
            Nonogram
          </a>
          <a
            className={`nav-tab${route === '/minesweeper' ? ' active' : ''}`}
            href="/minesweeper"
            aria-current={route === '/minesweeper' ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault()
              navigateTo('/minesweeper')
            }}
          >
            Minesweeper
          </a>
        </nav>
        <span className="header-note">
          {route === '/home' ? 'Válassz egy játékot' : route === '/sudoku' ? moodText : route === '/nonogram' ? 'Fejtsd meg a képet' : 'Kerüld el az aknákat'}
        </span>
      </header>

      {route === '/home' ? (
        <HomePage onNavigate={navigateTo} />
      ) : route === '/nonogram' ? (
        <Nonogram />
      ) : route === '/minesweeper' ? (
        <Minesweeper />
      ) : (
      <section className="game-section" aria-labelledby="game-title">
        <div className="game-intro">
          <p className="eyebrow"><span aria-hidden="true">✳</span> A napi fejtörő</p>
          <h1 id="game-title">Sudoku<span className="title-dot">.</span></h1>
          <p className="intro-copy">Töltsd ki a rácsot úgy, hogy minden sorban, oszlopban<br className="desktop-break" /> és 3×3-as négyzetben 1-től 9-ig minden szám szerepeljen.</p>
        </div>

        <div className="game-layout">
          <aside className="puzzle-selector" aria-label="Sudoku pályák">
            <div className="puzzle-selector-heading">
              <h2>Pályaválasztó</h2>
              <span>{sudokuPresets.length} pálya</span>
            </div>
            <div className="puzzle-list">
              {sudokuPresets.map((preset, index) => (
                <button
                  className={`puzzle-option${presetIndex === index ? ' active' : ''}`}
                  key={preset.id}
                  type="button"
                  aria-pressed={presetIndex === index}
                  onClick={() => startNewGame(index)}
                >
                  <span className="puzzle-option-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="puzzle-option-info">
                    <strong>{index + 1}. pálya</strong>
                    <small>{difficultyLabels[preset.difficulty]}</small>
                  </span>
                </button>
              ))}
            </div>
          </aside>

          <section className="game-panel" aria-label="Sudoku tábla">
            <div className="panel-topline">
              <span className="puzzle-label"><span className="live-dot" /> ÚJ FELADVÁNY</span>
              <span className="puzzle-number"># {String(presetIndex + 1).padStart(2, '0')}</span>
            </div>

            <div className="difficulty-tabs" aria-label="Nehézségi fokozat">
              {difficulties.map((level) => (
                <button
                  className={`difficulty-tab${difficulty === level ? ' active' : ''}`}
                  key={level}
                  type="button"
                  aria-pressed={difficulty === level}
                  onClick={() => {
                    const firstMatchingPreset = sudokuPresets.findIndex((preset) => preset.difficulty === level)
                    startNewGame(firstMatchingPreset)
                  }}
                >
                  {difficultyLabels[level]}
                </button>
              ))}
            </div>

            <div className="board-frame">
              <div
                className="sudoku-board"
                role="grid"
                aria-label={`${difficultyLabels[difficulty]} Sudoku, ${presetIndex + 1}. pálya`}
              >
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
                    && value !== getPuzzleSolution(currentPreset, index)
                  const classNames = [
                    'sudoku-cell',
                    isGivenCell(currentPreset, index) ? 'given' : 'editable',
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
                      aria-label={`${row + 1}. sor, ${column + 1}. oszlop: ${value ?? 'üres'}${isGivenCell(currentPreset, index) ? ', megadott szám' : ''}`}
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
                {digits.map((digit) => {
                  const remaining = 9 - values.filter((value) => value === digit).length
                  return (
                    <button
                      className={`number-button${selectedValue === digit ? ' active' : ''}${remaining === 0 ? ' complete' : ''}`}
                      key={digit}
                      type="button"
                      onClick={() => enterDigit(digit)}
                      disabled={remaining === 0}
                      aria-label={remaining === 0 ? `${digit}, mind a kilenc elhelyezve` : `${digit}, még ${remaining} hátra`}
                    >
                      {remaining === 0
                        ? <span className="number-complete" aria-hidden="true">✓</span>
                        : <>
                            <span className="number-value">{digit}</span>
                            <span className="number-remaining">{remaining} hátra</span>
                          </>}
                    </button>
                  )
                })}
              </div>
              <button className="erase-button" type="button" onClick={() => enterDigit(null)}>
                <span aria-hidden="true">⌫</span> Mező törlése
              </button>
            </div>

            <div className="actions">
              <button
                className="check-button"
                type="button"
                onClick={checkSolution}
                disabled={completed}
              >
                <span aria-hidden="true">✓</span> Megoldás ellenőrzése
              </button>
              {showErrorChoices && (
                <div className="error-choice-panel" role="group" aria-label="Hibás beírások kezelése">
                  <p>{incorrectCount} hibás beírás található. Mit tegyünk?</p>
                  <button className="error-clear-button" type="button" onClick={clearIncorrectEntries}>
                    Hibás mezők automatikus törlése
                  </button>
                  <button
                    className="error-keep-button"
                    type="button"
                    onClick={() => {
                      setChecked(true)
                      setShowErrorChoices(false)
                    }}
                  >
                    Hibák megjelölése, mezők megtartása
                  </button>
                </div>
              )}
              <button className="new-game-button" type="button" onClick={() => startNewGame()}>
                Új játék <span aria-hidden="true">↻</span>
              </button>
            </div>

            <p className="keyboard-hint">TIPP <span>Használd az 1–9 billentyűket a gyors kitöltéshez.</span></p>
            <p className="level-note">{currentPreset.clues} szám megadva · egyedi megoldás</p>
          </aside>
        </div>
      </section>
      )}

      <footer className="site-footer">
        <span>© THERIANFEETLOVER'S WEBSITE</span>
        <span>Gondolkodj. Lazíts. Játssz.</span>
      </footer>
    </main>
  )
}

export default App
