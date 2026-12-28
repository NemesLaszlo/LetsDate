# Permissions

Every member can use LetsDate. Some people do more: they approve photos, help with accounts or look for errors. This page says who can do what, and
how to give somebody a permission.

- [How it works](#how-it-works)
- [The permissions](#the-permissions)
- [Who can do what](#who-can-do-what)
- [Common setups](#common-setups)
- [Give and take permissions](#give-and-take-permissions)
- [The first administrator, and the last one](#the-first-administrator-and-the-last-one)
- [The way of a photo](#the-way-of-a-photo)
- [The way of a report](#the-way-of-a-report)
- [Check that it works](#check-that-it-works)
- [In detail](#in-detail)

## How it works

![What each permission of LetsDate includes](diagrams/permissions.png)

A permission is the right to do one kind of work, for example to read the audit, the list of who changed what. An account can hold several of them.
An administrator gives them on the page Administration > Users.

**A permission can include others.** An arrow in the picture means "includes". "Moderator" includes "Approve photos", so whoever settles reports can
also decide about photos, and nobody has to give both.

**Everybody who is signed in has "Basic access".** Nobody gives it, and nobody can take it away. It is enough for everything that members do. For
the pages of the members, a person also needs a profile.

**"Administrator" includes all others,** also those that a later version brings. When this wiki says "an administrator", it means somebody who holds
this permission.

**An account for work needs no profile.** Somebody who only approves photos does not have to be a member.

## The permissions

Each permission has two names. People see the first one on the page Users. The second one, such as `AuditReader`, is for the API, the database and
the source code.

| Name on the page Users | Permission | Includes | What it allows | Opens in the menu |
|---|---|---|---|---|
| Basic access | `Public` | | sign in, use all pages of the members, the own account | Discover, Members, Likes, Messages, Profile, Account |
| See users | `UserReader` | Basic access | see all accounts with user name and email address, what they may do, and whether they are disabled | Administration > Users |
| Manage users | `UserAdmin` | See users | disable, enable and delete accounts, and make links for a new password. Only for accounts that hold nothing but "Basic access" | buttons on the page Users |
| Audit | `AuditReader` | Basic access | read and export who changed what | Administration > Audit |
| API errors | `ErrorAuditReader` | Basic access | read and export the requests that failed | Administration > API errors |
| Log files | `LogFilesReader` | Basic access | read, search and download the log files | Administration > Log files |
| Status | `StatusReader` | Basic access | see whether the servers and what they need are working | Administration > Status |
| Approve photos | `PhotoModerator` | Basic access | approve and reject photos | Moderation > Photos |
| Moderator | `Moderator` | Approve photos | settle reports, search members, clear their texts, suspend them | Moderation > Reports, Members |
| Questions and interests | `ProfileCatalogAdmin` | Basic access | edit the questions and interests that members choose from | Administration > Questions and interests |
| Administrator | `SuperAdmin` | all | everything. Only this one gives and takes permissions and changes the settings | everything, and Administration > Settings |

The menu shows only what you can open. If you have the address of another page, it says "You may not open this". The addresses of the API are
[below](#what-the-addresses-need).

**API errors and log files belong together.** An entry on the page API errors can show the log lines of the same request. They come from the log
files, so they need the permission "Log files" as well.

## Who can do what

The people who work with members:

| | Basic access | Approve photos | Moderator | Questions and interests | Administrator |
|---|---|---|---|---|---|
| Use the pages of the members, report something | yes | yes | yes | yes | yes |
| See photos that wait, approve and reject them | | yes | yes | | yes |
| Decide about one's own photo | | | | | yes |
| Read and settle reports | | | yes | | yes |
| Search members, see their state and all their photos | | | yes | | yes |
| Clear texts, suspend, lift a suspension | | | yes | | yes |
| Do this to somebody who holds more than "Basic access" | | | | | yes |
| Edit questions and interests | | | | yes | yes |

The people who look after accounts and servers:

| | See users | Manage users | Audit | API errors | Log files | Status | Administrator |
|---|---|---|---|---|---|---|---|
| See accounts and their permissions | yes | yes | | | | | yes |
| Disable, enable or delete the account of a member | | yes | | | | | yes |
| Make a link for a new password of a member | | yes | | | | | yes |
| Do this to somebody who holds more than "Basic access" | | | | | | | yes |
| Give and take permissions | | | | | | | yes |
| Read and export the audit | | | yes | | | | yes |
| Read and export API errors | | | | yes | | | yes |
| Read and download log files | | | | | yes | | yes |
| See the status | | | | | | yes | yes |
| Change the settings, the name and the logo | | | | | | | yes |

**No permission opens a conversation,** not even "Administrator". See [Privacy](Privacy.md#what-moderators-see).

## Common setups

| You want somebody to | Give |
|---|---|
| Only approve photos | Approve photos |
| Look after members: photos, reports, suspensions | Moderator |
| Help members who cannot sign in | Manage users |
| Do both, for example as the only helper of a small site | Moderator and Manage users |
| Write new questions and interests | Questions and interests |
| Only read the audit, for example for a yearly check | Audit |
| Find out why something fails | API errors, Log files and Status |
| Stand in for you | Administrator |

## Give and take permissions

1. The person needs an account first. They register like everybody else, and can leave out the profile.
2. Open **Administration > Users**, look for them by name and choose "Permissions".
3. Tick what they need, and save.

Every permission has a row with its name and a sentence about what it allows. When you tick one, those that it includes are ticked too. When you
untick one, those that include it are unticked, because they would give it back.

Only administrators can do this. It counts from the next click of the person, without a new sign-in. The menu may show the old state until they load
the page again.

Give people only what they need. If a password is stolen one day, less can happen with it.

## The first administrator, and the last one

**The first account** of a new installation gets "Administrator", because somebody has to be able to give the first permissions. Until it exists,
the sign-in page shows a form for it, and nobody can register. Whoever opens the page first can fill it in, so do it before others can reach the
site.

**The last administrator stays.** LetsDate refuses to take the permission from them, to disable them or to delete them. Otherwise nobody could give
permissions any more. Have at least two administrators, so that one is left when the other is ill or has forgotten the password.

**If nobody can sign in as administrator any more,** somebody with access to the server runs the command `accounts make-admin` with the user name of
an account. This account is an administrator from then on, see [Command line](Command-Line.md#when-no-administrator-is-left).

## The way of a photo

![The way of a photo: uploaded, waiting, decided, and who is needed at each step](diagrams/photo-permissions.png)

Somebody with "Approve photos" or "Moderator" does not decide about their own photos. An administrator can, because a small site may have only one
person. When the approval is switched off, a new photo skips the second and the third step. What the buttons do is on
[Moderation](Moderation.md#photos), and what happens to the file is on [Profile and photos](Profile-and-Photos.md#the-way-of-a-photo-step-by-step).

## The way of a report

![The way of a report: made, open, settled, deleted, and who is needed at each step](diagrams/report-permissions.png)

"Approve photos" alone does not open reports, because they can hold a part of a conversation. More is on [Moderation](Moderation.md#reports).

## Check that it works

Sign in as the person, or ask them. Behind the own picture, the menu has "Moderation", "Administration" or both, with only the pages from the table
above. With the demo data there is an account for each kind of work, so you can look at each menu.

## In detail

### How a request is checked

![A request needs a session and the permission of its address; some have a rule of their own](diagrams/permission-check.png)

Each address names the one permission that it needs. Who holds it, directly or through another one, gets in. The menu only hides what somebody
cannot open. The server decides, and it decides again at every request.

| Answer | Meaning |
|---|---|
| 401 | There is no session, or it has ended. The page asks for a sign-in |
| 403 | You are signed in, and you may not do this |

**Rules of their own.** Some addresses also look at the person or the thing: a moderator cannot approve their own photo, and only an administrator
can suspend somebody who holds more than "Basic access". That is a 403 too. A report that is about you or by you answers 404, as if it did not
exist.

A request that changes something also gets 403 when it comes from a page of another website, whatever the person may do.

### What the addresses need

| Method and path | Permission |
|---|---|
| Everything of the members, and the chat at `/hubs/chat` | `Public`, and a profile for most of it |
| GET `/api/moderation/summary` | `PhotoModerator`. The number of open reports is only in the answer for `Moderator` |
| GET `/api/moderation/photos`, `/api/moderation/photos/{id}/{size}` | `PhotoModerator` |
| POST `/api/moderation/photos/{id}/approve`, `/reject` | `PhotoModerator` |
| GET `/api/moderation/reports`, `/{id}`, `/{id}/picture/{size}`; POST `/{id}/close` | `Moderator` |
| GET `/api/moderation/members`, `/{id}`; POST `/{id}/clear-texts`; PUT `/{id}/suspended` | `Moderator` |
| GET, POST `/api/admin/questions`, `/api/admin/interests`; PUT with `/{id}` | `ProfileCatalogAdmin` |
| GET `/api/account/users`, `/api/account/permissions` | `UserReader` |
| PUT `/api/account/users/{id}/disabled`, POST `/api/account/users/{id}/reset-link`, DELETE `/api/account/users/{id}` | `UserAdmin` |
| PUT `/api/account/users/{id}/permissions` | `SuperAdmin` |
| GET `/api/administration/audit`, and everything below it | `AuditReader` |
| GET `/api/administration/api-errors`, and everything below it | `ErrorAuditReader` |
| GET `/api/administration/log-files`, and everything below it | `LogFilesReader` |
| GET `/api/administration/status` | `StatusReader` |
| GET, PUT `/api/administration/settings`; PUT, DELETE `/api/administration/settings/logo` | `SuperAdmin` |

GET `/api/account/me` tells the pages what the person holds, with everything that is included. GET `/api/account/permissions` lists all permissions,
each with what it includes. PUT `/api/account/users/{id}/permissions` replaces the whole list of an account. What another one of the list includes
is not stored.

### Whose accounts "Manage users" reaches

Only those that hold nothing but "Basic access". For all others it takes an administrator. Whoever makes a link for a new password can use it and
sign in as that person. With a link for an administrator, somebody with "Manage users" could become one.

### How fast a change applies

The server reads the permissions from the database at every request, so a change counts at the next one, on every server. An open chat connection
keeps the permissions from its start. When its person loses one, LetsDate closes it within 30 seconds (`LoginSettings:SessionCheckInterval`), and
the browser connects again.

### What is written down

The audit has an entry for each permission that was given or taken, with the account that did it. The entries of moderators are on
[Moderation](Moderation.md#what-is-written-to-the-audit).

### Add a permission of your own

For example `StatisticsReader`, for somebody who may see how many people use the site. It takes three steps in the source code.

1. **The value**, in `Backend/Common/Authorization/Permission.cs`, with a comment that says what it allows. Its place in the enum is its place in
   lists. Nothing else depends on it.

   ```csharp
   /// <summary>The page Statistics: how many members, likes and messages there were, without names.</summary>
   StatisticsReader,
   ```

2. **Its line in the table of what includes what**, in `Backend/Common/Authorization/PermissionTree.cs`. Name only those that it includes directly.
   They can be any of the others. `SuperAdmin` has no line, because it includes the new one by itself.

   ```csharp
   [Permission.StatisticsReader] = [Permission.Public],
   ```

3. **Its name and its sentence** for the page Users, in `Frontend/src/app/core/permissions.ts`.

   ```ts
   StatisticsReader: {
     group: 'Members',
     name: 'Statistics',
     text: 'See how many members, likes and messages there were.',
   },
   ```

Then name it where it is needed:

```csharp
[Authorize(nameof(Permission.StatisticsReader))]
```

A page of its own is one more entry in `Frontend/src/app/layout/areas.ts`, with its permission. The menu and the check of the address follow from
it.

The rest follows: the row on the page Users, the check of every request, the answer of GET `/api/account/permissions` and the entries in the audit.
The database needs no migration, because it holds the names as text. A test fails when a permission has no name or no sentence for the page Users.
Another one compares every address with a list of what it needs, so add new addresses there.

**Mistakes stop the start**, each with a sentence that says what to do: a value without a line in the table, permissions that include each other in
a circle, or a line for `SuperAdmin`.

**Renaming or removing one** takes it away from everybody who holds it, because the database still has the old name. A name that LetsDate does not
know gives nothing, and the log has one warning about it. When you rename one, change the stored names in a migration of the same version.
