---
name: add-react-feature
description: Add or change a user interface feature in the React frontend, with API calls, states, accessibility and tests. Use for any new screen, form or component that users see.
---

# Add a React feature

Paths are relative to the frontend folder. Copy the shape of the best existing feature in
`src/features`. In a new repository, use the payments example in `agentic-sdlc-starter`.

1. Create `src/features/<name>/` with an `index.ts` that exports only what `src/app` needs.
2. Never import from another feature. Move code that two features share into `src/shared`.
3. Put API calls in `<name>Api.ts` and use `request()` from `src/shared/api/client`. Keep money as
   a string.
4. Handle every state: idle, sending, success, rejected by the backend, and network failure. Model
   them as one union type, not as several booleans.
5. Accessibility: a label for each input, real `button` elements, `role="status"` for success and
   `role="alert"` for errors.
6. Write tests from the user's side: find elements by role or label, act with `user-event`, and
   stub only `fetch`. Do not test state or internals. Cover each state from step 4.
7. Run `npm run format` and then `npm run verify` in the frontend folder.
