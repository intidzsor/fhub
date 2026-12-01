import { useEffect, useState } from 'react'
import MinesweeperBoard from './MinesweeperBoard'
import {
  createGuessFreeBoard,
  emptyBoard,
  levels,
  neighbors,
  type Cell,
  type Difficulty,
} from './minesweeperLogic'
import './Minesweeper.css'

type GameStatus = 'ready' | 'playing' | 'won' | 'lost'
const difficultyOrder: Difficulty[] = ['easy', 'medium', 'hard']

function revealCells(board: Cell[], startIndices: number[], rows: number, columns: number): number | null {
  const pending = [...startIndices]

  while (pending.length > 0) {
    const index = pending.pop()!
    const cell = board[index]
    if (cell.revealed || cell.flagged) continue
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
  const [board, setBoard] = useState(() => emptyBoard(levels.easy.rows, levels.easy.columns))
  const [status, setStatus] = useState<GameStatus>('ready')
  const [seconds, setSeconds] = useState(0)
  const [flagMode, setFlagMode] = useState(false)
  const [generationError, setGenerationError] = useState(false)
  const config = levels[difficulty]
  const flagsLeft = config.mines - board.filter((cell) => cell.flagged).length

  useEffect(() => {
    if (status !== 'playing') return
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [status])

  function reset(nextDifficulty = difficulty) {
    setDifficulty(nextDifficulty)
    setBoard(emptyBoard(levels[nextDifficulty].rows, levels[nextDifficulty].columns))
    setStatus('ready')
    setSeconds(0)
    setFlagMode(false)
    setGenerationError(false)
  }

  function openCell(index: number) {
    if (status === 'won' || status === 'lost') return

    const currentBoard = status === 'ready'
      ? createGuessFreeBoard(config, index)
      : board
    if (!currentBoard) {
      setGenerationError(true)
      return
    }
    setGenerationError(false)
    if (currentBoard[index].flagged) return

    const next = currentBoard.map((cell) => ({ ...cell }))
    let hitMine: number | null = null

    if (next[index].revealed) {
      const number = next[index].adjacent
      if (number === 0) return
      const nearby = neighbors(index, config.rows, config.columns)
      const nearbyFlags = nearby.filter((neighbor) => next[neighbor].flagged).length
      if (nearbyFlags !== number) return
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
        if (cell.mine) cell.flagged = true
      })
      setStatus('won')
    } else {
      setStatus('playing')
    }
    setBoard(next)
  }

  function toggleFlag(index: number) {
    if (status !== 'playing' || board[index].revealed) return
    const next = board.map((cell) => ({ ...cell }))
    if (!next[index].flagged && flagsLeft <= 0) return
    next[index].flagged = !next[index].flagged
    setBoard(next)
  }

  function handleCellClick(index: number) {
    if (flagMode && status === 'playing' && !board[index].revealed) {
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
        <p className="intro-copy">Aknák, számok és egy kis logika — találgatás nélkül.</p>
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

          <div className="minesweeper-toolbar">
            <div className="mine-counter" aria-label={`${flagsLeft} akna maradt`}>
              {String(flagsLeft).padStart(3, '0')}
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
            onOpen={handleCellClick}
            onToggleFlag={toggleFlag}
          />

          <div className={`minesweeper-status${generationError ? ' error' : ''}`} aria-live="polite">
            <span>{statusText}</span>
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
          <p>A mezőn látható szám az érintkező aknák száma. Az átlós mezők is számítanak.</p>
          <p><strong>Kattintás:</strong> mező felfedése</p>
          <p><strong>Jobb kattintás:</strong> akna megjelölése</p>
          <p><strong>Számra kattintás:</strong> a környező mezők megnyitása, ha a zászlók száma egyezik.</p>
          <div className="no-guess-note"><span aria-hidden="true">✓</span> Biztonságos nyitólépés, logikailag ellenőrzött pálya.</div>
        </aside>
      </div>
    </section>
  )
}

export default Minesweeper
