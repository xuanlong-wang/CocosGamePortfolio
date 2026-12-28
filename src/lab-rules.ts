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
