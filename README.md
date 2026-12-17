# Arcade Club

Arcade Club is a React and Vite game hub for eight standalone browser games. The React app owns the catalogue, search and category filters, featured carousel, hash-based navigation, and shared game player. Each game runs in an isolated iframe. Its page and gameplay logic are kept in separate files under `public/games/`.

## Run locally

```sh
npm install
npm run dev
```

## Production build

```sh
npm run build
npm run preview
```

The production output is written to `dist/`. Hash routes (`#/games/<game-id>`) work on static hosting without server-side route rewrites. Deploy the complete `dist/` directory so the game pages in `dist/games/` are included.

## Project layout

```text
public/games/       Standalone game documents
public/games/scripts/ One gameplay logic file per game
src/components/     Shared React UI components
src/data/           Game catalogue and featured game configuration
src/games/          Per-game React route components
src/pages/           Home and game player pages
src/App.jsx          Hash route selection
src/index.css        Shared responsive design system
```

The games retain their existing controls, score storage, and rendering loops. Some game documents load Three.js and fonts from their current external CDN URLs.
"# gameshub" 
