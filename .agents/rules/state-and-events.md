# State and events

A global store (a module-level store read with `useSyncExternalStore`) is the exception, not the default way for one part of the app to reach another. Before adding one, ask who waits for the answer.

- Use a global store only for:
  - **state that changes over time and several consumers follow**: session, subscription, startup config;
  - **a single app-wide surface any feature may raise**: the auth prompt (`authPromptStore`), toasts;
  - **events that originate outside the app's own call chain**: storage events from another tab, errors raised inside the HTTP layer.
- An instruction from one place to another ("open Gotty Plus", "reload the feed") is not a store. Navigate with the URL (`router.push('/plus?source=…')`, search params), return a result to the caller, or keep it as local state (`useState`/`useRef`) of the component or provider that acts on it.
- Warning signs that a store should be a call, a URL, or local state: it has one writer and one reader; the reader keeps a "pending" value to remember a request; a request travels through the store only to reach the code that will act on it.
- Read any store with `useSyncExternalStore`, never by copying it into state inside an effect.
