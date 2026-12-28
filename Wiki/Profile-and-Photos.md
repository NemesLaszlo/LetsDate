# Profile and photos

Your profile is what other members see of you: your photos, a few short facts, answers to questions you pick, and some words about yourself. This page
goes through it in the order in which you meet it, from the registration to the first approved photo.

Who can see which part is on [Privacy](Privacy.md).

- [Register](#register)
- [Fill in your profile](#fill-in-your-profile)
- [Short facts](#short-facts)
- [Answers and interests](#answers-and-interests)
- [Photos](#photos)
- [What happens to a photo](#what-happens-to-a-photo)
- [Your account](#your-account)
- [For administrators](#for-administrators)
- [In detail](#in-detail)

## Register

The registration asks for as little as possible. A user name, an email address and a password are for signing in. The rest is the start of your
profile:

| Field | What to enter | Can you change it later? |
|---|---|---|
| Display name | the name that others see, up to 50 characters | yes |
| Birth date | you have to be 18 or older | no |
| Gender | female or male | no |
| Town | as you write it, up to 100 characters | yes |
| Country | chosen from a list | yes |

**The user name and the display name are two different things.** Other members only ever see the display name. The user name is one half of what
somebody needs to sign in as you, so it stays between you and the people who run the site.

**Check the birth date before you go on.** The page shows the age it works out from it. Others see your age, never the date. Birth date and gender
stay as they are because people decide by them whom they look at, and the page says so before you register.

**The country comes from a list** because people filter by it. If everybody typed it, "Hungary" and "Magyarország" would be two countries.

When you sign in with Microsoft or Google for the first time, LetsDate knows none of these five fields. It asks for them on the page "Complete your
profile". Until then you see no members, and nobody sees you.

## Fill in your profile

Open the menu of your own picture and choose "Your profile". You see one page that scrolls, laid out like the one others see:

1. your main photo with name, age, town and country
2. the short facts, as small labels with an icon
3. your photos and answers, taking turns
4. "About me", up to 300 characters
5. your interests

Each block has a button "Edit" and changes in place. At the top, one line says what is still open: a photo, "About me", an answer, three short facts,
an interest. All of this is optional. The line is there because a profile with a photo and one good answer is easier to write to.

If your display name is suddenly "Member" and your town is empty, a moderator has cleared your texts. Enter a name and a town at your next change.

Texts are shown as you typed them. An address in them does not become a link.

## Short facts

There are nine. Each one can stay on "No answer", and then others do not see it at all.

| Fact | What you can choose |
|---|---|
| Height | 120 to 230 cm, shown in centimeters and in feet and inches |
| Work | your own words, up to 60 characters |
| Education | High school, Trade school, Bachelor's degree, Master's degree, Doctorate, Other |
| Looking for | A long-term relationship, Short-term dating, New friends, Not sure yet |
| Drinking | Never, Sometimes, Often |
| Smoking | Never, Sometimes, Often |
| Children | Have children, Want children someday, Do not want children, Not sure yet |
| Pets | Dog, Cat, Dog and cat, Other pets, No pets |
| Languages | up to 5 from a list of 34 |

LetsDate does not ask about religion, politics or health. The law protects these things more strictly than others, and a site that never asks cannot
lose them.

If one of the nine is missing on your page, an administrator has switched it off.

## Answers and interests

**Answers.** Pick a question from the list, for example "A place I would go back to tomorrow", and answer it in up to 150 characters. The page counts
down what is left. You can have up to 3 answers, and you decide their order.

A question can be changed or taken off the list by the people who run the site. Your answer keeps the question as it was when you answered, because
an answer under a different question could say something you never meant. You can keep it or remove it. A question that is off the list cannot be
picked again.

**Interests.** Pick up to 5, such as "Board games" or "Hiking". Others can filter by them. An interest that was taken off the list stays on your
profile until you remove it.

## Photos

You can have up to 8 photos, unless an administrator has set another number.

1. **Choose a picture.** JPEG, PNG and WebP work, also a large one from a phone.
2. **Pick the square.** You see your picture and choose the part that others will see. Photos are square everywhere, so nothing is cut off later in a
   place you did not expect.
3. **Wait for the approval.** A moderator looks at each photo before others can see it. Until then it says that it waits, and only you and the
   moderators see it.
4. **Read the answer.** A short message appears when a moderator has decided, wherever you are in LetsDate, with a link to your profile.

**A photo that was rejected** shows you the reason. The picture itself is deleted from the server at that moment. The entry with the reason stays in
your profile until you delete it, and it does not count toward the 8. A moderator can also reject a photo that was approved before.

**The order.** Drag photos to where you want them, or use "Move up" and "Move down". The first approved photo in your order is the "Main photo". It
stands at the top of your profile, in lists and in the chat. When it is deleted or rejected, the next approved one takes its place.

**Without an approved photo** you are not on the page Discover. You are still in the list of members, with a gray placeholder. When you open Discover,
one line tells you why others do not see you there.

## What happens to a photo

![A photo on its way from the phone to other members](diagrams/photo-pipeline.png)

The page cuts the square and makes it smaller before anything is sent. The original file stays on your device.

The server does not trust what arrives, because a file can be something else than its name says. It opens the picture, checks it, and writes new files
from what it sees. A phone hides more in a photo than the picture, for example where it was taken and with which phone. The new files have none of
that.

Then a moderator decides. Only an approved photo is shown to others. Moderators do not decide about their own photos. Who is needed at each step is
on [Permissions](Permissions.md#the-way-of-a-photo).

There is no secret web address that would open your photo for anybody who has it. LetsDate checks for every single picture who is asking. If you block
somebody, your photos are closed for them from that moment on, also when they kept the address.

## Your account

What you sign in with is not part of your profile. It is on the page "Your account", behind the menu of your own picture:

| Part | What you can do there |
|---|---|
| Email | change it; this needs your password |
| Password | change it; this needs the old one |
| Where you are signed in | see each browser, such as "Chrome on Windows", and sign out a single one, for example on a lost phone |
| Linked logins | add or remove the sign-in with Microsoft or Google, if the site offers it |
| Blocked people | see whom you blocked, and unblock them; see [Safety](Safety.md#block-somebody) |
| Download | get your own data as a file; see [Privacy](Privacy.md#download-your-data) |
| Delete | delete your account for good; see [Privacy](Privacy.md#delete-your-account) |

## For administrators

These can be changed on the page Administration > Settings, without a restart:

- **Photo approval.** When it is off, a new photo is visible at once. Photos that wait at that moment go on waiting for a moderator. A moderator can
  still reject it later.
- **The number of photos**, 1 to 12. If you lower it, nobody loses a photo. Members above the new number cannot add one until they are below it.
- **The nine short facts**, each on or off. A fact that is off is not asked, not shown and not a filter. What members entered stays in the database,
  is still in their download, and is back when you switch the fact on again.

**Questions and interests** have a page of their own, Administration > Questions and interests. You can add, reword and switch them off. You cannot
delete them, because profiles use them. LetsDate comes with 20 questions and 40 interests. The page also opens for somebody who is not an
administrator and has the permission with the same name, see [Permissions](Permissions.md).

## In detail

### Settings

| Setting | Type | Default | Description |
|---|---|---|---|
| `PhotoSettings:RequireApproval` | `true` or `false` | `true` | Whether a moderator has to approve a photo before others see it. Counts for new photos. |
| `PhotoSettings:MaxPhotosPerMember` | number, 1 to 12 | `8` | The most photos of a member, waiting and approved ones together. |
| `PhotoSettings:MaxUploadSize` | size, such as `500kb` or `10mb` | `10mb` | The largest file a member can send. Needs a restart, and a proxy in front has to allow the same size. |
| `ProfileSettings:Parts:<part>` | `true` or `false` | `true` | One switch for each fact: `Height`, `Work`, `Education`, `LookingFor`, `Drinking`, `Smoking`, `Children`, `Pets`, `Languages`. |

A value that is saved on the settings page wins over the file and applies on every server within about 10 seconds. The other numbers on this page are
fixed in the code.

### The way of a photo, step by step

| Step | Where | What happens | If it fails here |
|---|---|---|---|
| 1 | browser | draws the chosen square with at most 2560 pixels on a side and sends it as JPEG | |
| 2 | server | checks the number of photos before it reads the file | `PhotoLimitReached` |
| 3 | server | takes at most `MaxUploadSize` | `FileTooLarge` |
| 4 | server | reads the beginning of the file. The content has to be JPEG, PNG or WebP, whatever the name says, with one picture, square, and at most 8 million pixels | `NotAPicture`, `InvalidInput` |
| 5 | server | waits for a free place. It opens 2 pictures at a time, one for each member; 6 more can wait for up to 10 seconds | `ServerBusy` |
| 6 | server | opens the picture, turns it upright and converts the colors to sRGB, the usual color range of screens | `NotAPicture` |
| 7 | server | writes three new WebP files with 1080, 480 and 96 pixels, never larger than the picture that came in, quality 80, without EXIF, GPS, XMP and color profile | |
| 8 | server | saves the files, then the row in the database, at the end of the member's order, as `Pending`, or as `Approved` when no approval is needed | `FileStoreUnavailable` |

Step 4 comes before the picture is opened. A small file can hold a picture that fills the memory of a server, and it is refused here.

### States of a photo

| State | Who gets the file | Counts toward the limit |
|---|---|---|
| `Pending` | the owner, and people with the permission "Approve photos" | yes |
| `Approved` | everybody who can see the member | yes |
| `Rejected` | nobody, the files are deleted | no |

When one moderator approves a photo and another rejects it at the same moment, it ends as `Rejected`.

### Files

The files are in the file store as `photos/<member id>/<photo id>/thumb.webp`, `card.webp` and `full.webp`. The application hands them out itself,
with `Cache-Control: private, no-cache`. The browser may keep a copy, and has to ask before it shows it again. The address of the store never reaches
a browser.
