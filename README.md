# thegreatshinobiowl.github.io

Julian's public pages (GitHub Pages, branch main, root).

- `bloc/`: Bloc's public address. It shows the app in a frame, or opens it directly where a frame can't sign in.
- `beta/`: the same for Julian's beta. The page itself is `frame/` (`frame.js`: the frame, the opening, offline and not-in-a-frame screens, the bridge's page side; `frame.css`;
  `sw-core.js`: the service worker both addresses load, so the opening screen comes up without signal); an address only names its app's id.
- `icons/`: Bloc's icons (made by `kit/icons.py`).
- `/`: the homepage (what Bloc is, Open Bloc, the privacy policy link; a join link that reaches it forwards to `bloc/`).
- `privacy/`: the privacy policy (the one on Google's consent screen). `site.css` + `fonts/` (self-hosted, OFL: Fraunces + IBM Plex) serve both; `frame/` uses the app's Google Sans Flex from there (Latin, weights 400–700, its ends rounded).
- `/kurs/` is a different repo (`kurs`, the course app's kids' link), not this one.

Source: the private repo `climbing-apps`, folder `site/`. Change it there; this repo is a copy.
