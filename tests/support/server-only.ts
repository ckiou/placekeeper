// Unit tests run outside React Server Components, where the real `server-only` package
// throws on import. This empty stand-in lets tests load server modules; the build still
// uses the real package, so server code still can't reach the browser.
export {};
