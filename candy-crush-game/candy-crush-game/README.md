# 🍬 Candy Crush Game

A fully playable Candy Crush-style match-3 game built with pure HTML, CSS, and JavaScript.

## How to Play

1. Open `index.html` in any web browser — no installation needed!
2. Click a candy, then click an adjacent candy to swap them.
3. Match **3 or more** candies of the same type in a row or column to clear them.
4. Reach the **target score** before running out of moves to advance to the next level!

## Features

- 🎮 8×8 grid with 7 candy types
- ⛓️ Chain reactions (cascading matches)
- 💡 Hint system (auto-highlights after 4 seconds of inactivity)
- 🔄 Auto-shuffle if no valid moves exist
- 📈 Level progression with increasing difficulty
- 🏆 Score multiplier per level
- ✨ Smooth animations (pop, fall, shake, hint pulse)
- 📱 Responsive design (works on mobile)

## Files

| File | Description |
|------|-------------|
| `index.html` | Game structure |
| `style.css`  | All visual styling and animations |
| `game.js`    | Full game logic |

## How to Extend

- Add new candy types in the `CANDIES` array in `game.js`
- Change grid size by modifying the `GRID` constant
- Add special candies (striped, wrapped) by extending the match logic
- Add sound effects by hooking into `processMatches()`

Enjoy! 🍭
