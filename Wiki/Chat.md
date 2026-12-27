# Chat

Two members of LetsDate can write to each other, with texts and pictures. This page explains what happens between the button "Send" and the word
"Read", why no message is lost or shown twice, and what the chat does when the connection breaks.

The chat is part of the application. There is nothing to install for it, and it works without any setting.

How the browser and the server stay in touch is on [Chat transports](Chat-Transports.md). What changes with more than one server is on
[Several servers](Several-Servers.md).

- [From "Sending" to "Read"](#from-sending-to-read)
- [Why no message is lost](#why-no-message-is-lost)
- [Why no message is there twice](#why-no-message-is-there-twice)
- [When something goes wrong](#when-something-goes-wrong)
- [Who can write to whom](#who-can-write-to-whom)
- [Online, and "is typing"](#online-and-is-typing)
- [Settings](#settings)
- [Check that it works](#check-that-it-works)
- [In detail](#in-detail)

## From "Sending" to "Read"

![A message from Anna's browser to Ben's, and the marks that come back](diagrams/chat-send.png)

Anna writes "Hello" to Ben:

1. **Her browser shows the message at once**, marked "Sending". It gives the message an id, a long random name that no other message has.
2. **The server saves it.** The message goes into the database and gets the next number of this conversation, here 8. From now on it exists, whatever
   happens to Anna's browser, to Ben's or to the server.
3. **The server passes it on.** Ben's browser gets it without asking. This is called a push. Anna's browser hears that it is saved.
4. **Ben's browser reports back** that it has everything up to number 8.
5. **Ben looks at the conversation.** Now, and not earlier, his browser reports that he has read up to number 8.

Next to her message, Anna sees one word after the other:

| Word | What it means |
|---|---|
| Sending | The message is on its way. Only this browser has it. |
| Sent | It is saved in the database. |
| Delivered | A browser of the other person has it. |
| Read | The other person had the conversation open, in the window they were using, with the message on the screen. |
| Not sent | It did not get through. The message stays there, with the reason and the buttons "Send again" and "Discard". |

A message is saved before anybody is told about it. The other way around, Ben could read something that is gone after the next reload.

## Why no message is lost

One rule is behind the whole chat: **the database is the truth, and a push only saves time.** A push can get lost, for example when a phone changes
from Wi-Fi to the mobile network. So nothing depends on it.

Think of a conversation as a notebook with numbered pages that lies at the server. A push is somebody who calls "there is a new page". If you miss the
call, nothing has happened to the notebook. You see that your last page is number 6, and ask for everything after 6.

![Message 7 does not arrive, and the browser asks for it](diagrams/chat-catch-up.png)

The browser does exactly this, and it is called catching up. It asks when a number is missing. It also asks when nothing seems to be missing, because
it cannot notice that the newest message was lost:

- after every new connection,
- about every 30 seconds,
- when you come back to the tab, and when the computer is online again.

So in the worst case a message comes about half a minute late.

## Why no message is there twice

Sometimes the message gets through and only the answer is lost. Anna's browser cannot tell this from a message that never arrived. It has to send it
again, and Ben must still see it once.

This is what the id is for. It stays with the message, however often it is sent. When the server gets an id that it has saved already, it does not
save it again and answers "I have this one, it is number 8". Ben's browser does the same: a message whose id it knows is ignored.

## When something goes wrong

### The connection breaks

The chat connects again by itself, the first time within 2 seconds. Meanwhile you can go on writing. The messages wait in this tab as "Sending" and go
out in their order when the connection is back. Then the browser asks for everything it missed.

### You are offline

It is the same, but only for 5 minutes. After that, a waiting message says "Not sent", and you decide whether it still makes sense. Otherwise a "See
you in ten minutes" could go out the next morning.

"Send again" uses the same id as before. If the message did get through the first time, it is still there once.

### You reload the page or close the tab

Waiting messages belong to the tab. They survive a reload. When you close the tab, a message that still says "Sending" can be gone with it. Everything
that says "Sent" is in the database.

### You use two tabs, or a phone and a computer

Each tab has a connection of its own and gets every message. What you send in one appears in the others, and what you read in one counts as read in
all of them.

### The connection stays slow

Some networks do not let the chat's connection through. When it has been missing for 5 seconds, the browser goes over to ordinary requests and asks
for news every 5 seconds. The chat then says "Slow connection". Everything works, a little later. Only "is typing" and the dots for who is online are
missing. The browser keeps trying and changes back by itself.

### The server stops

A message that says "Sent" is saved, and a restart does not touch it. A message that says "Sending" is sent again when a server answers. With several
servers the browsers connect to another one within seconds, see [When a server stops](Several-Servers.md#when-a-server-stops).

## Who can write to whom

As shipped, a member can write to every member they can see. An administrator can change this, so that only two people who like each other can write.
The conversation then says "You can write when you both like each other".

**Blocking.** When one of two people blocks the other, nobody can write in their conversation any more. Both can still read it. The person who blocked
sees "You blocked" with the name and the button "Unblock". The other one sees "You can no longer write in this conversation". The same sentence
appears when a member is suspended or an account is disabled, so nobody can tell from it that they were blocked.

**Limits.** A member can send 30 messages a minute and start 20 new conversations a day. This stops programs that write to everybody. Nobody loses a
text at a limit:

- Too many messages in a minute: the message stays in the conversation as "Sending", with "Sends in 12 seconds" for example, and goes out by itself.
- Too many new conversations in a day: the message is not sent. Its text is back in the input of this conversation, with the reason. A picture stays
  there as "Not sent", and you can discard it or send it again later.

**Deleting.** "Delete for me" removes a message from your side only. When both have deleted it, it is gone from the database, with its picture. When
somebody deletes their account, their conversations are gone for both people.

## Online, and "is typing"

A dot shows that a person has LetsDate open. Only people who have this person on their screen are told, and never somebody who is blocked. After the
last tab is closed the dot stays for 10 seconds, so that reloading a page does not make it flicker.

"Is typing" appears while the other person writes. It goes away with the message, or a few seconds after the last key. Nothing of what they type
is sent before they press "Send".

## Settings

The chat works as shipped. These settings are in `appsettings.json`:

| Setting | Type | Default | Description |
|---|---|---|---|
| `ChatSettings:WhoMayWrite` | choice | `Everybody` | `Everybody`: a member can write to every member they can see. `MutualLikes`: only two members who like each other can write. |
| `ChatSettings:MessagesPerMinute` | number, 1 to 600 | `30` | The most messages a member can send in a minute, pictures included. |
| `ChatSettings:NewConversationsPerDay` | number, 1 to 1000 | `20` | The most new conversations a member can start in 24 hours. |
| `ChatSettings:Transports:WebSockets`, `ServerSentEvents`, `LongPolling` | `true` or `false` | `true` | The ways the browser and the server can talk, see [Chat transports](Chat-Transports.md#settings). |
| `PhotoSettings:MaxUploadSize` | size, such as `500kb` or `10mb` | `10mb` | The largest file a member can send, as a picture in the chat or as a photo. A proxy in front has to allow the same size. |

The same as environment variables, with two underscores for each colon:

```
ChatSettings__WhoMayWrite=MutualLikes
ChatSettings__MessagesPerMinute=60
```

The first three can also be changed on the page Administration > Settings. A value saved there wins over the file and applies on every server within
about 10 seconds. Everything else applies after a restart.

## Check that it works

You need two members and two browsers. A private window counts as a second browser.

1. Open the same conversation on both sides and send a message. It appears on the other side at once, and yours goes from "Sent" to "Read".
2. Click the dot that shows the state of the chat. The panel says how you are connected, for example "Connected, WebSockets, server a1b2c3".
3. Switch the network off in the developer tools of one browser (F12, "Network", "Offline"). Send a message there: it says "Sending". Send one from
   the other side too.
4. Switch the network on again. Both messages are on both sides, each of them once.

## In detail

The names in this part are those of the API, the hub and the database.

### The hub

The chat is built on [SignalR](https://learn.microsoft.com/aspnet/core/signalr/introduction), the part of ASP.NET Core that lets a server send
something to a browser without being asked. A hub is its meeting point: an address to which browsers connect, with methods that both sides can call.
LetsDate has one, `/hubs/chat`, and every tab opens one connection to it after the sign-in, on every page.

The browser calls these methods. Each one takes a single object with the fields in the second column:

| Method | Fields of the object | Answer |
|---|---|---|
| `SendMessage` | `conversationId`, `clientMessageId`, `text` | the saved message, and whether it was there before (`duplicate`) |
| `GetMessages` | `conversationId`, `afterSeq`, `limit` | messages, `upToSeq`, `hasMore` |
| `Sync` | `conversationId`, `afterSeq`, both optional | the state of all conversations, and what is new in the open one |
| `MarkDelivered`, `MarkRead` | `conversationId`, `upToSeq` | the mark; `MarkRead` also the numbers of unread messages |
| `Typing` | `conversationId` | none |
| `WatchPresence` | `memberIds`, up to 100 | for each one that the caller may see: `online`, `lastActiveAt` |

Every answer has the form `{ ok, error, retryAfterSeconds, data }`. The codes in `error` are those of the REST API.

The server sends these messages:

| Message | To | Content |
|---|---|---|
| `Connected` | the new connection | `memberId`, `transport`, `serverId` (six characters, new at every start of a server) |
| `Message` | all tabs of both members | the message |
| `Delivered`, `Read` | all tabs of both members; in a closed conversation only those of the caller | `conversationId`, `memberId`, `seq`, and for `Read` the time |
| `Typing` | the other member | `conversationId`, `memberId` |
| `MessageRemoved` | all tabs of the member who deleted it | `conversationId`, `messageId` |
| `ConversationChanged` | all tabs of the member who blocked or unblocked | `conversationId` |
| `Presence` | the tabs that watch this member | `memberId`, `online`, `lastActiveAt` |
| `Matched` | the other member of a new mutual like | `memberId`, `knownAs` |
| `PhotoReviewed` | the owner of the photo | `photoId`, `state` |
| `Closing` | a connection that the server ends for good | `reason`: `ProfileIncomplete` or `MemberSuspended`; the browser does not connect again |

### The same over REST

Everything except typing and presence can also be done with ordinary requests. The browser uses them for pictures, and for everything when the hub
cannot be reached.

| Request, below `/api` | For |
|---|---|
| `POST /conversations` | open the conversation with a member; answers with the one that exists, if there is one |
| `GET /conversations` | the list, with the filters `Inbox`, `Unread` and `Outbox` |
| `GET /conversations/{id}` | one conversation |
| `GET /conversations/{id}/messages` | messages after a number (`afterSeq`), before a number (`beforeSeq`), or the newest; 50 as a rule, at most 100 |
| `POST /conversations/{id}/messages` | send a text |
| `POST /conversations/{id}/pictures` | send a picture |
| `GET /conversations/{id}/messages/{messageId}/picture/{size}` | the picture, `thumb` or `full` |
| `PUT /conversations/{id}/delivered`, `PUT /conversations/{id}/read` | the marks |
| `DELETE /conversations/{id}/messages/{messageId}` | delete a message for oneself |
| `GET /chat/sync` | the same as `Sync` |

### Numbers and ids

A message has three names, and each has a job of its own:

| Name | Made by | Job |
|---|---|---|
| `id` | server | the key of the message in the database |
| `clientMessageId` | browser, before the first try | finds a message again that is sent a second time |
| `seq` | database, while the message is saved | the place in the conversation; shows what is missing |

`seq` counts from 1 in each conversation. It is given in the transaction that saves the message. A transaction is a group of changes that the database
saves together or not at all. The first thing in it is an update of the row of the conversation, `LastSeq = LastSeq + 1`, and this update holds the
row until the end. Two people who send at the same moment therefore wait for each other, and two things follow:

- Numbers are given without holes. A message that is not saved in the end gives its number back.
- Numbers become visible in order. Number 8 cannot be read while 7 is still being saved. That is why a browser can say "I have everything up to 7".

The time of a message would not do. The clocks of two servers are never quite the same, and two messages can have the same time.

The database also refuses a second message with the same `seq`, or with the same `clientMessageId` from the same sender in the same conversation. When
one message arrives twice at the same instant, one of the two is refused, and the server answers with the one that was saved.

### Sending, step by step

| Step | Where | What happens | If it fails here |
|---|---|---|---|
| 1 | browser | makes the `clientMessageId`, puts the message into its outbox and shows it as "Sending". The outbox is a list in the tab, kept in memory and in `sessionStorage` | |
| 2 | browser | calls `SendMessage`, one message of a conversation at a time, and waits up to 10 seconds | sends it again, see below |
| 3 | server | cleans the text: the same line ends everywhere, no control characters, no space at the ends. It must have 1 to 2000 characters | `InvalidInput`; "Not sent" |
| 4 | server | looks for the `clientMessageId`. If it is there, goes on with step 8 | |
| 5 | server | checks that the caller belongs to the conversation, and the limits | `NotFound`; `RateLimited` or `DailyLimitReached`, see below |
| 6 | server | in one transaction: takes the row of the conversation, checks blocks and the state of both members, saves the message, counts it as unread for the other person | `ConversationClosed` or `ChatNotAllowed`; nothing is saved |
| 7 | server | pushes `Message` to all tabs of both members, for 2 seconds at most | a line in the log; the others catch up |
| 8 | server | answers with the message and `duplicate`. A message that was there before is pushed again, to the other person only if the caller may still write | sends it again |
| 9 | browser | takes the message out of the outbox and shows it at its number | |

Step 9 happens as soon as the saved message comes back in any way, as an answer, as a push or while catching up.

When the database reports a deadlock, two transactions that wait for each other, the server runs the transaction again, up to 3 times.

**Trying again.** After a lost connection the browser sends again as soon as it is back. If tries keep failing, it waits 2, 5, 10 and then always 30
seconds between them, for 5 minutes. Then the message says "Not sent". A message that is found in the outbox after a reload is treated the same: sent
again when it is younger than 5 minutes, "Not sent" when it is older. A conversation that was closed meanwhile ends the tries at once.

**At a limit.** `RateLimited` comes with the seconds to wait. The message stays in the outbox, says "Sends in" with these seconds, and the browser
sends it again after them. `DailyLimitReached` ends the tries. A text leaves the conversation and goes back into the input of the conversation it
belongs to, also when another one is open by then. A picture stays as "Not sent" with the reason, "Send again" and "Discard".

### Receiving

The browser remembers `upTo` for the open conversation, the number up to which it has everything. When a `Message` arrives:

| `seq` of the message | What the browser does |
|---|---|
| its `id` is known | ignores it |
| `upTo + 1` | shows it; `upTo` goes up |
| higher | shows it at its place and catches up, because something is missing |
| lower | nothing new |

For a conversation that is not open, the push changes the preview and the number of unread messages, and shows "New message from" with the name on
whatever page you are.

### Catching up

`Sync` sends the open conversation and `upTo`. The server first reads `LastSeq` of the conversation and then the messages between the two numbers. It
answers with the messages, with `upToSeq`, with the number of all unread messages, and with the 30 newest conversations.

`upToSeq` says: with this answer you have everything up to here. It is needed because messages can be deleted. If 4 and 5 are gone for good, the
browser still learns that it has everything up to 7, and does not go on looking for them. When there are more messages than fit into one answer,
`hasMore` is true, and the browser asks for the rest.

The timer runs every 30 seconds, give or take 20 percent, so that not all browsers ask at the same moment.

### Delivered and read

Both marks are one number for each member and conversation: "everything up to 8". They only go up, so a late or repeated report does no harm.

Every tab reports "delivered", also for conversations that are not open:

| Conversation | Reported up to |
|---|---|
| open in this tab | `upTo`, the highest number without a gap |
| not open | the newest message that the list or a push has shown |

The browser reports "read" when all of this is true: the conversation is open, the tab is visible and has the focus, and the newest message of the
other person is on the screen. It does so at most twice a second. Connecting, loading or getting a push never marks anything as read.

The number of unread messages is counted again at every read mark, in a transaction that also takes the row of the conversation. A new message cannot
come in between, so the number is exact.

### Pictures

Pictures go over REST and never through the hub, because a hub message can have 32 KB at most. The server checks the limits before it reads the file.
It takes JPEG, PNG and WebP with up to 8 million pixels. Phones make larger pictures, so the page scales a picture before it sends it: the longer side
has 2560 pixels at most, and the file is a JPEG. Then the server writes the picture anew as WebP, with a longest side of 1600 pixels and a small one
of 400. The new file has no information about the camera or the place.

While the file goes up there is no time limit. After the last byte, the browser waits 30 seconds for the answer. A picture that is sent again has the
same `clientMessageId` and is stored once.

Every request for a picture is checked: only the two members of the conversation get it, also after a block.

### Typing and online

| What | Value |
|---|---|
| "Is typing" is sent | at most every 3 seconds while somebody types |
| The server passes it on | at most every 2 seconds for each conversation and connection |
| It is shown | for 5 seconds, or until a message arrives |
| "Offline" is announced | 10 seconds after the last connection of a person is gone |
| The browser asks again who is online | every 60 seconds, and after every new connection |

Neither is stored, and a lost "is typing" is not repeated. How several servers know who is online is on
[Several servers](Several-Servers.md#who-is-online).

### Blocks

The server never remembers on a connection who may write. It looks at every call, so a block works at once, on every server and for tabs that are
already open.

A block takes the same row of the conversation as a message does, and so one of them comes first. Either the message was saved before the block, or it
is refused. After "Block" has answered, no message of the other person is saved in this conversation.

Nothing is pushed to the blocked person. Their page changes the next time it catches up, or when they try to send. In a closed conversation, own
messages say only "Sent", the photo is a placeholder, and there is no dot.

### Connecting again

| Try | Wait before it |
|---|---|
| first | a random time up to 2 seconds, so that the browsers of a stopped server do not all come at once |
| next ones | 2, 5, 10, 15 and 30 seconds |
| all others | 30 seconds each, without an end |

All of them except the first vary by 20 percent. In each try the browser goes through the transports, see
[How the browser tries them](Chat-Transports.md#how-the-browser-tries-them). To SignalR, every try makes a new connection, and it remembers nothing of
the old one. So the browser catches up and says again whose online state it wants to see.

The tries stop when a request answers 401, which means that you are signed out, and after `Closing`.

"Slow connection" begins when there was no connection for 5 seconds. The browser then calls `GET /api/chat/sync` every 5 seconds while a conversation
is open and visible, and otherwise every 30 seconds. It sends with the requests listed under [The same over REST](#the-same-over-rest).

### When a session ends

A session is the time between signing in and signing out. The server checks the session of a connection at every call, and every 30 seconds for all
open connections. When you sign out, change the password, lose a role, are disabled by an administrator or delete the account, the connections of
the ended sessions are closed within that time, on every server. The time is the setting `LoginSettings:SessionCheckInterval`.

Chatting counts as using the application, so nobody is signed out in the middle of a long conversation.

If somebody else signs in in another tab, the chat notices that `memberId` is no longer the same. It throws away what it has and loads again.

### Limits and errors

| Limit | Value | How it is counted |
|---|---|---|
| Messages in a minute | 30, a setting | messages of the last 60 seconds in all conversations. One that is sent again counts once |
| New conversations in a day | 20, a setting | conversations in which this member wrote the first message, in the last 24 hours. Opening one counts nothing |
| Length of a message | 2000 characters, fixed | after cleaning. Most emoji count as two or more |

The limits are counted in the database, so they are the same on every server. Two messages in two conversations at the same instant can both pass at
the edge of a limit.

| Code | Status | Meaning |
|---|---|---|
| `InvalidInput` | 400 | the text is empty or too long |
| `ChatNotAllowed` | 403 | `WhoMayWrite` is `MutualLikes`, and the two do not like each other |
| `ProfileIncomplete`, `MemberSuspended` | 403 | the account has no profile yet, or the member is suspended |
| `NotFound` | 404 | there is no such conversation, or the caller does not belong to it |
| `ConversationClosed` | 409 | a block, a suspended member or a disabled account; the answer does not say which |
| `RateLimited` | 429 | too many messages in a minute; `Retry-After` has the seconds |
| `DailyLimitReached` | 429 | too many new conversations in a day |
| `FileTooLarge`, `NotAPicture` | 413, 400 | about the file |
| `ServerBusy` | 429 | too many pictures at once; `Retry-After` is 5 seconds |
| `FileStoreUnavailable` | 503 | the file store is away; texts still work |

### Values that are fixed

| Value | |
|---|---|
| The browser waits for the answer to a text | 10 seconds |
| The browser tries to send a message | for 5 minutes |
| Catching up | about every 30 seconds |
| The browser waits for the first answer of a new connection | 15 seconds, then 5 at most to find out whether the network is there |
| "Slow connection" begins, and then asks | after 5 seconds, every 5 seconds |
| A push may take | 2 seconds; after a failure, pushes pause for 5 seconds |
| Longest message | 2000 characters |
| Largest hub message | 32 KB |
