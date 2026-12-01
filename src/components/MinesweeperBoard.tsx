import type { Cell } from './minesweeperLogic'

type Props = {
  board: Cell[]
  rows: number
  columns: number
  status: 'ready' | 'playing' | 'won' | 'lost'
  onOpen: (index: number) => void
  onToggleFlag: (index: number) => void
}

function MinesweeperBoard({ board, rows, columns, status, onOpen, onToggleFlag }: Props) {
  return (
    <div className="mine-board-scroll">
      <div
        className={`mine-board ${status}`}
        style={{ gridTemplateColumns: `repeat(${columns}, var(--mine-cell-size))` }}
        role="grid"
        aria-label={`${rows} sor, ${columns} oszlopos aknamező`}
      >
        {board.map((cell, index) => {
          const row = Math.floor(index / columns) + 1
          const column = index % columns + 1
          const shownMine = status === 'lost' && cell.mine
          const wrongFlag = status === 'lost' && cell.flagged && !cell.mine
          const label = cell.flagged
            ? `${row}. sor, ${column}. oszlop, zászló`
            : cell.revealed && !cell.mine
              ? `${row}. sor, ${column}. oszlop, ${cell.adjacent ? `${cell.adjacent} szomszédos akna` : 'üres'}`
              : shownMine
                ? `${row}. sor, ${column}. oszlop, akna`
                : `${row}. sor, ${column}. oszlop, rejtett mező`

          return (
            <button
              key={index}
              type="button"
              className={[
                'mine-cell',
                cell.revealed ? 'revealed' : '',
                cell.flagged ? 'flagged' : '',
                shownMine ? 'mine-shown' : '',
                cell.exploded ? 'exploded' : '',
                wrongFlag ? 'wrong-flag' : '',
                cell.revealed && !cell.mine && cell.adjacent ? `number-${cell.adjacent}` : '',
              ].filter(Boolean).join(' ')}
              role="gridcell"
              aria-label={label}
              aria-pressed={cell.flagged}
              disabled={status === 'won' || status === 'lost'}
              onClick={() => onOpen(index)}
              onContextMenu={(event) => {
                event.preventDefault()
                onToggleFlag(index)
              }}
            >
              {cell.flagged ? <span aria-hidden="true">⚑</span>
                : shownMine || cell.revealed && cell.mine ? <span aria-hidden="true">✹</span>
                  : cell.revealed && cell.adjacent ? cell.adjacent
                    : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default MinesweeperBoard
