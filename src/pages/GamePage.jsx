import GamePlayer from '../components/GamePlayer.jsx'

function GamePage({ game }) {
  return (
    <main className="game-page">
      <header className="game-page-header">
        <a className="back-link" href="#/" aria-label="Back to all games">
          <span aria-hidden="true">←</span> All games
        </a>
        <a className="brand compact-brand" href="#/" aria-label="PlayArena home">
          <img className="brand-logo" src="/playarena-logo.svg" alt="PlayArena" width="120" height="38" />
          <span className="brand-icon" aria-hidden="true">✦</span>
          <span>Play<span className="brand-accent">Arena</span></span>
        </a>
        <span className="playing-indicator"><i /> PLAYING</span>
      </header>

      <div className="game-page-content">
        <div className="game-intro">
          <div>
            <p className="eyebrow">{game.category.toUpperCase()} GAME</p>
            <h1><span aria-hidden="true">{game.emoji}</span> {game.title}</h1>
            <p>{game.description}</p>
          </div>
          <div className="controls-note"><span aria-hidden="true">⌨</span><p><strong>How to play</strong>{game.controls}</p></div>
        </div>

        <GamePlayer game={game} />

        <div className="game-page-footer">
          <p>Ready for another round?</p>
          <a className="text-link" href="#games">Explore all games <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </main>
  )
}

export default GamePage
