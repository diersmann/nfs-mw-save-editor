import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';

export { PAGES, SITE_NAME } from './site';

/** A page's opening screen as HTML. Used only at build time by scripts/prerender.mjs. */
export const render = (path: string) =>
  renderToString(
    <StrictMode>
      <App path={path} />
    </StrictMode>,
  );
