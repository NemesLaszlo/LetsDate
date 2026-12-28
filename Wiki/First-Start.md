# First start

A new installation of LetsDate has no users. The first thing you see is a form for the first administrator, the person who manages the users and the
settings. This page says how to fill it in, and why you should do it at once.

- [Before you start](#before-you-start)
- [Create the first administrator](#create-the-first-administrator)
- [What to do next](#what-to-do-next)
- [Check that it worked](#check-that-it-worked)
- [In detail](#in-detail)

## Before you start

**Do this before other people can reach LetsDate.** Whoever opens the page first can become the administrator. There is no code and no default
password that would stop a stranger.

As shipped, this is no problem, because only the computer on which LetsDate runs can open it. So start it, create the administrator there, and open
it for others afterwards. [Install LetsDate](Install.md) has a guide for each way, with the address to open.

## Create the first administrator

1. Open LetsDate in the browser. The page is called "Set up LetsDate".
2. Enter a user name and your email address.
3. Enter a password with at least 10 characters, twice. A few words in a row are easier to remember than signs.
4. Click "Create administrator". You are signed in.

From now on the form is gone, and it never comes back. The page shows the normal sign-in.

If the form is gone and you did not fill it in, somebody was faster. Stop LetsDate, delete the data folder, which holds nothing of value yet, and
start again where nobody else can reach it.

## What to do next

| Question | Where |
|---|---|
| How do others reach LetsDate? | [Open it for others](Install.md#open-it-for-others) |
| Who helps you? Give a second person the permission "Administrator", so that one is left when you are away. Others get only what they need. | [Permissions](Permissions.md) |
| Who looks at new photos and at reports? | [Moderation](Moderation.md) |
| How do people get a new password, or sign in with Google? | [Login and mail](Login-and-Mail.md) |
| What protects the data, and what is my part? | [Security](Security.md) |
| How do I make a copy of the data? | [Upgrade and backup](Upgrade-and-Backup.md) |

## Check that it worked

- The menu behind your picture has the entry "Administration".
- Open LetsDate in a private window. It shows the sign-in page and not the form.

## In detail

### An administrator without a dating profile

The first administrator has an account and no dating profile, so nobody meets this person under Discover. LetsDate asks for the profile only when you
open a page for members, such as Discover or the messages. If you only look after LetsDate, you never need one.

### While there is no administrator

Nobody can register. When two people send the form at the same moment, one becomes administrator, also with several servers.

### When no administrator is left

The form does not come back, because otherwise somebody could take over an old installation. A command on the server makes an existing account an
administrator, see [When no administrator is left](Command-Line.md#when-no-administrator-is-left).

### Demo data

The people of the [demo](Demo-Data.md) do not count as a first administrator. Somebody still has to fill in the form.
