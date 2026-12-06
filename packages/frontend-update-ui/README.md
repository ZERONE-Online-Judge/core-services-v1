# ZOJ frontend updates

Canonical extraction of the Contest frontend update notice and safety engine.
Platforms supply their existing modal controls, route identity, current build
version and React Query mutation count. They do not implement another banner.

Import `useFrontendUpdateBlocker` for code drafts and multi-step operations;
wrap writes with `protectFrontendWrite` until the response is fully processed.
The monitor fetches the public `/version.json` manifest without credentials.
The build plugin exports the same manifest and HTML version marker as Contest.

Tailwind consumers include `@source "../node_modules/@zoj/frontend-update-ui/src"`
from their `src/index.css` so the shared notice keeps the existing appearance.
