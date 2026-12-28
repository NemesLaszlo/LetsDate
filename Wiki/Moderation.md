# Moderation

Moderators look at new photos and at what members report. This page is for them, and for administrators, who can do the same and a little more. It
shows what waits for you, what each button does, and what the member notices.

What members read about blocking and reporting is on [Safety](Safety.md).

- [Who is who](#who-is-who)
- [What is waiting](#what-is-waiting)
- [Photos](#photos)
- [Reports](#reports)
- [Members](#members)
- [What you cannot do, and why](#what-you-cannot-do-and-why)
- [What needs another permission](#what-needs-another-permission)
- [In detail](#in-detail)

## Who is who

| Permission | What you can do with it here |
|---|---|
| Approve photos | see new photos, approve and reject them |
| Moderator | all of that, settle reports, suspend members and clear their texts |
| Administrator | all of that, also for one's own photos and for people who hold a permission |

An administrator gives them on the page Administration > Users, see [Permissions](Permissions.md). On this page, "moderator" is somebody who has one
of the three. With "Approve photos" alone, only the part about photos is for you.

You do not need a profile for this work. Without one, you see the moderation pages and the line "Complete your profile to use the member pages".

## What is waiting

Your own picture, which opens the menu, shows a mark while photos or reports wait. The menu has the entry "Moderation" with three pages: Photos,
Reports and Members. All three work on a phone. With "Approve photos" alone you see only Photos, and the mark counts only photos.

## Photos

New photos wait here, the oldest first, because somebody has been waiting for it the longest. You see each photo large enough to judge it.

- **Approve.** Other members can see the photo from now on. If it is the first one in the member's order, it becomes the main photo, and the member
  appears on Discover.
- **Reject.** This needs a reason, up to 200 characters. The member reads it, and so do other moderators, so say what would be better, such as "Your
  face is not visible". The files are deleted at once, and a rejection cannot be undone. The member can upload the photo again.

The member gets a short message in both cases, if LetsDate is open.

You can also reject a photo later that was approved before, for example after a report.

**Your own photos** are not in this list, and you cannot approve or reject them. Another moderator or an administrator does it. Administrators can
also decide about their own, because a small site may have only one person.

**When an administrator switches the approval off,** new photos are visible at once. Those that wait at that moment stay here until somebody decides.

## Reports

The list shows the open reports with the reason, the member they are about and the date. Open one to see the case:

| Part | What it shows |
|---|---|
| Reason and text | what the reporter chose and wrote |
| Reporter and reported member | display name, user name, and whether they are suspended |
| Copy of a message | the reported message and the five before it, with sender and time, and whether there was a picture. You can open the picture of the reported message only |
| Copy of a profile | display name, town, "About me", work and the answers, as they were when the report was made, also after the texts were cleared |
| Photo | the photo as it is now. There is no copy of a photo |

Then close the report in one of four ways:

| Choice | What happens | What the member notices |
|---|---|---|
| Dismiss | nothing else | nothing |
| Remove the photo | the reported photo is rejected | the photo is marked as rejected, with your reason |
| Clear the texts | the display name becomes "Member"; town, "About me" and work are emptied; all answers are deleted | no notice; the texts are gone, and at the next change the profile asks for a name and a town |
| Suspend the member | see [Members](#members) | the page about the suspension, with your reason |

Closing and its effect belong together. If the action fails, the report stays open and you can try again. Removing a photo and suspending a member
need a reason.

**Do not name the reporter in a reason.** The member reads it. "Several rude messages" is enough. "Because of what you wrote to Anna" tells them who
it was. Neither of the two is told what became of the report.

**A photo or message that is gone.** The owner can delete a reported photo like any other. Then nothing is left to judge, and you dismiss the report.
For a message the copy stays.

**A report that comes back.** When somebody reports the same thing again after you closed it, the report is open again, with a new copy.

**A report does not stay for ever.** 180 days after it was settled it is deleted, with its copy. Open reports stay.

**When two moderators have the same report open.** Only the first decision counts. The second one reads that the report is already settled.

## Members

Search by display name or user name, or show only suspended members. The page of a member shows the profile and in addition the user name, the state,
every photo that is waiting, approved or rejected, with the reason of a rejection, and how many reports about this person are open and closed. Reports
that were deleted do not count. The pictures of rejected photos no longer exist.

- **Clear the texts** removes everything the person wrote on the profile. The display name becomes "Member", the town, "About me" and work are
  emptied, and the answers are deleted. Use it when the words are the problem and the person may stay. The person gets no notice. If they have
  their profile open at that moment, the page cannot bring the old texts back: saving is refused with `ProfileChanged` (409).
- **Suspend** hides the member from everybody and closes their conversations. This needs a reason, up to 200 characters. The person can still sign in,
  read it, download their data, and delete the account. Nothing is deleted by the suspension.
- **Lift the suspension** and everything is as before.

The people they wrote with are not told. They see a closed conversation, the same as after a block.

## What you cannot do, and why

- **You cannot open a conversation.** You see what somebody reported, and nothing else. Two people who write to each other should not have a third one
  in the room.
- **You do not see likes, passes, blocks or email addresses,** and not whether somebody is online or when they were last active. None of that is
  needed to judge a photo or a report.
- **You do not see a report that you made or that is about you.** It is in no list and no number. Another moderator has to look at it, and an
  administrator can do that too.
- **You cannot suspend yourself, or anybody who holds a permission,** such as another moderator, or clear their texts. Only an administrator can do
  this, and never to themselves.

If you also use LetsDate as a member, you see on the member pages what every member sees, such as who is online.

## What needs another permission

The menu entry "Administration" has these pages. Each one has a permission of its own, and an administrator can open all of them:

| Page | For | Permission |
|---|---|---|
| Users | see the accounts with user name and email address | See users |
| | disable an account, make a link for a new password, delete an account | Manage users |
| | give and take permissions | Administrator |
| Audit | read who approved, rejected, suspended or changed something | Audit |
| API errors | find out why a request failed | API errors |
| Log files | read what the servers noted | Log files |
| Status | see whether the servers, the chat, the file store and mail work | Status |
| Questions and interests | edit what members choose from | Questions and interests |
| Settings | change the photo approval, the limits and the parts of the profile | Administrator |

**Suspend, disable or delete?** They sound alike and are not:

| | Suspend | Disable | Delete |
|---|---|---|---|
| Permission | Moderator | Manage users | Manage users, or the person does it |
| Others see the person | no | no | no |
| The person can sign in | yes, to one page with the reason | no | no |
| The person can download their data | yes | no, they have to ask you | no |
| What is deleted | nothing | nothing | almost everything, see [Privacy](Privacy.md#delete-your-account) |
| Can be undone | yes | yes | no |

For somebody who holds a permission, each of the three needs an administrator.

Suspend is the usual step, because the person learns why and keeps the way to their data. The last administrator cannot be deleted, so there is always
one left.

When somebody with a disabled account asks for their data, suspend them first and then enable the account. They can sign in and download it, and
other members still do not see them. This takes "Moderator" and "Manage users", or an administrator.

## In detail

### What is written to the audit

The audit is a list of what moderators and administrators did. Each decision is written there in the same step as the decision itself, with who did it
and when.

| Entry | Holds | Never holds |
|---|---|---|
| `PhotoApproved`, `PhotoRejected` | the id of the photo, and whose it is | the picture, the reason |
| `ReportClosed` | the id of the report, its kind, the decision, the reported member | the reporter, the texts, the copy |
| `MemberSuspended`, `MemberReinstated` | the member | the reason |
| `MemberTextsCleared` | the member | the texts, the old name and town |
| `QuestionChanged`, `InterestChanged` | old and new text, on or off | |

Entries hold ids, and the page looks up the names when somebody reads it. After an account is deleted, its entries have no name any more.

### Requests

All below `/api/moderation`. The summary and the photos need the permission `PhotoModerator`, everything else `Moderator`:

| Request | For |
|---|---|
| `GET /summary` | the numbers of waiting photos and open reports. The second one only with `Moderator` |
| `GET /photos` | photos by `state` (`Pending` if you name none), oldest first |
| `GET /photos/{id}/{size}` | the file: `thumb`, `card` or `full` |
| `POST /photos/{id}/approve`, `POST /photos/{id}/reject` | decide; rejecting needs a `reason` |
| `GET /reports`, `GET /reports/{id}`, `GET /reports/{id}/picture/{size}` | reports by `state` (`Open` if you name none), one report, the picture of the reported message |
| `POST /reports/{id}/close` | `resolution` (`Dismissed`, `PhotoRemoved`, `TextsCleared`, `MemberSuspended`) and `reason`, which the second and the last need |
| `GET /members`, `GET /members/{id}` | search with `search` and `state`; one member |
| `POST /members/{id}/clear-texts`, `PUT /members/{id}/suspended` | clear the texts; suspend and lift with `suspended`; suspending needs a `reason` |

A decision that somebody else has made already answers `AlreadySettled`. Suspending or clearing yourself answers `Forbidden`. Without `SuperAdmin`,
the same goes for somebody who holds more than `Public`, and for a decision about your own photo. A missing reason answers `InvalidInput`. A report
that is about you or by you answers `NotFound`.

When a member deletes the account, open reports about them are closed as `AccountDeleted`.
