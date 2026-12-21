import { useEffect, useRef } from 'react'
import './SplashScreen.css'

function SplashScreen({ onFinish }) {
  const skipButtonRef = useRef(null)

  useEffect(() => {
    const previousFocus = document.activeElement
    const previousBodyOverflow = document.body.style.overflow
    const previousRootOverflow = document.documentElement.style.overflow
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(onFinish, reduceMotion ? 1200 : 2300)
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onFinish()
    }

    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    skipButtonRef.current?.focus({ preventScroll: true })
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousRootOverflow
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true })
      }
    }
  }, [onFinish])

  return (
    <section className="splash-screen" role="dialog" aria-modal="true" aria-labelledby="splash-title" aria-describedby="splash-description">
      <div className="splash-grain" aria-hidden="true" />
      <div className="splash-frame">
        <header className="splash-header">
          <a className="brand splash-brand" href="#/" tabIndex={-1} aria-label="PlayArena home">
            <img className="brand-logo" src="/playarena-logo.svg" alt="PlayArena" width="140" height="44" />
            <span className="brand-icon" aria-hidden="true">✦</span>
            <span>Play<span className="brand-accent">Arena</span></span>
          </a>
          <span className="splash-header-note"><i /> YOUR MINI BREAK STARTS HERE</span>
        </header>

        <div className="splash-main">
          <div className="splash-art" aria-hidden="true">
            <div className="splash-orbit splash-orbit-a" />
            <div className="splash-orbit splash-orbit-b" />
            <span className="splash-star splash-star-a">✦</span>
            <span className="splash-star splash-star-b">✧</span>
            <span className="splash-star splash-star-c">✦</span>
            <div className="splash-machine">
              <div className="machine-top"><span>PLAYARENA</span><i>★ ★ ★</i></div>
              <div className="machine-screen">
                <span className="machine-game-icon">🎮</span>
                <span className="machine-spark">✦</span>
              </div>
              <div className="machine-controls"><i /><b /><b /><b /></div>
            </div>
            <span className="splash-floating-icon splash-icon-a">🐤</span>
            <span className="splash-floating-icon splash-icon-b">⚽</span>
            <span className="splash-floating-icon splash-icon-c">🧸</span>
          </div>

          <div className="splash-copy">
            <p className="splash-eyebrow"><span /> WELCOME TO PLAYARENA</p>
            <h1 id="splash-title">PLAY.<br />PAUSE.<br /><span>REPEAT.</span></h1>
            <p className="splash-description" id="splash-description">Pick a game. Chase a high score.<br />Make this little break yours.</p>
            <div className="splash-loading-row" role="status" aria-live="polite">
              <span className="splash-spinner" aria-hidden="true" />
              <span>Getting your games ready</span>
              <b>08 READY</b>
            </div>
            <div className="splash-progress" aria-hidden="true"><span /></div>
          </div>
        </div>

        <footer className="splash-footer">
          <span><b>✦</b> EIGHT GAMES. ONE HAPPY PLACE.</span>
        <button ref={skipButtonRef} className="splash-skip" type="button" onClick={onFinish}>
            Skip intro <span aria-hidden="true">↗</span>
          </button>
        </footer>
      </div>
    </section>
  )
}

export default SplashScreen
