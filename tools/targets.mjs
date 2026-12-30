// The pace the game is built for: minutes of play in each world, for the typical player.
const T = [['meadow', 25], ['canyon', 50], ['peaks', 80], ['hollow', 115], ['ocean', 150], ['volcano', 185], ['jungle', 225], ['isles', 310], ['sanctum', 390]]
// What the calibration aims at, in minutes. A little longer than the table in the late worlds, so that
// even the quickest player needs a full day, and corrected for what the simulated player loses between.
export const AIM = [24, 50, 79, 102, 160, 179, 235, 328, 434]
let total = 0
export const TARGETS = T.map(([id, took]) => ({ id, took, total: (total += took) }))
export const DAYS = ['hollow', 'jungle', 'isles', 'godfall'] // the regular player after 4, 8, 12 and 16 hours
export const HARD_LIMIT = 24 // h: nobody enters the last world sooner
