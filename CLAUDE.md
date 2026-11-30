# CLAUDE.md

Read `AGENTS.md` first: it is the mandatory development specification for this project (stack, naming, styling, strings, testing, SEO, …). The rules below are highlighted because they are easy to forget.

## Dialogs and Pop-ups

- **Never use `window.alert()`, `window.confirm()` or `window.prompt()`** in new or modified code (details: `AGENTS.md` §12.1).
- Confirmations use `components/ui/ConfirmModal`; text input (rename etc.) uses a Mantine `Modal` with a form (see `components/dashboard/books/SeriesTab.tsx`).
- Show errors inside the pop-up and keep it open; show a loading state on the confirm button and lock the window while the request runs.
- When touching a file that still uses `alert` / `confirm` / `prompt`, migrate those calls to the pop-up.
