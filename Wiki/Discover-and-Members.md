# Discover and members

There are two ways to look for people. Discover shows one person at a time, with the whole profile. The list of members shows many at once, with a
photo and the most important facts. Both use the same filters, and you can go back and forth between them.

- [Discover](#discover)
- [The list of members](#the-list-of-members)
- [Filters](#filters)
- [Likes](#likes)
- [Passes](#passes)
- [Why somebody is missing](#why-somebody-is-missing)
- [In detail](#in-detail)

## Discover

Discover is the first page after you sign in. One profile fills it. Scroll down to read it, then decide:

| Button | On a touch screen | On the keyboard | What it does |
|---|---|---|---|
| Pass | drag the profile to the left | left arrow | the next person comes; this one is away from Discover for 30 days |
| Like | drag it to the right | right arrow | the next person comes; this one can see that you like them |
| Undo | | | brings back the person you just passed |

If a person already likes you, their profile says "Likes you".

Dragging counts when you let go past a third of the width, or with a quick flick. Otherwise the profile slides back. Dragging up and down only
scrolls. The buttons do the same as the drag, so nobody has to swipe.

**Undo** appears after a pass. It is there because a thumb is sometimes faster than the eye. A like has no undo here, but you can take it back on the
page Likes.

**When you like each other,** LetsDate says "You and Ben like each other" and offers "Write a message" and "Keep looking". Ben gets a short message
too, if LetsDate is open there.

**When nobody is left,** the page says "Nobody new for these filters". Change the filters, or go to the list, which also shows people you have passed.

**When others cannot see you on Discover,** the page tells you why in one line, with a link to your profile. Either you have no photo yet, or your
photo waits for a moderator, or it was rejected. Discover is for people who show themselves, and so it only shows members with an approved photo.

## The list of members

The page Members shows 12 people at a time, each with photo, display name, age, town and country. Members without an approved photo have a gray
placeholder. A dot marks people who have LetsDate open now.

You choose the order: those who were active last come first, or the newest members.

Click a person to see the whole profile, with the buttons "Like" and "Message" and a menu with "Block" and "Report". You do not need a like to write
to somebody, unless the people who run the site have [decided otherwise](Messages.md#whom-you-can-write-to).

## Filters

Discover and the list have the same filters:

| Filter | At the start | What it does |
|---|---|---|
| Country | your own | one country, or any |
| Gender | the other one | female, male or both |
| Age | everybody from 18 | from and to |
| Looking for | off | people who gave this answer |
| Interests | off | up to 5; people who have at least one of them |

The filter for "Looking for" is only there while the people who run the site have that fact switched on.

Discover remembers your last filters in this browser until you sign out or your sign-in ends. After that, and on another device, you start with the
values in the table. The list keeps its filters in the address of the page, so you can save it as a bookmark.

You cannot search for a name, a town or a word. LetsDate is for meeting people, and a search by name would mostly serve those who already look for one
certain person.

## Likes

The page Likes has two lists: "You like" and "Like you". People who are in both are marked, because you like each other.

A like is not a secret. The other person finds you under "Like you", and your profile says "Likes you" to them, but they get no notice about it. Only
when a like is answered does LetsDate tell the one who liked first, and only if they have it open at that moment.

You can take a like back at any time. It is then gone from the other person's list, too.

## Passes

A pass is a note to yourself: not now. Nobody else learns of it, now or later. The other person gets no notice, sees no number, and your profile does
not move down for them.

A pass only affects Discover, and only yours. The person is still in the list of members, can still see you, and can still write to you. After 30 days
the pass is deleted, and the person can come up again. A like also deletes it.

## Why somebody is missing

If you cannot find a person you have seen before, one of these is the reason:

- You passed them in the last 30 days, or you like them. Then they are away from Discover, and still in the list.
- They have no approved photo at the moment. Then too they are only in the list.
- Your filters leave them out. Country and gender are set from the start.
- One of you blocked the other, the account was suspended or disabled, or the person deleted it. Then they are nowhere, and an old link to their
  profile says that nothing was found.

The page does not tell you which reason from the last line it is. Otherwise a blocked person could find out about the block.

## In detail

### Who comes first

Discover sorts by the time of the last activity, newest first, and by the id when two times are the same. The list does the same, or sorts by the day
of registration. Likes and passes have no influence on it. An order that depended on them would give away who was passed often.

"Last active" is written at most once in 5 minutes for each member. The dot for "online" is a separate thing, see [Online, and "is
typing"](Chat.md#online-and-is-typing).

### Requests

All below `/api`, for signed-in members:

| Request | For |
|---|---|
| `GET /members` | the list: `country` (a code such as `HU`, or `Any`), `gender`, `minAge`, `maxAge`, `lookingFor`, `interests`, `orderBy` (`LastActive`, `Created`), `offset`, `count` (12, at most 50) |
| `GET /members/{id}` | one profile |
| `GET /discover` | the next profiles, with the same filters; `count` (5, at most 10) |
| `POST /discover/passes`, `POST /discover/passes/undo` | pass, undo; `memberId` is in the body |
| `POST /likes`, `POST /likes/remove` | like, and take it back; `memberId` is in the body. The answer to a like says `mutual` when both like each other |
| `GET /likes` | three lists: `Liked`, `LikedBy` and `Mutual`, each with the newest first |

Passing, liking and blocking never have the id of the other person in the address, because addresses end up in stored errors and in the logs of
servers and proxies.

A person who is hidden answers `404 NotFound`, in the same words as one who does not exist.

### Values

| What | Value |
|---|---|
| Days that a pass counts | 30, fixed in the code. Older passes are deleted once an hour |
| Profiles loaded in advance | the page asks for more when one is left |
| Where Discover keeps the filters | `localStorage` of the browser, for each account, until sign-out or until the page learns that the session has ended. Filters in the address win |
