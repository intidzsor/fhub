export type Difficulty = 'easy' | 'medium' | 'hard'
export type FlagType = 'full' | 'half'

export type Cell = {
  mine: boolean
  mineWeight: number
  revealed: boolean
  flagType: FlagType | null
  adjacent: number
  exploded?: boolean
}

export type GameConfig = {
  label: string
  rows: number
  columns: number
  mines: number
  halfBombs?: boolean
}

type Constraint = { cells: number[]; mines: number }

export const levels: Record<Difficulty, GameConfig> = {
  easy: { label: 'Kezdő', rows: 9, columns: 9, mines: 10 },
  medium: { label: 'Haladó', rows: 16, columns: 16, mines: 40 },
  hard: { label: 'Szakértő', rows: 22, columns: 22, mines: 99 },
}

export function emptyBoard(rows: number, columns: number): Cell[] {
  return Array.from({ length: rows * columns }, () => ({
    mine: false,
    mineWeight: 0,
    revealed: false,
    flagType: null,
    adjacent: 0,
  }))
}

export function neighbors(index: number, rows: number, columns: number): number[] {
  const row = Math.floor(index / columns)
  const column = index % columns
  const nearby: number[] = []

  for (let nextRow = Math.max(0, row - 1); nextRow <= Math.min(rows - 1, row + 1); nextRow += 1) {
    for (let nextColumn = Math.max(0, column - 1); nextColumn <= Math.min(columns - 1, column + 1); nextColumn += 1) {
      const neighbor = nextRow * columns + nextColumn
      if (neighbor !== index) nearby.push(neighbor)
    }
  }

  return nearby
}

function createCandidate(config: GameConfig, safeIndex: number): Cell[] {
  const safeStart = new Set([safeIndex, ...neighbors(safeIndex, config.rows, config.columns)])
  for (const index of [...safeStart]) {
    for (const neighbor of neighbors(index, config.rows, config.columns)) safeStart.add(neighbor)
  }

  const available = Array.from({ length: config.rows * config.columns }, (_, index) => index)
    .filter((index) => !safeStart.has(index))

  for (let index = available.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[available[index], available[swapIndex]] = [available[swapIndex], available[index]]
  }

  const mines = available.slice(0, config.mines)
  const weights = new Map<number, number>()
  const halfMineCount = config.halfBombs ? Math.floor(config.mines / 2) : 0
  mines.forEach((index, mineIndex) => weights.set(index, mineIndex < halfMineCount ? 0.5 : 1))

  const board = emptyBoard(config.rows, config.columns)
  board.forEach((cell, index) => {
    cell.mine = weights.has(index)
    cell.mineWeight = weights.get(index) ?? 0
    cell.adjacent = neighbors(index, config.rows, config.columns)
      .reduce((sum, neighbor) => sum + (weights.get(neighbor) ?? 0), 0)
  })
  return board
}

function revealSafeArea(board: Cell[], startIndex: number, config: GameConfig): boolean {
  const pending = [startIndex]

  while (pending.length > 0) {
    const index = pending.pop()!
    const cell = board[index]
    if (cell.revealed || cell.flagType !== null) continue
    if (cell.mine) return false

    cell.revealed = true
    if (cell.adjacent === 0) {
      for (const neighbor of neighbors(index, config.rows, config.columns)) {
        if (!board[neighbor].revealed && board[neighbor].flagType === null) pending.push(neighbor)
      }
    }
  }

  return true
}

function inferMoves(board: Cell[], config: GameConfig): Map<number, boolean> | null {
  const unknown = board.flatMap((cell, index) => (
    !cell.revealed && cell.flagType === null ? [index] : []
  ))
  const flags = board.filter((cell) => cell.flagType !== null).length
  const constraints: Constraint[] = []
  const knownSets = new Map<string, number>()

  function addConstraint(indices: number[], mines: number): boolean | null {
    const sorted = [...indices].sort((a, b) => a - b)
    if (mines < 0 || mines > sorted.length) return null
    if (sorted.length === 0) return mines === 0 ? false : null
    const key = sorted.join(',')
    const knownMines = knownSets.get(key)
    if (knownMines !== undefined) return knownMines === mines ? false : null
    knownSets.set(key, mines)
    constraints.push({ cells: sorted, mines })
    return true
  }

  for (let index = 0; index < board.length; index += 1) {
    const cell = board[index]
    if (!cell.revealed || cell.adjacent === 0) continue
    const nearby = neighbors(index, config.rows, config.columns)
    const adjacentFlags = nearby.filter((neighbor) => board[neighbor].flagType !== null).length
    const hidden = nearby.filter((neighbor) => !board[neighbor].revealed && board[neighbor].flagType === null)
    if (addConstraint(hidden, cell.adjacent - adjacentFlags) === null) return null
  }

  if (addConstraint(unknown, config.mines - flags) === null) return null

  const originalConstraints = [...constraints]
  for (let first = 0; first < originalConstraints.length; first += 1) {
    for (let second = first + 1; second < originalConstraints.length; second += 1) {
      const left = originalConstraints[first]
      const right = originalConstraints[second]
      const smaller = left.cells.length <= right.cells.length ? left : right
      const larger = smaller === left ? right : left
      if (smaller.cells.length === larger.cells.length) continue

      const largerCells = new Set(larger.cells)
      if (!smaller.cells.every((cell) => largerCells.has(cell))) continue

      const smallerCells = new Set(smaller.cells)
      const difference = larger.cells.filter((cell) => !smallerCells.has(cell))
      if (addConstraint(difference, larger.mines - smaller.mines) === null) return null
    }
  }

  const moves = new Map<number, boolean>()
  for (const constraint of constraints) {
    if (constraint.mines !== 0 && constraint.mines !== constraint.cells.length) continue
    const isMine = constraint.mines === constraint.cells.length
    for (const index of constraint.cells) {
      const existing = moves.get(index)
      if (existing !== undefined && existing !== isMine) return null
      moves.set(index, isMine)
    }
  }

  return moves
}

function isGuessFree(board: Cell[], safeIndex: number, config: GameConfig): boolean {
  if (board[safeIndex].adjacent !== 0 || !revealSafeArea(board, safeIndex, config)) return false

  for (let step = 0; step < board.length; step += 1) {
    if (board.every((cell) => cell.revealed || cell.flagType !== null)) return true

    const moves = inferMoves(board, config)
    if (!moves || moves.size === 0) return false

    for (const [index, isMine] of moves) {
      if (isMine) {
        if (!board[index].mine) return false
        board[index].flagType = 'full'
      }
    }

    let revealedSafe = false
    for (const [index, isMine] of moves) {
      if (!isMine) {
        if (board[index].mine) return false
        if (!board[index].revealed) {
          if (!revealSafeArea(board, index, config)) return false
          revealedSafe = true
        }
      }
    }

    if (!revealedSafe && board.every((cell) => cell.revealed || cell.flagType !== null)) return true
  }

  return board.every((cell) => cell.revealed || cell.flagType !== null)
}

export function createBoard(config: GameConfig, safeIndex: number): Cell[] | null {
  if (config.halfBombs) return createCandidate(config, safeIndex)

  for (let attempt = 0; attempt < 2500; attempt += 1) {
    const candidate = createCandidate(config, safeIndex)
    if (isGuessFree(candidate.map((cell) => ({ ...cell })), safeIndex, config)) return candidate
  }

  return null
}
