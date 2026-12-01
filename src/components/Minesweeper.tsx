import { useEffect, useState } from 'react'
import MinesweeperBoard from './MinesweeperBoard'
import {
  createBoard,
  emptyBoard,
  levels,
  neighbors,
  type Cell,
  type Difficulty,
  type FlagType,
} from './minesweeperLogic'
import './Minesweeper.css'

type GameStatus = 'ready' | 'playing' | 'won' | 'lost'
const difficultyOrder: Difficulty[] = ['easy', 'medium', 'hard']

function revealCells(board: Cell[], startIndices: number[], rows: number, columns: number): number | null {
  const pending = [...startIndices]

  while (pending.length > 0) {
    const index = pending.pop()!
    const cell = board[index]
    if (cell.revealed || cell.flagType !== null) continue
    if (cell.mine) return index

    cell.revealed = true
    if (cell.adjacent === 0) {
      pending.push(...neighbors(index, rows, columns))
    }
  }

  return null
}

function Minesweeper() {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [halfBombs, setHalfBombs] = useState(false)
  const [board, setBoard] = useState(() => emptyBoard(levels.easy.rows, levels.easy.columns))
  const [status, setStatus] = useState<GameStatus>('ready')
  const [seconds, setSeconds] = useState(0)
  const [flagMode, setFlagMode] = useState(false)
  const [flagType, setFlagType] = useState<FlagType>('full')
  const [generationError, setGenerationError] = useState(false)
  const config = { ...levels[difficulty], halfBombs }
  const halfBombCount = halfBombs ? Math.floor(config.mines / 2) : 0
  const fullBombCount = config.mines - halfBombCount
  const fullFlagsLeft = fullBombCount - board.filter((cell) => cell.flagType === 'full').length
  const halfFlagsLeft = halfBombCount - board.filter((cell) => cell.flagType === 'half').length

  useEffect(() => {
    if (status !== 'playing') return
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [status])

  function reset(nextDifficulty = difficulty, nextHalfBombs = halfBombs) {
    setDifficulty(nextDifficulty)
    setHalfBombs(nextHalfBombs)
    setBoard(emptyBoard(levels[nextDifficulty].rows, levels[nextDifficulty].columns))
    setStatus('ready')
    setSeconds(0)
    setFlagMode(false)
    setFlagType('full')
    setGenerationError(false)
  }

  function openCell(index: number) {
    if (status === 'won' || status === 'lost') return

    const currentBoard = status === 'ready'
      ? createBoard(config, index)
      : board
    if (!currentBoard) {
      setGenerationError(true)
      return
    }
    if (status === 'ready') {
      board.forEach((cell, cellIndex) => {
        if (cell.flagType !== null) currentBoard[cellIndex].flagType = cell.flagType
      })
    }
    setGenerationError(false)
    if (currentBoard[index].flagType !== null) {
      if (status === 'ready') setBoard(currentBoard)
      return
    }

    const next = currentBoard.map((cell) => ({ ...cell }))
    let hitMine: number | null = null

    if (next[index].revealed) {
      const number = next[index].adjacent
      if (number === 0) return
      const nearby = neighbors(index, config.rows, config.columns)
      const nearbyFlagWeight = nearby.reduce(
        (sum, neighbor) => sum + (
          next[neighbor].flagType === 'half' ? 0.5
            : next[neighbor].flagType === 'full' ? 1
              : 0
        ),
        0,
      )
      if (nearbyFlagWeight !== number) return
      hitMine = revealCells(next, nearby, config.rows, config.columns)
    } else {
      hitMine = revealCells(next, [index], config.rows, config.columns)
    }

    if (hitMine !== null) {
      next[hitMine].exploded = true
      next.forEach((cell) => {
        if (cell.mine) cell.revealed = true
      })
      setBoard(next)
      setStatus('lost')
      return
    }

    const revealedSafeCells = next.filter((cell) => cell.revealed && !cell.mine).length
    if (revealedSafeCells === config.rows * config.columns - config.mines) {
      next.forEach((cell) => {
        if (cell.mine) cell.flagType = cell.mineWeight === 0.5 ? 'half' : 'full'
      })
      setStatus('won')
    } else {
      setStatus('playing')
    }
    setBoard(next)
  }

  function revealSafeHint() {
    if (!halfBombs || status !== 'playing') return
    const safeCells = board.flatMap((cell, index) => (
      !cell.revealed && cell.flagType === null && !cell.mine ? [index] : []
    ))
    if (safeCells.length === 0) return
    openCell(safeCells[Math.floor(Math.random() * safeCells.length)])
  }

  function toggleFlag(index: number, nextFlagType = flagType) {
    if ((status !== 'playing' && status !== 'ready') || board[index].revealed) return
    const next = board.map((cell) => ({ ...cell }))
    if (next[index].flagType === nextFlagType) {
      next[index].flagType = null
    } else {
      const flagsLeft = nextFlagType === 'half' ? halfFlagsLeft : fullFlagsLeft
      if (flagsLeft <= 0) return
      next[index].flagType = nextFlagType
    }
    setBoard(next)
  }

  function handleCellClick(index: number) {
    if (flagMode && (status === 'playing' || status === 'ready') && !board[index].revealed) {
      toggleFlag(index)
    } else {
      openCell(index)
    }
  }

  const statusText = generationError
    ? 'Nem sikerült találgatásmentes pályát készíteni. Indíts új játékot!'
    : status === 'won'
      ? 'Szép munka, megtisztítottad a pályát!'
      : status === 'lost'
        ? 'Aknára léptél. Próbáld meg újra!'
        : status === 'playing'
          ? 'Figyeld a számokat, és jelöld meg az aknákat!'
          : 'Kattints egy mezőre a kezdéshez — az első lépés biztonságos.'

  return (
    <section className="minesweeper-section" aria-labelledby="minesweeper-title">
      <div className="minesweeper-intro">
        <p className="eyebrow"><span aria-hidden="true">⚑</span> Klasszikus logikai játék</p>
        <h1 id="minesweeper-title">Minesweeper<span className="title-dot">.</span></h1>
        <p className="intro-copy">
          {halfBombs
            ? 'A félbombás módban elakadáskor kérhetsz egy biztos mezőt.'
            : 'Aknák, számok és egy kis logika — találgatás nélkül.'}
        </p>
      </div>

      <div className="minesweeper-layout">
        <section className="minesweeper-panel" aria-label="Minesweeper játék">
          <div className="minesweeper-levels" aria-label="Nehézségi fokozat">
            {difficultyOrder.map((level) => (
              <button
                className={`minesweeper-level${difficulty === level ? ' active' : ''}`}
                key={level}
                type="button"
                aria-pressed={difficulty === level}
                onClick={() => reset(level)}
              >
                {levels[level].label}
              </button>
            ))}
          </div>

          <details className="minesweeper-modifiers">
            <summary>Modifierek</summary>
            <label className="modifier-option">
              <input
                type="checkbox"
                checked={halfBombs}
                onChange={(event) => reset(difficulty, event.currentTarget.checked)}
              />
              <span>
                <strong>Félbombák</strong>
                <small>A félbomba 0,5-öt ad a szomszédos számokhoz; elakadáskor kérhetsz biztos mezőt.</small>
              </span>
            </label>
          </details>

          <div className={`minesweeper-toolbar${halfBombs ? ' with-half-counter' : ''}`}>
            <div className="mine-counters">
              <div className="mine-counter" aria-label={`${fullFlagsLeft} sima bomba maradt`}>
                <small>Sima</small>
                {String(fullFlagsLeft).padStart(3, '0')}
              </div>
              {halfBombs && (
                <div className="mine-counter half-mine-counter" aria-label={`${halfFlagsLeft} félbomba maradt`}>
                  <small>Fél</small>
                  {String(halfFlagsLeft).padStart(3, '0')}
                </div>
              )}
            </div>
            <button className="minesweeper-face" type="button" onClick={() => reset()} aria-label="Új játék">
              {status === 'won' ? '😎' : status === 'lost' ? '😵' : '🙂'}
            </button>
            <div className="mine-counter timer-counter" aria-label={`Eltelt idő: ${seconds} másodperc`}>
              {String(Math.min(seconds, 999)).padStart(3, '0')}
            </div>
          </div>

          <MinesweeperBoard
            board={board}
            rows={config.rows}
            columns={config.columns}
            status={status}
            halfBombs={halfBombs}
            fullFlagsLeft={fullFlagsLeft}
            halfFlagsLeft={halfFlagsLeft}
            onSelectFlag={(index, type) => {
              setFlagType(type)
              toggleFlag(index, type)
            }}
            onOpen={handleCellClick}
          />

          <div className={`minesweeper-status${generationError ? ' error' : ''}`} aria-live="polite">
            <span>{statusText}</span>
            {halfBombs && (
              <button
                className="safe-hint-button"
                type="button"
                onClick={revealSafeHint}
                disabled={status !== 'playing'}
              >
                Biztos mező
              </button>
            )}
            <button
              className={`flag-mode-button${flagMode ? ' active' : ''}`}
              type="button"
              aria-pressed={flagMode}
              onClick={() => setFlagMode((enabled) => !enabled)}
              disabled={status === 'won' || status === 'lost'}
            >
              ⚑ Zászló mód
            </button>
          </div>
        </section>

        <aside className="minesweeper-help">
          <h2>Játékszabályok</h2>
          <p>
            {halfBombs
              ? 'A szám az érintkező bombák összértéke; a félbomba 0,5-nek számít. Az átlós mezők is számítanak.'
              : 'A mezőn látható szám az érintkező aknák száma. Az átlós mezők is számítanak.'}
          </p>
          <p><strong>Kattintás:</strong> mező felfedése</p>
          <p><strong>Jobb kattintás:</strong> válassz zászlót a felugró menüből</p>
          <p><strong>Zászló mód:</strong> bal kattintás a kiválasztott jelöléshez</p>
          <p><strong>Számra kattintás:</strong> a környező mezők megnyitása, ha a zászlók értéke egyezik a számmal.</p>
          {halfBombs && <p>A számlálók külön mutatják a hátralévő sima és félbombákat.</p>}
          <div className="no-guess-note">
            <span aria-hidden="true">✓</span>
            {halfBombs
              ? 'Biztonságos nyitólépés. Ha elakadnál, kérhetsz egy biztos mezőt.'
              : 'Biztonságos nyitólépés, logikailag ellenőrzött pálya.'}
          </div>
        </aside>
      </div>
    </section>
  )
}

export default Minesweeper
