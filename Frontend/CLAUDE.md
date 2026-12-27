# Frontend

The Angular application of LetsDate: Angular 22, Angular Material, TypeScript 6 in strict mode. The rules of the repository are in
[../AGENTS.md](../AGENTS.md). This file says how the code here is written.

## Commands

Node `^24.15` or `>=26`. Run them in this folder.

| Command                                | What                                                                                                            |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npm ci`                               | installs the packages of the lock file                                                                          |
| `npm start`                            | development server on http://localhost:4210; `/api` and `/hubs` go to http://localhost:5100 (`proxy.conf.json`) |
| `npm run build`                        | production build in `dist/`; it must not print a warning                                                        |
| `npm test`                             | unit tests (Vitest, `src/**/*.spec.ts`)                                                                         |
| `npm run lint`, `npm run format:check` | ESLint without a single warning, Prettier (`npm run format` writes)                                             |
| `npm run e2e`                          | Playwright on 360, 768 and 1440 pixels against `dist/`, so **build first**                                      |
| `npm run screenshots`                  | every page in light and dark; the folder is in `SCREENSHOTS`, default `test-results/screenshots`                |

Playwright needs its browser once: `npx playwright install chromium`.

## Where things are

| Folder in `src/app/` | What                                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------------------------- |
| `api/`               | the data: models, one abstract class for each area, and `providers.ts`, which says who implements it      |
| `api/demo/`          | demo data in the memory of the page, until the server has the endpoints                                   |
| `core/`              | one of each: session, guards, errors, connection, unread count, theme, title and focus after a navigation |
| `layout/`            | the frame with the navigation, and the frame of the account pages                                         |
| `shared/`            | parts that more than one feature uses                                                                     |
| `features/`          | the pages. A feature does not import from another one; what two of them need goes to `shared/`            |

`src/theme/_tokens.scss` has the colors, `src/styles.scss` the Material theme and the few global classes.

## Patterns

- Standalone components with `inject()`, `input()`, `output()` and signals. There is no zone.js: a value that the page shows is a signal.
- Data for a page comes from `rxResource`. A `hasValue()` check comes before every `value()`, which throws after an error.
  `lastValue(resource)` keeps the old list on the page while the next one loads.
- Every page is loaded lazily in `app.routes.ts` and has a `title` there and one `<h1>`. Filters, page numbers and tabs live in the
  address, so that a reload and the back button work.
- Forms are Signal Forms: `form(model, rules, { submission: submission(send) })` with `[formRoot]`. `submission` puts the errors of
  the server at their fields and the others into `<app-form-error>`.
- Pages see one kind of error, `AppError` (`core/http/app-error.ts`). The interceptor makes it out of every failed request and ends the
  session after a 401. Show it with `<app-load-state>` or `toasts.failed(error)`; do not write `catch` blocks that show their own text.
- Addresses have ids, not names: `/members/:id`, `/messages/:conversationId`.
- Ids that the browser makes come from `newId()`. `crypto.randomUUID` is missing without HTTPS.
- Return addresses go through `safeReturnUrl`, so that a link cannot lead to another site.

## Shared parts

| Part                                                                                                         | Use                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `matButton="filled"`                                                                                         | the one main action of a view. Others are `outlined` or plain. Add the class `danger` when something is deleted          |
| `<app-submit-button [busy]="form().submitting()">`                                                           | sends a form; it cannot be pressed twice and keeps the focus. `danger` for deleting                                      |
| `<app-text-field>`, `<app-number-field>`, `<app-select-field>`, `<app-date-field>`, `<app-date-range-field>` | a labeled field with its error text: `label`, `[field]`, and `hint`, `[rows]`, `type`, `[choices]` where they make sense |
| `ConfirmService.ask({ title, text, confirm, danger })`                                                       | asks before something is lost; resolves to `true` or `false`                                                             |
| `Toasts.done(text)`, `Toasts.failed(error)`                                                                  | a short message. A success disappears, an error stays until it is closed                                                 |
| `<app-load-state [of]="resource">`                                                                           | loading, offline, not found, no permission and error with "Try again". It shows nothing when there is data               |
| `<app-state-panel heading text icon>`                                                                        | an empty state, with a button inside when there is something to do                                                       |
| `<app-avatar [name] [photoUrl] [online] [size]>`                                                             | photo or first letter, with the online mark                                                                              |
| `<app-member-grid [members]>`, `<app-member-card>`, `<app-photo-grid>`                                       | members with the like button, photos                                                                                     |
| `<app-paginator [page] [pageSize] [total] (pageChange)>`                                                     | hidden when everything fits on one page                                                                                  |
| `<app-tab-bar label [tabs] [selected]>`                                                                      | tabs in the query parameter `tab`; `tabOrFirst` reads it                                                                 |
| `<mat-icon svgIcon="name">`                                                                                  | an icon from the list in `shared/icons.ts`; add a new one there                                                          |

## Look

- Gray surfaces, orange only for the main action and small marks. No other colors, decoration or banners.
- Colors come from the tokens `--mat-sys-*` and `--app-*`, never as a value in a component. Each has a light and a dark side.
- `--app-brand` (#e95420) does not have enough contrast under white text (3.7:1). It is for marks without text; buttons and links use
  the primary color of the theme, which is darker in light mode.
- Layouts start at 360 pixels and grow with `min-width`. Nothing scrolls sideways.
- Pictures of members are square, as the member cropped them: `aspect-ratio: 1`, no `object-fit: cover`.
- No controls of the browser: use the shared fields.
- American spelling. Say what happened and what to do next. Pictures of people are drawn, never photos.

## Demo data

All of `api/` answers from `api/demo/` at the moment, **also in the production build**. Any user name works for signing in, and the
password `wrong` is refused. `sessionStorage['letsdate.demo']` changes the behavior (`Scenario` in `api/demo/scenario.ts`), for example
`{"user":"anna","fail":"server"}` or `{"options":{"setupNeeded":true}}`. The tests use it through `useScenario` in `e2e/app.ts`.

To replace an area, extend its abstract class with one that calls the generated client, and name it in `api/providers.ts`. The pages do
not change. When the last one is replaced, delete `api/demo/` and give the browser tests answers with `page.route`.

Rules the real implementation has to keep:

- `options().setupNeeded`: the sign-in page shows the form for the first administrator instead of the login, and registration is closed.
- `Thread.writing` is `blocked-by-me` only for the person who blocked. Everybody else gets `closed`, whatever the reason is, without
  photo and online state. The page shows no more than that, and the server must not send more either.
- `MessagesApi.open(memberId)` gives the id of the conversation and creates it when there is none. Use `OpenConversation` for a button.
- A message is sent again with the same `id`, so the server can recognize it.

## Tests

- A shared part has a unit test, and so has logic with cases. Material parts are used through their harnesses.
- A new page goes into the list in `e2e/app.ts`. It is then checked for its heading, errors in the console, sideways scrolling and
  accessibility (axe), and gets its screenshots, in both themes and at all three widths.
- One rule is switched off for one check: `region` while a menu is open, because Material puts menus at the end of the document.
- Look at the screenshots after a visual change. The tests do not see that something is ugly.
