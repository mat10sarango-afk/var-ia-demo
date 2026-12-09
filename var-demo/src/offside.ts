// Lógica pura del fuera de juego (ataque hacia la derecha, x en metros, cancha 105 x 68).
export type Player = { id: string; team: 'att' | 'def'; x: number; y: number; label: string }
export type Ball = { x: number; y: number }

const HALFWAY = 52.5

// Línea = lo más adelantado entre: penúltimo defensor, el balón y la mitad de cancha.
export function secondLastDefender(defenders: Player[]): Player {
  const sorted = [...defenders].sort((a, b) => b.x - a.x) // mayor x = más cerca del arco
  return sorted[1] ?? sorted[0]
}

export function offsideLine(defenders: Player[], ball: Ball): number {
  return Math.max(secondLastDefender(defenders).x, ball.x, HALFWAY)
}

export type Verdict = { id: string; offside: boolean; marginCm: number }

export function judge(attackers: Player[], line: number): Verdict[] {
  return attackers.map(a => ({
    id: a.id,
    offside: a.x > line,
    marginCm: Math.round((a.x - line) * 100),
  }))
}
