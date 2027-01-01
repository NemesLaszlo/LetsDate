# Privacy

This page says who sees what about you, what nobody is told, how you get your data, what is left after you delete your account, and how long things
are kept. It tries to be exact, also where the answer is not the nicest one.

It describes what the application does. The rules of the site you use, and who is responsible for it, are in its privacy text. If the people who run
the site have set a link to it, it is at the bottom of every page.

- [The short version](#the-short-version)
- [Who sees what](#who-sees-what)
- [What stays private](#what-stays-private)
- [What others can notice](#what-others-can-notice)
- [What a block leaves](#what-a-block-leaves)
- [What moderators see](#what-moderators-see)
- [What administrators see](#what-administrators-see)
- [What the people who run the servers can reach](#what-the-people-who-run-the-servers-can-reach)
- [Download your data](#download-your-data)
- [Delete your account](#delete-your-account)
- [How long things are kept](#how-long-things-are-kept)
- [In detail](#in-detail)

## The short version

- Nobody sees anything without signing in.
- Members see your display name, never your user name, your email address or your birth date.
- Nobody is told that you passed them or blocked them.
- Moderators cannot open your conversations. They see what somebody reports.
- You can download your data and delete your account yourself, at any time while you can sign in.

## Who sees what

"Members" are people who are signed in, have a profile, and are neither suspended nor blocked by you or blocking you.

| About you | You | Members | Moderators and administrators, on the moderation pages |
|---|---|---|---|
| Display name, age, gender, town, country | yes | yes | yes |
| "About me", short facts, answers, interests | yes | yes | yes |
| Approved photos | yes | yes | yes |
| Photos that wait for approval | yes | no | yes |
| Rejected photos | the reason; the picture is deleted | no | the reason; the picture is deleted |
| Since when you are a member | yes | yes | yes |
| Whether you are online, when you were last active | yes | yes | no |
| Birth date | yes | no, only the age | no, only the age |
| User name | yes | no | yes |
| Email address | yes | no | no; people with the permission "See users" see it on the page Users |
| Whom you like | yes | only the person you like | no |
| Whom you passed | only while Discover offers "Undo", and in your download | no | no |
| Whom you blocked | yes | no | no |
| Your messages and pictures | yes | only the person you write with | no, except what is in a report |
| Reports you made | in your download | no | yes, with your name. Not the moderator the report is about |
| Why you are suspended | yes | no, not even that you are | yes |

Somebody who has an account and no profile yet sees no members at all, and nobody sees them.

A photo or picture has no address that works for everybody who has it. LetsDate checks at each request who is asking.

## What stays private

**A pass.** The person you passed is never told. No number, no order and no page depends on it. It changes only what Discover shows to you, for 30
days, and then it is deleted. Moderators and administrators have no page that shows it.

**A block.** The other person is not told. They notice that you are out of reach, which looks the same as when somebody is suspended or an account is
disabled.

**A report.** The person you reported gets no notice of it, and their download does not contain it. Moderators see that it is from you. Neither of you
is told what became of it.

**That a photo was rejected or that you were suspended, and why.** You read the reason, and so do moderators. Other members are told neither.

**Your user name.** It is half of what is needed to sign in as you, so members never see it.

## What others can notice

Some things are visible because the application would not work well without them. None of these can be switched off.

- **A like.** The person finds you under "Like you", and your profile says "Likes you" to them. If you take the like back, both are gone. Whether they
  looked in between, you cannot know.
- **That you are online.** Members who have you on their screen see a dot, and otherwise when you were last active.
- **That you have read a message,** that it has arrived, and that you are typing. Only the person you write with sees it.

## What a block leaves

After a block you do not find each other any more, in either direction. What is left is the old conversation:

| | You, who blocked | The other person |
|---|---|---|
| Old messages and pictures | can read them | can read them |
| Display name in the conversation | yes | yes, yours |
| Profile, photos, online, last active | no | no |
| New messages | no | no |
| What the page says | "You blocked" with the name | "You can no longer write in this conversation" |

Your like of the person is deleted. Their like of you is kept and hidden, and you see it again if you unblock them.

The conversation stays readable for both because it belongs to both, and because it may be the only proof of what was written. To take it away from
the other person as well, there is only one way, and it is deleting your account.

## What moderators see

Moderators need to see enough to decide about photos and reports:

- your profile, with your user name, whether you are suspended, and the photos in every state,
- how many reports about you are open and closed,
- reports, with the name of the person who made them.

With the permission "Approve photos" alone, somebody sees your photos with your names, and nothing else of this list. See
[Permissions](Permissions.md).

**A report of a message holds a copy** of this message and the five before it, with who wrote what and when. So up to six messages of a conversation
can be read by moderators, also some that you wrote, when the other person reports one of yours. They can open the picture of the reported message,
not the pictures of the others. They cannot open the conversation.

**A report of a profile holds a copy** of your display name, your town, "About me", work and the answers. The copy stays when you change them, until
the report is deleted.

Reports that are settled are deleted after 180 days, with their copies.

Moderators do not see likes, passes, blocks, who writes to whom, your email address, or when you were last active.

## What administrators see

Administrators can do everything moderators can. In addition they have these pages. Each page has a permission of its own, so an administrator can
let somebody read the audit, for example, and nothing else. See [Permissions](Permissions.md).

- **Users.** Accounts with user name, email address and permissions.
- **Audit.** What the people with a permission did, such as "photo approved" or "account disabled", and some events of accounts, such as a new
  account or a sign-in that was stopped after too many wrong passwords. Likes, passes, blocks, conversations and messages are never in it.
- **API errors and log files.** Technical notes for finding out why something failed.

**What the errors can tell.** When a request of yours fails, LetsDate notes the time, the kind of the error, your account and the address of the
request. When you pass, like or block somebody, the other person is not part of the address. So no entry says whom it was about, whether it worked
or not. Other addresses do hold the id of what you asked for. If you open a profile that is gone in the meantime, whoever reads the errors can see
which profile it was.

**What the log files can tell.** As shipped they hold what the application does, and warnings, and not every request. An administrator can raise the
level to search for a problem. Then the addresses of requests that work are in them, too, and they tell which profiles, photos and conversations were
opened, and which filters were used in the list and on Discover. Such a line does not name the person who asked, but the entries around it can give
that away. What you write, and whom you passed, liked or blocked, is not in an address at any level.

## What the people who run the servers can reach

Somebody has to run the servers, and whoever has access to the database and the file store can read what is in them. This includes messages and
pictures. They are protected on their way when the site uses HTTPS, and they are not encrypted from one end to the other. Moderators and
administrators have no page for it, but LetsDate cannot promise that nobody with access to the servers looks.

Your password is not among these things. The database only has a hash of it, a value from which the password cannot be calculated back.

LetsDate does not store your IP address, the number that tells where on the internet you are, in a readable form. To stop people who guess passwords,
it keeps a hash of it for a short time, see [How long things are kept](#how-long-things-are-kept). A proxy in front of LetsDate can keep a log of its
own, and such a log usually has IP addresses. That is up to the people who run the site.

LetsDate loads nothing from other sites into your pages. If you sign in with Microsoft or Google, they learn that you use this site.

## Download your data

Open "Your account" and choose the download. You get a ZIP file, also when you are suspended. It holds what you entered and
did. If you have no profile yet, that is only `account.json`.

| File or folder | What is in it |
|---|---|
| `account.json` | your user name and email address, when the account was created, whether you linked Microsoft or Google, and the reason if you are suspended |
| `profile.json` | the fields of your profile, your answers and interests. Also facts that an administrator has switched off |
| `likes.json`, `passes.json`, `blocks.json` | whom you like, passed and blocked: the display name and the date |
| `reports.json` | the reports you made: what kind, the reason, your text and the date |
| `messages.json` | the messages you sent and have not deleted for yourself, with the display name of the other person and the time |
| `photos/` | your photos |
| `pictures/` | the pictures you sent |

**What is not in it.** Of other people the file holds only the display name next to something you did. The messages and pictures you received belong
to the people who sent them, and they are not in it. Reports about you are not in it either, because that would tell you who made them.

Your photos are in the file as LetsDate stores them, up to 1080 pixels. The original never left your device. A rejected photo no longer exists, so it
is missing.

If your account is disabled, you cannot sign in, so you can neither download nor delete anything yourself. Then ask the people who run the site. They
do it for you.

## Delete your account

Open "Your account" and choose "Delete account". It asks for your password. If you sign in with Microsoft or Google and have no password here, you
sign in there again and then confirm. It works at once, and nobody can undo it, administrators included.

**What is deleted:**

- your account, with user name, email address, password and all places where you are signed in
- your profile and all your photos
- your conversations, with the messages and pictures of both sides
- your likes, passes and blocks, and those of other people that were about you

**Your conversations are gone for the other person, too.** They read "This conversation no longer exists". Download your data first if you want to
keep what you wrote.

**What stays for a time, or without your name:**

| What | What is left in it |
|---|---|
| Reports you made | the reason you chose, your explanation, and what the other person wrote. Your name and your own messages are taken out of the copy |
| Reports about you | the reason and the explanation of the person who made it. Your name, the copy, and the link to the photo or message are taken out |
| Entries in the audit and among the errors | the id of your account, a long random number. It leads to nobody any more. The entries are deleted when their time is up |
| Decisions you made as a moderator | the same id |
| Log files | what was written there while you had an account, until their time is up |

If somebody typed your name into an explanation, it is there until the report is deleted. LetsDate cannot find it, because it does not know what the
words mean.

**Backups.** If the people who run the site make backups of the database and the files, your data is in the old ones until they are deleted. LetsDate
makes no backups itself, so only they can tell you how long that is.

Your user name is free again after that, and somebody else can take it.

## How long things are kept

| What | How long |
|---|---|
| Profile, photos, answers, likes, blocks | until you change or delete them, or delete your account |
| A pass | 30 days, or until you press "Undo" or like the person |
| A message | until both of you have deleted it for yourselves, or one of you deletes the account. There is no end by itself |
| A rejected photo | the picture is deleted at once; the reason stays until you delete the entry |
| A report, with its copy | 180 days after it was settled. An open report stays until a moderator settles it |
| When you were last active | only the last time, no history |
| Where you are signed in: browser, system, first and last use | until you sign out, or 14 days without use. After a sign-in with Microsoft or Google, 12 hours |
| Wrong passwords, registrations, requests for an email | 15 minutes, as a hash of the name and of the IP address |
| Links in emails | 1 hour for a new password, 3 days for confirming an address |
| Entries of the audit | 365 days |
| Error entries | 90 days |
| Log files | 14 days |

These are the values as shipped. The people who run the site can change those for reports, sign-ins, wrong passwords, the audit, error entries and log
files.

What has ended is deleted by a job that runs once an hour, so something can be there up to an hour longer. For the last three lines the job runs once
a day.

LetsDate does not delete an account because nobody uses it.

## In detail

### What your browser keeps

| Where | What | Why |
|---|---|---|
| Cookie | a random secret for the sign-in. Scripts in the page cannot read it | keeps you signed in |
| `localStorage` | light or dark, and the last filters of Discover | the next visit starts where you left |
| `sessionStorage` | messages that are not sent yet | they survive a reload; gone with the tab |

The filters are forgotten when you sign out, so the next person at the same computer does not see whom you look for. The same happens when the page
notices that your sign-in has ended, for example because you ended it on another device. If you only close the page, they stay until then. On a
computer that is not yours, sign out.

### Deletion, table by table

All of this is one transaction, a group of changes that the database saves together or not at all. If one step fails, nothing is deleted, and you can
try again.

| Order | Table | What happens |
|---|---|---|
| 1 | `Conversation`, `ConversationMember`, `Message` | deleted, for both sides |
| 2 | `MemberLike`, `MemberPass`, `MemberBlock` | deleted, in both directions |
| 3 | `MemberAnswer`, `MemberInterest` | deleted |
| 4 | `Report`, made by the person | `ReporterId` emptied, their entries taken out of `Snapshot`; for a message also `MessageId`. `Reason` and `Text` stay |
| 5 | `Report`, about the person | `ReportedMemberId`, `PhotoId`, `MessageId` and `Snapshot` emptied; an open one is closed as `AccountDeleted` |
| 6 | `Photo`, `Member` | deleted |
| 7 | the account | deleted with its logins, permissions, links and sessions |

The files are deleted right after that. The transaction leaves a list of the folders to remove. If the server stops at this moment, the hourly job
works through the list. Open pages of this account lose their connection on every server.

The id of a deleted person can still be in `Photo.ReviewedById` and `Report.ClosedById`, where they acted as a moderator, in the audit, and in the
error entries and log files.

### What an error entry holds

Time, status, error code, message, method, path without the part after the question mark, account id, server and request id. No text that somebody
typed, and no IP address. Entries are written for signed-in people when a request fails or is refused, and for visitors only when the server itself
has a fault. A request that is refused because the sign-in or the permission is missing leaves none.

### The settings

| What | Setting | Default |
|---|---|---|
| Settled reports | `SafetySettings:KeepReportsFor` | `180.00:00:00`, 1 to 3650 days |
| Entries of the audit | `Administration:Audit:KeepFor` | `365.00:00:00`, 30 days to 10 years |
| Error entries | `Administration:ApiErrors:KeepFor` | `90.00:00:00`, 1 to 365 days |
| Log files | `Administration:LogFiles:KeepFor` | `14.00:00:00` |
| Staying signed in without use | `LoginSettings:SessionDuration` | `14.00:00:00` |
| After a sign-in with Microsoft or Google | `LoginSettings:OAuthSettings:SessionDuration` | `12:00:00` |
| Counting of attempts | `LoginSettings:Limits:Window` | `00:15:00` |

The first part of a value is days, the rest hours, minutes and seconds. The 30 days of a pass are fixed in the code.
