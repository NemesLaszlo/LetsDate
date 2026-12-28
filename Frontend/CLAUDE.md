# Frontend

The Angular application of LetsDate: Angular 22, Angular Material, TypeScript 6 in strict mode. The rules of the repository are in
[../AGENTS.md](../AGENTS.md). This file says how the code here is written.

## Commands

Node `^24.15` or `>=26`. Run them in this folder.

| Command                                | What                                                                                                                                                      |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`                               | installs the packages of the lock file                                                                                                                    |
| `npm start`                            | development server on http://localhost:4210; `/api` and `/hubs` go to http://localhost:5100 (`proxy.conf.json`). Another port: `npm start -- --port 4230` |
| `npm run start:server`                 | the same with the data of the server instead of the demo data (see "Demo data")                                                                           |
| `npm run build`                        | production build in `dist/`; it must not print a warning                                                                                                  |
| `npm run api`                          | writes the client in `src/app/api/generated/` from `../Backend/openapi.json`                                                                              |
| `npm run api:check`                    | fails when the client is not the one that this file gives; it writes the right one at the same time                                                       |
| `npm test`                             | unit tests (Vitest, `src/**/*.spec.ts`)                                                                                                                   |
| `npm run lint`, `npm run format:check` | ESLint without a single warning, Prettier (`npm run format` writes)                                                                                       |
| `npm run typecheck`                    | the types of the browser tests; `npm run build` and `npm test` check those of the application                                                             |
| `npm run e2e`                          | Playwright against `dist/`, so **build first**. It uses port 4211; the variable `PORT` changes it for a second run at the same time                       |
| `npm run screenshots`                  | every page in light and dark; the folder is in `SCREENSHOTS`, default `test-results/screenshots`                                                          |

Playwright needs its browser once: `npx playwright install chromium`.

## Where things are

| Folder in `src/app/` | What                                                                                                                                                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `api/`               | the data: for each area one file with its abstract class and its types. `data.ts` says who implements it, `providers.ts` loads that behind the sign-in, `chat-hub.ts` has the names and types of the chat connection |
| `api/demo/`          | demo data in the memory of the page, one file for each area                                                                                                                                                          |
| `api/server/`        | the same areas from the server: each class sends requests of the generated client and turns the answer into the types of the pages                                                                                   |
| `api/generated/`     | the client that `npm run api` writes. Nobody edits it by hand, and only `api/` uses it                                                                                                                               |
| `core/`              | one of each: name of the application, session, guards, errors, connection, counts, who is online, theme, title, focus, visible area                                                                                  |
| `layout/`            | the frame with the main navigation, the areas (administration, moderation) with their pages, the frame of the account pages                                                                                          |
| `dating/`            | what makes this a dating application: gender, date of birth, the complete profile and how the filter is read and written                                                                                             |
| `shared/`            | parts that more than one feature uses                                                                                                                                                                                |
| `features/`          | the pages, one folder for each feature, with its `routes.ts`                                                                                                                                                         |
| `components/common/` | new parts that several pages use, one folder for each: `<name>.component.ts`, `.html`, `.scss` and `.spec.ts`                                                                                                        |
| `services/`          | new classes that hold state or do work: `services/<name>/<name>.service.ts`. `services/api/` has new areas of data, with `server/` and `demo/` in it                                                                 |
| `helpers/`           | new plain functions, each file named after what it does                                                                                                                                                              |

The last three are the layout for everything new. HTML and styles are always files of their own there, and imports between the folders use
`@components/`, `@services/` and `@helpers/`. What is older stays in its folder.

ESLint keeps the borders: a feature does not import from another one, and nothing outside imports from a feature except `app.routes.ts`.
What two features need goes to `shared/`, or to `dating/` when it is about dating.

`core/session.ts`, `core/guards.ts`, `api/account-api.ts` and `features/account/` know nothing about dating, so that another application can
copy them. The one exception is marked in `register-page.ts`, where the registration includes the fields of `dating/`. The name, the logo
and the start page are in `core/app-info.ts` and nowhere else, except the `<title>` in `index.html`.

`src/theme/_tokens.scss` has the colors, `src/styles.scss` the Material theme and the few global classes.

## Patterns

- Standalone components with `inject()`, `input()`, `output()` and signals. There is no zone.js: a value that the page shows is a signal.
- Data for a page comes from `rxResource`. A `hasValue()` check comes before every `value()`, which throws after an error.
  `lastValue(resource)` keeps the old list on the page while the next one loads.
- Every page has a `title` in its route and one `<h1>`, which is there from the start, because the focus goes to it. A route without a
  title belongs to a page that calls `PageTitle.set`, such as the one of a member. Filters, page numbers and tabs live in the address, so
  that a reload and the back button work.
- Forms are Signal Forms: `form(model, rules, { submission: submission(send) })` with `[formRoot]`. `submission` puts the errors of
  the server at their fields and the others into `<app-form-error>`, and lets the same values be sent again after an error.
- A style for `button` in a component also reaches the buttons inside of its `<mat-menu>`. Give the button that opens the menu a class.
- Pages see one kind of error, `AppError` (`core/http/app-error.ts`). The interceptor makes it out of every failed request and ends the
  session after a 401. Show it with `<app-load-state>` or `toasts.failed(error)`; do not write `catch` blocks that show their own text.
- The server names each error with a code (`Backend/Common/ErrorCode.cs`), which comes with the generated client. The build fails until a
  new one has its sentence in `core/http/error-texts.ts`, which wins over the text of the server. The number of the
  request is only shown for errors that nobody can put right on the page. A 503 with a code means that a service is down, and one without a
  code that the server is.
- Addresses have ids, not names: `/members/:id`, `/messages/:conversationId`.
- Ids that the browser makes come from `newId()`. `crypto.randomUUID` is missing without HTTPS.
- A day, such as a date of birth, is a `Date` at midnight **local** time. `parseDay` reads it and `isoDay` writes "1990-04-23" for the
  server (`core/local-day.ts`). Never use `Date.parse` or `toISOString` for a day: they use UTC and move it by one in half of the world.
- A click that changes something runs through `OneAtATime.run(id, …)`, which ignores further clicks for the same item until the answer is
  there. Forms do not need it.
- Only `Session` leads to the sign-in page: after signing out, after deleting the account, and when the server ends the session.
- Return addresses go through `safeReturnUrl`, so that a link cannot lead to another site.

## Add a page

1. Write the component in `features/<name>/`, with one `<h1>`.
2. Add its route with a `title` to `features/<name>/routes.ts`. For a new feature, create this file and add one line with `loadChildren`
   and its guard to `app.routes.ts`.
3. A page of the administration or the moderation is one entry in `layout/areas.ts` with its title and its permission, instead of a `title`
   and a guard in its route. The menus, the guard and the first page of each person follow from it, and `routes.ts` does not compile until
   it names the component. For the main navigation, change `layout/navigation.ts`; it has room for the four entries that it has.
4. An icon that only this feature uses goes to `provideIcons({ … })` in its `routes.ts`, one for everybody to `shared/icons.ts`.
5. Add the page to the list in `e2e/<name>.spec.ts`. It is then checked and photographed at all sizes.
6. Run `npm run build`, `npm run e2e` and `npm run screenshots`, and look at the pictures.

## Add a permission

The server knows the permissions and which one includes which others. The signed-in user has a flat list with everything that is
included, so the pages only ask for the one that they need and never look at the tree.

1. Add an entry with its group, name and sentence to `core/permissions.ts`. The list of checkboxes in the dialog "Permissions" has it from
   then on, and `Permission` accepts its name. `permissions.spec.ts` fails for a permission of the server without a text.
2. Name it where it counts: for a page in `layout/areas.ts`, for any other route `canActivate: [permissionGuard('AuditReader')]`, and for a
   button or a text `session.has('AuditReader')`. The server checks it again for every request.
3. As long as there is demo data: say in `api/demo/permissions.ts` what it includes, and give it to an account in `api/demo/accounts.ts`.
4. Add the account to the last test in `e2e/admin.spec.ts`.

Everybody who is signed in has `Public`. Pages about members ask for a profile with `profileGuard`, not for a permission.

## Add an area of data

1. Run `npm run api`, so that the client has the endpoints.
2. Write `services/api/<name>-api.service.ts`: an abstract class whose methods return an `Observable`, and its types. A time is a `Date`, a
   list is a `Page`. The names of an enum come from the client: `export type { PhotoSize }`.
3. Write `services/api/server/server-<name>-api.service.ts` with a class that extends it. It sends
   `this.server.send(…Request({ path, query, body }))`, or `done(…)` when the answer has nothing for the page. The functions are in `api/generated/@angular/common.gen.ts`. Only the
   address of a picture is written by hand, because the browser loads it. Add its cases to `server.spec.ts`.
4. Write `services/api/demo/demo-<name>-api.service.ts` with a class that extends it too and answers with `answerData(…)`, so that a test
   can let it fail.
5. Name both in `api/data.ts`, and the area in `api/providers.ts`.
6. Inject the abstract class in the page.

All of this is in a part of the program that `app.routes.ts` loads together with the frame of the signed-in pages. It would be too much for
the first download, which has a limit of 500 kB (`angular.json`). So nothing on the pages before the sign-in can use an area, except
`AccountApi`. A service that is `providedIn: 'root'` can, as long as only signed-in pages inject it.

## Shared parts

| Part                                                                                                                                   | Use                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `matButton="filled"`                                                                                                                   | the one main action of a view. Others are `outlined` or plain. Add the class `danger` when something is deleted                                                                                                                                                                                                                                                                                |
| `<app-submit-button [busy]="form().submitting()">`                                                                                     | sends a form; it cannot be pressed twice and keeps the focus. `danger` for deleting                                                                                                                                                                                                                                                                                                            |
| `<app-text-field>`, `<app-number-field>`, `<app-select-field>`, `<app-date-field>`, `<app-date-range-field>`                           | a labeled field with its error text: `label`, `[field]`, and `hint`, `[rows]`, `type`, `[choices]` where they make sense                                                                                                                                                                                                                                                                       |
| `ConfirmService.ask({ title, text, confirm, danger })`                                                                                 | asks before something is lost; resolves to `true` or `false`                                                                                                                                                                                                                                                                                                                                   |
| `Toasts.done(text)`, `Toasts.failed(error)`                                                                                            | a short message. A success disappears, an error stays until it is closed                                                                                                                                                                                                                                                                                                                       |
| `<app-load-state [of]="resource">`                                                                                                     | loading, offline, not found, no permission and error with "Try again". It shows nothing when there is data                                                                                                                                                                                                                                                                                     |
| `<app-state-panel heading text icon>`                                                                                                  | an empty state, with a button inside when there is something to do                                                                                                                                                                                                                                                                                                                             |
| `<app-picture [url] [name] [alt]>`                                                                                                     | the square photo of a person, or the first letter of the name. `id \| photoUrl: 'Card'` gives the address of a photo; the sizes are `Thumb`, `Card` and `Full`                                                                                                                                                                                                                                 |
| `Presence.watch(() => ids)`, `.of(id)`, `.isOnline(id)`                                                                                | who is there, from `core/presence.ts`. A component names the members that it shows in its constructor. Without an answer nobody is marked; cards and profiles show the time of the last visit then                                                                                                                                                                                             |
| `<app-badge [count]>`                                                                                                                  | a number that wants attention; with the class `corner` at the corner of an icon or a picture                                                                                                                                                                                                                                                                                                   |
| `<button mat-menu-item appChoice [chosen]>`                                                                                            | one of several choices in a menu, with a check mark                                                                                                                                                                                                                                                                                                                                            |
| `SignOut.run()`, `Likes.set(id, liked, show)` (`true`: the two like each other now), `Blocks.ask(member)`, `OpenConversation.with(id)` | the same action behind every button that offers it                                                                                                                                                                                                                                                                                                                                             |
| `Reports.open(subject, blockable)`                                                                                                     | the dialog that reports a member, a photo or a message. `blockable` is the id of a person who can be blocked as well, otherwise the box "Also block this person" is missing. `true` means blocked: the person is gone, so leave the page                                                                                                                                                       |
| `<app-avatar [name] [photoUrl] [online] [size]>`                                                                                       | photo or first letter, with the mark of somebody who is online: `[online]="presence.isOnline(id)"`                                                                                                                                                                                                                                                                                             |
| `<app-member-grid [members]>`, `<app-member-card>`                                                                                     | members with the like button                                                                                                                                                                                                                                                                                                                                                                   |
| `<app-profile-view [member] [reportable] (blocked)>`                                                                                   | a whole profile. The page puts the heading and, with the attribute `profileActions`, the buttons between the tags; `nameAndAge(member)` is the heading. `--app-profile-move`, `--app-profile-fade` and `--app-profile-glide` move all of it except the buttons                                                                                                                                 |
| `<app-member-menu [member] (blocked)>`                                                                                                 | the one menu beside the buttons of a member: report the main photo or the person, block. The other photos have a button of their own in the profile view                                                                                                                                                                                                                                       |
| `<app-paginator [page] [pageSize] [total]>`                                                                                            | changes `?page=` by itself, leads from a page past the end to the last one, and is hidden when everything fits on one page. Show it while `total > 0`                                                                                                                                                                                                                                          |
| `<app-country-field label [formField]>`                                                                                                | a country, found by typing. The form has its two letters; `countryName(code)` is the name. A filter adds `withAny` for "Any country" and uses `countryOrAnyName`                                                                                                                                                                                                                               |
| `<app-permission-matrix [available] [formField]>`                                                                                      | the permissions as checkboxes in groups. Ticking one ticks what it includes, unticking one unticks what includes it                                                                                                                                                                                                                                                                            |
| `Dialogs.open(Component, config)`                                                                                                      | opens every other dialog and resolves to its result. ESLint refuses `MatDialog`, which can lose the result when Escape follows quickly                                                                                                                                                                                                                                                         |
| `stayOpenWhile(() => busy())`                                                                                                          | in the constructor of a dialog that must not be closed while it saves. Then only a result closes it, also after "Back", so close with `true`, and show a message about it in the dialog when the page may be gone                                                                                                                                                                              |
| `MemberFilterDialogComponent`                                                                                                          | the filters of the list and of Discover: country, gender, age, "looking for" and interests. Open it with `Dialogs.open` and give it the filter and the `MemberFilterOptionsService` of the page, which provides one for itself. `readFilter` and `writeFilter` (`dating/member-filter/`) are for the address, `LastFilter` for the filter of the last visit, `describeFilter` says it in words |
| `<app-multi-select-field label [choices] [maximum] [field]>`                                                                           | several entries of a list                                                                                                                                                                                                                                                                                                                                                                      |
| `AccountMemory.read`, `.write`                                                                                                         | what the browser remembers for the account, in `localStorage`. Everything in it is forgotten when nobody is signed in any more, so nothing of an account goes to `localStorage` in another way                                                                                                                                                                                                 |
| `<app-tab-bar label [tabs] [selected]>`                                                                                                | tabs in the query parameter `tab`; `tabOrFirst` reads it                                                                                                                                                                                                                                                                                                                                       |
| `<mat-icon svgIcon="name">`                                                                                                            | an icon from the list in `shared/icons.ts`; or from the `routes.ts` of the feature. A shared part that only some features load brings its own (`shared/profile-view/profile-icons.ts`)                                                                                                                                                                                                         |

## Look

- Gray surfaces, orange only for the main action and small marks. No other colors, decoration or banners.
- Colors come from the tokens `--mat-sys-*` and `--app-*`, never as a value in a component. Each has a light and a dark side.
- `--app-brand` (#e95420) does not have enough contrast under white text (3.7:1). It is for marks without text; buttons and links use
  the primary color of the theme, which is darker in light mode.
- Layouts start at 360 pixels and grow with `min-width`. Nothing scrolls sideways.
- Everything that can be pressed is at least 44 x 44 pixels, and nothing needs a mouse over it. The theme does this for the Material parts,
  and the browser tests measure it. Links inside a sentence are the exception.
- A page with something at the bottom edge takes its height from `--app-visible-height`, not from `100dvh`: the on-screen keyboard of a
  phone does not change the latter.
- The provider buttons on the sign-in page follow the rules of Microsoft and Google: their logo (`public/sign-in/`), text and colors.
- An optional field says "(optional)" in its label. Required ones have no mark.
- Pictures of members are square, as the member cropped them: `aspect-ratio: 1`, no `object-fit: cover`.
- No controls of the browser: use the shared fields.
- American spelling. Say what happened and what to do next. Pictures of people are drawn, never photos.

## Demo data

`DEMO_DATA` in `angular.json` says at build time where the data comes from. It is `true` at the moment, **also in the production build**: the
endpoints of the server are described, but not all of them work yet. `npm run start:server` uses the server. The accounts (`AccountApi` and
`UsersApi`) are demo data in both cases, because the description of the API does not have them.

Any user name works for signing in, and the password `wrong` is refused. The accounts in `api/demo/accounts.ts`, such as `auditor` or
`moderator`, have one permission each and no profile; every other name signs in as Anna, who is an administrator.
`sessionStorage['letsdate.demo']` changes the behavior (`Scenario` in `api/demo/scenario.ts`), for example `{"user":"anna","fail":"server"}` or
`{"options":{"setupNeeded":true}}`. The tests use it through `useScenario` in `e2e/app.ts`.

What the pages rely on, whoever answers:

- `options().setupNeeded`: the sign-in page shows the form for the first administrator instead of the login, and registration is closed.
- `Conversation.writing` is `BlockedByMe` only for the person who blocked. Everybody else gets `Closed`, whatever the reason is, without a
  photo, without the marks of the other one and without presence. The page shows no more than that, and the server must not send more either.
- `MessagesApi.open(memberId)` gives the conversation and creates it when there is none. Use `OpenConversation` for a button.
- A message keeps the `clientMessageId` that the browser gave it. It is sent again with the same one, and the server must not store it twice.
  `seq` comes from the server and gives the place in the conversation; the clock of the browser does not count. "Delivered" and "Read" follow
  from the two numbers of the conversation, `otherDeliveredSeq` and `otherReadSeq`.
- The main photo is the first approved one in the order of the member. `ProfileApi.orderPhotos` needs the ids of all photos.
- `ProfileApi.save` takes the whole profile, also the facts that the form does not have, and gives it back as it is then. It sends the
  `revision` of the profile that filled the form. After moderators have cleared the texts, the server refuses that with `ProfileChanged`: the
  page then shows the cleared profile and drops what was typed. The answers need the `revision` as well.
- `SignedInUser.permissions` holds the included ones too, `UserAccount.permissions` only those that were given. `PermissionInfo.includes` names
  all that a permission includes, not only the direct ones.
- The last administrator stays one. The server refuses the change with a sentence, which the dialog shows.
- Members never get the user name of somebody else, because people sign in with it.
- `Member.photos` has only the approved photos, and `Member.facts` only what is filled in and not switched off by the administrators.
- A member who was blocked, or who blocked, is `notFound` for the other one, also in lists, likes and reports.
- `DiscoverApi.next` leaves out the user, everybody without an approved photo, and whom the user likes or passed in the last 30 days. An
  answer with fewer than `count` people means that there is nobody else.
- `LikesApi.like` says `mutual: true` when the other one likes the user too, and liking twice is no error.
- `MemberFilter.gender` and `.country` are missing when the address does not name them. The server then lists the other gender than that of
  the user, and people from the same country.

Messages that are not stored yet are in `features/messages/outbox.ts`, not in the page, so that they survive a change of the page. It sends
one at a time in each conversation. A message leaves it when the loaded conversation contains its `clientMessageId`.

Discover has its order of people in `features/discover/deck.ts`: a choice counts at once and its request follows in the background, one
after the other. The profile comes back when the server refuses. `features/discover/swipe.ts` follows the finger.

## Tests

- A shared part has a unit test, and so has logic with cases. Material parts are used through their harnesses.
- The browser tests are in `e2e/<feature>.spec.ts`. `testPages([...])` checks each page of its list for the heading, errors in the console,
  sideways scrolling, texts that are cut off, accessibility (axe) and the size of everything that can be pressed, in both themes and at
  the four sizes: 360x740, 768x1024 and 1024x768 with touch, 1440x900 with a mouse. `open` shows a menu or a dialog first. The layout is
  measured once more with wider letters, because the system font is a different one on every computer: DejaVu Sans or Verdana, which
  have the widest letters of the usual ones, and more space between them.
- One rule is switched off for one check: `region` while a menu is open, because Material puts menus at the end of the document.
- Look at the screenshots after a visual change. The tests do not see that something is ugly.
