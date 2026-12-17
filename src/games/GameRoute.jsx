import GamePage from '../pages/GamePage.jsx'
import { games } from '../data/games.js'

function GameRoute({ gameId }) {
  const game = games.find((item) => item.id === gameId)
  return game ? <GamePage game={game} /> : null
}

export default GameRoute
