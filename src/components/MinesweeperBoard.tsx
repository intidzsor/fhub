import { useState } from 'react'
import type { Cell, FlagType } from './minesweeperLogic'

type Props = {
  board: Cell[]
  rows: number
  columns: number
  status: 'ready' | 'playing' | 'won' | 'lost'
  halfBombs: boolean
  fullFlagsLeft: number
  halfFlagsLeft: number
  onOpen: (index: number) => void
  onSelectFlag: (index: number, type: FlagType) => void
}

function MinesweeperBoard({
  board,
  rows,
  columns,
  status,
  halfBombs,
  fullFlagsLeft,
  halfFlagsLeft,
  onOpen,
  onSelectFlag,
}: Props) {
  const [openFlagMenu, setOpenFlagMenu] = useState<number | null>(null)

  return (
    <div className="mine-board-scroll">
      <div
        className={`mine-board ${status}`}
        style={{ gridTemplateColumns: `repeat(${columns}, var(--mine-cell-size))` }}
        role="grid"
        aria-label={`${rows} sor, ${columns} oszlopos aknamező`}
      >
        {board.map((cell, index) => {
          const row = Math.floor(index / columns)
          const column = index % columns
          const shownMine = status === 'lost' && cell.mine
          const wrongFlag = status === 'lost'
            && cell.flagType !== null
            && (!cell.mine || (cell.flagType === 'half') !== (cell.mineWeight === 0.5))
          const number = Number.isInteger(cell.adjacent) ? String(cell.adjacent) : cell.adjacent.toFixed(1)
          const numberClass = Number.isInteger(cell.adjacent)
            ? `number-${cell.adjacent}`
            : cell.adjacent === 0.5 ? 'number-half' : `number-${Math.floor(cell.adjacent)}-half`
          const label = cell.flagType !== null
            ? `${row + 1}. sor, ${column + 1}. oszlop, ${cell.flagType === 'half' ? 'félbomba' : 'bomba'} zászló`
            : cell.revealed && !cell.mine
              ? `${row + 1}. sor, ${column + 1}. oszlop, ${cell.adjacent ? `${number} aknaérték` : 'üres'}`
              : shownMine
                ? `${row + 1}. sor, ${column + 1}. oszlop, ${cell.mineWeight === 0.5 ? 'félbomba' : 'bomba'}`
                : `${row + 1}. sor, ${column + 1}. oszlop, rejtett mező`
          const menuOpen = openFlagMenu === index && (status === 'ready' || status === 'playing')

          return (
            <div
              key={index}
              className={`mine-cell-wrapper${menuOpen ? ' has-flag-menu' : ''}`}
              role="presentation"
            >
              <button
                type="button"
                className={[
                  'mine-cell',
                  cell.revealed ? 'revealed' : '',
                  cell.flagType !== null ? 'flagged' : '',
                  cell.flagType === 'half' ? 'flagged-half' : '',
                  shownMine ? 'mine-shown' : '',
                  cell.exploded ? 'exploded' : '',
                  wrongFlag ? 'wrong-flag' : '',
                  cell.revealed && !cell.mine && cell.adjacent ? numberClass : '',
                ].filter(Boolean).join(' ')}
                role="gridcell"
                aria-label={label}
                aria-pressed={cell.flagType !== null}
                disabled={status === 'won' || status === 'lost'}
                onClick={() => {
                  setOpenFlagMenu(null)
                  onOpen(index)
                }}
                onContextMenu={(event) => {
                  event.preventDefault()
                  if (status === 'ready' || status === 'playing') setOpenFlagMenu(index)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setOpenFlagMenu(null)
                }}
              >
                {cell.flagType !== null ? <span aria-hidden="true">{cell.flagType === 'half' ? '⚑½' : '⚑'}</span>
                  : shownMine ? <span aria-hidden="true">{cell.mineWeight === 0.5 ? '½' : '✹'}</span>
                    : cell.revealed && cell.mine ? <span aria-hidden="true">{cell.mineWeight === 0.5 ? '½' : '✹'}</span>
                      : cell.revealed && cell.adjacent ? number
                        : null}
              </button>
              {menuOpen && (
                <div
                  className={[
                    'mine-flag-menu',
                    row === 0 ? 'flag-menu-below' : '',
                    column === 0 ? 'flag-menu-align-left' : '',
                    column === columns - 1 ? 'flag-menu-align-right' : '',
                  ].filter(Boolean).join(' ')}
                  role="group"
                  aria-label="Milyen bombát jelölsz?"
                >
                  <button
                    type="button"
                    disabled={fullFlagsLeft <= 0 && cell.flagType !== 'full'}
                    onClick={() => {
                      onSelectFlag(index, 'full')
                      setOpenFlagMenu(null)
                    }}
                  >
                    ⚑ Sima bomba
                  </button>
                  {halfBombs && (
                    <button
                      type="button"
                      disabled={halfFlagsLeft <= 0 && cell.flagType !== 'half'}
                      onClick={() => {
                        onSelectFlag(index, 'half')
                        setOpenFlagMenu(null)
                      }}
                    >
                      ⚑½ Félbomba
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default MinesweeperBoard
