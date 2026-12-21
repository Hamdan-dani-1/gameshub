import { useEffect, useMemo, useState } from 'react'
import { categories, featuredGameIds, games } from '../data/games.js'

function HomePage() {
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [slideIndex, setSlideIndex] = useState(0)
  const [carouselPaused, setCarouselPaused] = useState(false)

  const featuredGames = featuredGameIds
    .map((id) => games.find((game) => game.id === id))
    .filter(Boolean)
  const featuredGame = featuredGames[slideIndex % featuredGames.length]

  const visibleGames = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return games.filter((game) => {
      const matchesCategory = category === 'All' || game.category === category
      const matchesQuery = !normalizedQuery
        || `${game.title} ${game.description} ${game.category}`.toLowerCase().includes(normalizedQuery)
      return matchesCategory && matchesQuery
    })
  }, [category, query])

  useEffect(() => {
    if (carouselPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const timer = window.setInterval(() => {
      setSlideIndex((current) => (current + 1) % featuredGames.length)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [carouselPaused, featuredGames.length])

  function playRandomGame() {
    const randomGame = games[Math.floor(Math.random() * games.length)]
    window.location.hash = `/games/${randomGame.id}`
  }

  function moveSlide(direction) {
    setSlideIndex((current) => (current + direction + featuredGames.length) % featuredGames.length)
  }

  return (
    <div className="site-shell">
      <div className="string-lights" aria-hidden="true">
        {Array.from({ length: 24 }, (_, index) => <i key={index} />)}
      </div>

      <header className="site-header">
        <a className="brand" href="#/" aria-label="PlayArena home">
          <img className="brand-logo" src="/playarena-logo.svg" alt="PlayArena" width="155" height="48" />
          <span className="brand-icon" aria-hidden="true">✦</span>
          <span>Play<span className="brand-accent">Arena</span></span>
        </a>
        <nav className="header-nav" aria-label="Main navigation">
          <a href="#games">Games</a>
          <button className="button button-small button-outline" type="button" onClick={playRandomGame}>
            Surprise me <span aria-hidden="true">↗</span>
          </button>
        </nav>
      </header>

      <main>
        <section
          className="hero wrap"
          aria-label="Featured games"
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          onFocus={() => setCarouselPaused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setCarouselPaused(false)
          }}
        >
          <div className="hero-copy" key={featuredGame.id}>
            <p className="eyebrow"><span className="status-dot" /> PLAYARENA IS OPEN</p>
            <p className="hero-kicker">Free online games, ready when you are</p>
            <h1>Pick a game.<br /><span>Jump in and play.</span></h1>
            <p className="hero-description">Play free browser games with no download. Find a quick puzzle, action challenge, or skill game and start your next round.</p>
            <div className="hero-actions">
              <a className="button button-primary" href={`#/games/${featuredGame.id}`}>
                Play {featuredGame.title} <span aria-hidden="true">→</span>
              </a>
              <a className="text-link" href="#games">Browse all games <span aria-hidden="true">↓</span></a>
            </div>
          </div>

          <div className="hero-art" key={`art-${featuredGame.id}`}>
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <span className="spark spark-one" aria-hidden="true">✦</span>
            <span className="spark spark-two" aria-hidden="true">✧</span>
            <span className="spark spark-three" aria-hidden="true">✦</span>
            <div className="hero-game-icon" style={{ '--game-accent': featuredGame.accent }} aria-hidden="true">
              {featuredGame.emoji}
            </div>
            <div className="hero-game-label">
              <span>NOW PLAYING</span>
              <strong>{featuredGame.title}</strong>
            </div>
          </div>

          <div className="carousel-controls" aria-label="Featured game slides">
            <button type="button" onClick={() => moveSlide(-1)} aria-label="Previous featured game">←</button>
            <div className="carousel-dots">
              {featuredGames.map((game, index) => (
                <button
                  key={game.id}
                  type="button"
                  aria-label={`Show ${game.title}`}
                  aria-current={index === slideIndex ? 'true' : undefined}
                  onClick={() => setSlideIndex(index)}
                />
              ))}
            </div>
            <button type="button" onClick={() => moveSlide(1)} aria-label="Next featured game">→</button>
          </div>
        </section>

        <div className="ticker" aria-hidden="true">
          <div>{games.map((game) => <span key={game.id}>{game.emoji} {game.title}<b>✦</b></span>)}</div>
        </div>

        <section className="games-section wrap" id="games">
          <div className="section-heading">
            <div>
              <p className="eyebrow">FIND YOUR NEXT FAVORITE</p>
              <h2>All games <span>{games.length}</span></h2>
            </div>
            <label className="search-box">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search games"
                aria-label="Search games"
              />
            </label>
          </div>

          <div className="game-filters" aria-label="Filter games by category">
            {categories.map((item) => (
              <button
                className={category === item ? 'filter-chip active' : 'filter-chip'}
                type="button"
                key={item}
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          {visibleGames.length > 0 ? (
            <div className="game-grid">
              {visibleGames.map((game) => (
                <a
                  className="game-card"
                  href={`#/games/${game.id}`}
                  key={game.id}
                  style={{ '--game-accent': game.accent }}
                >
                  <div className="game-card-art" aria-hidden="true">
                    {game.thumbnail ? <img src={game.thumbnail} alt="" loading="lazy" /> : <span>{game.emoji}</span>}
                  </div>
                  <div className="game-card-copy">
                    <div className="game-card-title-row">
                      <h3>{game.title}</h3>
                      <span className="play-arrow" aria-hidden="true">↗</span>
                    </div>
                    <p>{game.description}</p>
                    <div className="game-card-meta"><span>{game.category}</span><span>PLAY NOW <b>→</b></span></div>
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span aria-hidden="true">🔎</span>
              <h3>No games found</h3>
              <p>Try a different name or category.</p>
              <button className="text-link" type="button" onClick={() => { setQuery(''); setCategory('All') }}>
                Clear filters
              </button>
            </div>
          )}

          <div className="seo-intro">
            <h2>Free browser games to play online</h2>
            <p>Play free online games on PlayArena, straight in your browser with no download or sign-up. Choose from quick action games, colorful puzzle games, and skill challenges on desktop, tablet, or mobile.</p>
          </div>
        </section>
      </main>

      <footer className="site-footer wrap">
        <a className="brand" href="#/">
          <img className="brand-logo" src="/playarena-logo.svg" alt="PlayArena" width="135" height="42" />
          <span className="brand-icon" aria-hidden="true">✦</span>
          <span>Play<span className="brand-accent">Arena</span></span>
        </a>
        <p>Pick a game, take a break, have fun.</p>
        <div className="footer-credit">
          <span>© 2026 PlayArena</span>
          <span>Developed by <a href="https://www.hashtagmedia.ae" target="_blank" rel="noopener noreferrer">Team Hashtag Media</a></span>
        </div>
        <a href="#games">Back to games ↑</a>
      </footer>
    </div>
  )
}

export default HomePage
