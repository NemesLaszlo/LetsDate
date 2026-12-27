# Safety

If somebody bothers you, you can do two things. Blocking is between you and them, and works at once. Reporting asks a moderator to look. You can do
both, and the order matters a little.

If you are in danger, call the police or the emergency number of your country first. Nobody at LetsDate watches the messages while you write.

- [Which one do you need?](#which-one-do-you-need)
- [Block somebody](#block-somebody)
- [What the other person notices](#what-the-other-person-notices)
- [Unblock somebody](#unblock-somebody)
- [Report something](#report-something)
- [What happens to a report](#what-happens-to-a-report)
- [If you are suspended](#if-you-are-suspended)
- [Before you meet somebody](#before-you-meet-somebody)
- [In detail](#in-detail)

## Which one do you need?

| You want | Do this |
|---|---|
| never to see this person again | block |
| a moderator to look at a profile, a photo or a message | report |
| both | report, and tick "Also block this person" |

**If you want both, start with the report.** After a block you no longer see the profile and the photos, so you cannot report them. The box in the
report does the two in the right order. A message can still be reported later, because the old conversation stays open for reading. If you blocked too
early, unblock, report and tick the box.

## Block somebody

Open the profile, then the menu, then "Block". From this moment:

- You do not see each other anywhere: not on Discover, not in the list, not under Likes. An old link to the profile finds nothing.
- Neither of you can open the other's photos, or see whether the other is online.
- Nobody can write in your conversation. A message that is on its way at this moment is either saved before the block or refused.
- Your like of this person is deleted.

The old conversation stays, and both of you can read it. It may be the only proof you have of what somebody wrote, so a block does not take it away.
If you do not want to see it, delete the messages for yourself. This takes nothing from the other person's side.

## What the other person notices

LetsDate does not tell them. They get no message, and you are gone from everything they see. In the old conversation it says "You can no longer write
in this conversation", and your photo is a gray placeholder.

The same sentence appears when somebody was suspended, or when their account was disabled. So the other person sees that you are out of reach, and not
why. They can still guess. A page that looks the same for three reasons is not proof of any of them.

## Unblock somebody

Everybody you blocked is listed on the page "Your account", with display name and date. "Unblock" is there and in the old conversation.

You then see each other again and can write, unless they have blocked you too. Your own like does not come back. If only people who like each other
can write on this site, you have to like them again first. A like of theirs was only hidden and is there again.

## Report something

You can report three things:

| What | Where |
|---|---|
| a person | the menu on the profile |
| a photo | the menu of that photo |
| a message | the menu of the message, also when you can no longer write in the conversation |

Choose a reason: spam, harassment, a fake profile, something inappropriate, a person who seems to be under 18, or something else. You can add up to
500 characters of your own.

Tick "Also block this person" if you do not want to see them any more. The box is not there when you cannot block the person, for example because one
of you has done it already.

**The moderators get a copy.** What that is depends on what you report:

| You report | The report holds |
|---|---|
| a message | the text of this message and of the five before it, from both of you. If the reported message is a picture, moderators can open it |
| a person | display name, town, "About me", work and the answers, as they are now |
| a photo | which photo it is, and no copy |

Moderators cannot open your conversation. The copy is all they see of it, and that is why it holds five messages more. One sentence alone often looks
harmless, or worse than it was. The copy also stays when the other person deletes the message or changes the profile.

You can make 20 new reports in 24 hours. If you report the same thing again, it is the same report. When it was already closed, it is opened again,
with a new copy.

## What happens to a report

A moderator reads it and decides. They can reject a photo, clear the texts of a profile, suspend the person, or close the report without doing
anything.

- **Moderators see that the report is from you.** They need it to understand the case.
- **The person you reported gets no notice of the report,** and their download of their own data does not contain it. If you report a message they
  sent to you alone, they may still guess, once something happens.
- **Neither of you is told the outcome.** For you it would be news about somebody else. When you report the same thing again, the answer does not say
  either whether somebody had looked at it.

A report is deleted 180 days after a moderator settled it, with its copy. If you report the same thing after that, it is a new report.

If a moderator is the one you report, that moderator does not see the report. The others do.

## If you are suspended

When a moderator suspends you, others no longer see you, and your conversations are closed. Nothing is deleted. You can still sign in, and you get to
one page with the reason. There you can download your data, delete your account or sign out. When a moderator lifts the suspension, everything is
there as before.

An administrator can also disable an account. Then you cannot sign in at all. If you want your data or want it deleted, ask the people who run the
site.

## Before you meet somebody

A profile on LetsDate is what a person says about themselves. Moderators look at photos, but nobody checks names, ages or stories. These habits help
on every site of this kind:

- Keep writing here until you trust the person. You can block a person here, but you cannot take back a phone number or an address.
- Meet in a public place the first time, and tell a friend where you are.
- Never send money, whatever the story is. Report the person who asks.

## In detail

### Requests

All below `/api`, for signed-in members:

| Request | For |
|---|---|
| `GET /blocks` | your blocks: `id`, `knownAs`, `blockedAt` |
| `POST /blocks`, `POST /blocks/remove` | block, unblock; `memberId` is in the body |
| `POST /reports` | `kind` (`Member`, `Photo`, `Message`), one of `memberId`, `photoId`, `messageId`, then `reason` (`Spam`, `Harassment`, `FakeProfile`, `Inappropriate`, `Underage`, `Other`) and `text` |

A new report answers `201`. One that this member made before answers `200` with the same id, whether it is open or closed, as long as it is kept. More
than 20 new ones in 24 hours answer `RateLimited`. A person or photo that the caller cannot see answers `NotFound`.

### How long reports are kept

`SafetySettings:KeepReportsFor` is `180.00:00:00` as shipped, which is 180 days, and can be 1 to 3650 days. A job deletes older ones once an hour. The
time starts when a report is settled, and starts again when it was opened once more. Open reports are never deleted by it.

### A block and a message at the same moment

Both take the row of the conversation in the database first, so one waits for the other. A message that comes first is saved, and one that comes after
the block is refused with `ConversationClosed`. No message can slip in behind a block. When the two have no conversation yet, the block makes an empty
one for this purpose. It shows up in nobody's list.
