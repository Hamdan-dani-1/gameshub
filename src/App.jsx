import { useCallback, useEffect, useState } from 'react'
import SplashScreen from './components/SplashScreen.jsx'
import { gameRoutes } from './games/index.jsx'
import HomePage from './pages/HomePage.jsx'
import { games } from './data/games.js'

function getGameFromHash() {
  const match = window.location.hash.match(/^#\/games\/([^/]+)$/)
  return match ? decodeURIComponent(match[1]) : null
}

function App() {
  const [gameId, setGameId] = useState(getGameFromHash)
  const [showSplash, setShowSplash] = useState(true)
  const selectedGame = games.find((game) => game.id === gameId)
  const SelectedGamePage = gameRoutes[gameId]
  const dismissSplash = useCallback(() => setShowSplash(false), [])

  useEffect(() => {
    const syncRoute = () => setGameId(getGameFromHash())
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  useEffect(() => {
    document.title = selectedGame
      ? `${selectedGame.title} | Arcade Club`
      : 'Arcade Club | Play free browser games'
  }, [selectedGame])

  return (
    <>
      <div inert={showSplash}>
        {selectedGame && SelectedGamePage ? <SelectedGamePage /> : <HomePage />}
      </div>
      {showSplash && <SplashScreen onFinish={dismissSplash} />}
    </>
  )
}

export default App
