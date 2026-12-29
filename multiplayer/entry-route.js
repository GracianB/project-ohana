// GitHub Pages serves the solo game and can link to the online lobby, but the
// project-ohana Pages host cannot run the lobby backend. Keep the destination
// fixed on the live multiplayer Pages lobby and leave other hosts alone.
const PAGES_ORIGIN = 'https://gracianb.github.io';
const PAGES_LOBBY_PATHS = new Set([
  '/project-ohana/multiplayer',
  '/project-ohana/multiplayer.html',
  '/project-ohana/multiplayer/',
]);

export function multiplayerEntryRedirect(href) {
  let source;
  try { source = new URL(href); } catch { return null; }
  if (source.origin !== PAGES_ORIGIN || !PAGES_LOBBY_PATHS.has(source.pathname)) return null;
  const target = new URL('https://gracianb.github.io/project-ohana-multiplayer/multiplayer');
  target.search = source.search;
  target.hash = source.hash;
  return target.href;
}
