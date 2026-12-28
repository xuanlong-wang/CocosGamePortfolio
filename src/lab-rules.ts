// Small, deterministic examples of the game rules. Coordinates are zero-based.
export function completedLines(board: readonly string[]) {
  const width = board[0].length
  const rows = board.map((row, y) => Array.from(row, (_, x) => y * width + x))
  const columns = rows[0].map(x => rows.map(row => row[x]))
  const lines = [...rows, ...columns].filter(line =>
    line.every(i => board[Math.floor(i / width)][i % width] !== '.'))
  const hits = new Set(lines.flat())
  const overlap = lines.flat().length - hits.size
  return { lines, hits, overlap }
}

// All arrows in this example share one horizontal channel.
export interface Arrow {
  name: string
  x: number
  direction: 1 | -1
}

export function solveArrows(arrows: readonly Arrow[]) {
  const pending = new Set(arrows)
  const order: string[] = []
  while (pending.size) {
    const lane = [...pending]
    const free = lane.filter(a => !lane.some(b => (b.x - a.x) * a.direction > 0))
    if (!free.length) break
    for (const arrow of free) {
      pending.delete(arrow)
      order.push(arrow.name)
    }
  }
  return { order, deadlocked: pending.size > 0 }
}

// A breadth-first search starts at the nest. An occupied cell is never
// traversable, even after reservation, until the worker actually collects it.
export function reserveBlocks(map: readonly string[], workers: string[]) {
  const width = map[0].length
  const cells = map.join('')
  const nest = cells.indexOf('@')
  const reserved = new Set<number>()
  return workers.map(color => {
    const queue = [nest]
    const seen = new Set(queue)
    for (let head = 0; head < queue.length; head++) {
      const pos = queue[head]
      for (const next of [pos - width, pos - 1, pos + 1, pos + width]) {
        if (next < 0 || next >= cells.length || seen.has(next)) continue
        if (Math.abs(pos % width - next % width) > 1) continue
        seen.add(next)
        if (cells[next] === '.') queue.push(next)
        if (cells[next] === color && !reserved.has(next)) {
          reserved.add(next)
          return next
        }
      }
    }
    return -1
  })
}

// Alternative first deliveries on level 30. Each leg needs its own suit
// in order and burns one drop. Only the detour needs a run of five.
export function flight(detour: boolean, state: {
  letters: number, run: number, fuel: number, suits: string, hasStamp: boolean
}) {
  const route = detour ? '♠♣♦' : '♥♦'
  const ready = state.letters >= 2 && (!detour || state.run >= 5)
  const delivered = ready && state.suits === route && state.fuel >= route.length
  const spent = delivered ? route.length : 0
  return {
    route, delivered, spent, remaining: state.fuel - spent,
    stamp: delivered && detour && !state.hasStamp,
  }
}

// Local coordinates for the illustrated strip of road in Placement.ts.
export const pitch = 30
export const pad = pitch * 2
export const roadY = 180

export function towerPlacement(touchX: number, touchY: number) {
  const x = Math.round(touchX / pitch) * pitch
  const y = Math.round(touchY / pitch) * pitch
  const blocked = Math.abs(y - roadY) < pad
  return { x, y, blocked }
}

// Starpatch Pier, Levels.json, level 1. The gallery zooms in on the middle
// 5 × 5 cells, but the search, score and upgrade check use the whole board.
export const pierBoard = [
  'PPRBBRYGGR', 'GGRPGBBRPY', 'RBPPGRPBYG', 'BRRGYYPRBG', 'GGPYYYGGBR',
  'RBGGYYBRRP', 'PPBRGBGPYG', 'YGRPBBYGGP', 'RYGPRGGPRY', 'GBBYBBBRPP',
].join('')

export function pierVolley(start: number, seconds = 36) {
  if (!Number.isInteger(start) || !pierBoard[start]) throw new RangeError('Invalid star cell')
  const group = new Set([start])
  for (const cell of group) {
    const col = cell % 10
    const adjacent = [cell - 10, cell + 10]
    if (col > 0) adjacent.push(cell - 1)
    if (col < 9) adjacent.push(cell + 1)
    for (const next of adjacent) {
      if (pierBoard[next] === pierBoard[start]) group.add(next)
    }
  }
  if (group.size < 2) throw new RangeError('A match needs at least two stars')
  const shots = group.size
  // Pack the surviving stars down, then shift nonempty columns left.
  const columns: string[] = []
  for (let x = 0; x < 10; x++) {
    let column = ''
    for (let i = x; i < 100; i += 10) if (!group.has(i)) column += pierBoard[i]
    if (column) columns.push(column.padStart(10, '.'))
  }
  const hasMatch = columns.some((column, x) => Array.from(column).some((color, y) =>
    color !== '.' && (color === column[y+1] || color === columns[x+1]?.[y])))
  const bonus = Math.min(shots * .5, Math.max(0, 41 - seconds))
  return { group, shots, points: 5 * shots ** 2, bonus, time: seconds + bonus, upgrade: shots >= 6 && hasMatch }
}
