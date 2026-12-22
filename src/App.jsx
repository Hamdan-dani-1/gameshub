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
    const title = selectedGame
      ? `${selectedGame.title} Online | ArcadNest`
      : 'ArcadNest | Free Online Games, No Download'
    const description = selectedGame
      ? `${selectedGame.description} Play this free ${selectedGame.category.toLowerCase()} browser game on ArcadNest, with no download needed.`
      : 'Play free online games on ArcadNest. Enjoy action games, puzzle games, and skill challenges in your browser with no download or sign-up.'

    document.title = title
    let metaDescription = document.querySelector('meta[name="description"]')
    if (!metaDescription) {
      metaDescription = document.createElement('meta')
      metaDescription.name = 'description'
      document.head.append(metaDescription)
    }
    metaDescription.content = description

    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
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
