import { useRef, useState } from 'react'

function GamePlayer({ game }) {
  const frameRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [frameVersion, setFrameVersion] = useState(0)

  function restartGame() {
    setLoading(true)
    setFrameVersion((version) => version + 1)
  }

  function enterFullscreen() {
    frameRef.current?.requestFullscreen?.()
  }

  return (
    <section className="player-card" aria-label={`${game.title} game player`}>
      <div className="player-toolbar">
        <div className="player-game-name">
          <span aria-hidden="true">{game.emoji}</span>
          <span>{game.title}</span>
        </div>
        <div className="player-actions">
          <button className="toolbar-button" type="button" onClick={restartGame}>
            <span aria-hidden="true">↻</span> Restart
          </button>
          <button className="toolbar-button" type="button" onClick={enterFullscreen}>
            <span aria-hidden="true">⛶</span> Fullscreen
          </button>
        </div>
      </div>

      <div className="game-stage">
        {loading && (
          <div className="game-loading" role="status" aria-live="polite">
            <span className="loading-mark" aria-hidden="true">{game.emoji}</span>
            <span className="loading-spinner" aria-hidden="true" />
            <span>Loading game…</span>
          </div>
        )}
        <iframe
          key={`${game.id}-${frameVersion}`}
          ref={frameRef}
          className="game-frame"
          src={`/games/${game.id}.html`}
          title={game.title}
          allow="fullscreen; autoplay; gamepad"
          allowFullScreen
          onLoad={() => setLoading(false)}
        />
      </div>
    </section>
  )
}

export default GamePlayer
