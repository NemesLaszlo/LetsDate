# Messages

Here you write with one other person at a time, with texts and pictures. This page is about using it. What happens behind the screen, and why no
message gets lost, is on [Chat](Chat.md).

- [Start a conversation](#start-a-conversation)
- [Your conversations](#your-conversations)
- [Write and send](#write-and-send)
- [Send a picture](#send-a-picture)
- [Delete a message](#delete-a-message)
- [Whom you can write to](#whom-you-can-write-to)
- [When you can no longer write](#when-you-can-no-longer-write)
- [What LetsDate does not do](#what-letsdate-does-not-do)
- [In detail](#in-detail)

## Start a conversation

Open somebody's profile and press "Message". An empty conversation says "Say hello to Ben". Ben learns of it when you send the first message, not
before. Until then it is not in your list of conversations either.

If you have written with each other before, the same button opens the old conversation. There is only one for two people.

## Your conversations

The page Messages lists your conversations, the newest message first. The number next to "Messages" in the navigation counts what you have not read.

| Filter | What it shows |
|---|---|
| Inbox | conversations in which the other person has written |
| Unread | conversations with messages you have not read |
| Outbox | conversations in which you have written |

A conversation in which both of you have written is in the inbox and in the outbox.

On a phone, the list and the conversation are two pages, with an arrow to go back. On a large screen they are next to each other.

Wherever you are in LetsDate, a short message says "New message from Ben" when one arrives. When LetsDate is closed, nothing tells you. It sends no
emails and no notices to your phone about messages.

## Write and send

A message can have up to 2000 characters. It appears at once, and next to it you see how far it has come:

| Word | What it means |
|---|---|
| Sending | on its way |
| Sent | saved; it cannot get lost any more |
| Delivered | a browser of the other person has it |
| Read | the other person had it on the screen |
| Not sent | it did not get through; "Send again" or "Discard" |

The other person sees the same about their messages to you. This cannot be switched off. While you type, they see that you are typing, but nothing of
the text.

If you scroll up to read older messages and a new one arrives, the page stays where it is. A button "New messages" takes you down.

You can go on writing when the connection breaks. The line "Reconnecting" appears, your messages wait, and they go out in their order as soon as it is
back. After 5 minutes a waiting message says "Not sent", so that nothing goes out hours later that no longer makes sense.

## Send a picture

Choose a picture and write a line about it if you want. You see how far the upload is, and can stop it with "Cancel".

The page makes a large picture smaller before it sends it, and nothing is cut off. The server writes it anew, without the place and the camera that a
phone hides in the file. A picture in a conversation does not wait for a moderator. Only the two of you can open it, with [one
exception](Privacy.md#what-moderators-see): if one of you reports the message, moderators see it.

## Delete a message

Hold a message, or use its small button, and choose "Delete for me". It disappears from your side, on all your devices. The other person keeps it and
is not told.

You cannot take a message back or change it. When both of you have deleted the same message, it is gone from the database, with its picture.

## Whom you can write to

As shipped, you can write to every member you can see. The people who run the site can change this, so that only two people who like each other can
write. The conversation then says "You can write when you both like each other" and has a button for your like.

There are two limits, and both are there to stop programs that write to everybody:

- **30 messages a minute.** The next one waits by itself and says when it goes out, for example "Sends in 12 seconds".
- **20 new conversations a day.** You can go on writing in all others. The text you wrote comes back into the input, and a picture stays as "Not
  sent".

An administrator can change both numbers.

## When you can no longer write

| What you see | What it means |
|---|---|
| "You blocked Ben", with "Unblock" | You blocked them. Unblocking opens the conversation again, unless they blocked you too. |
| "You can no longer write in this conversation" | They are out of reach. LetsDate does not say why. |
| "This conversation no longer exists" | The other person deleted their account. The conversation is gone for both. |

In the first two cases the old messages and pictures stay readable for both of you. You see a gray placeholder in place of the photo, no dot, and your
own messages only say "Sent". You can still delete messages for yourself and [report](Safety.md#report-something) one of theirs.

The second sentence is the same after a block, a suspension and a disabled account. A person who is blocked should not be able to read it from the
page. The reason is on [Safety](Safety.md#what-the-other-person-notices).

## What LetsDate does not do

There are no group conversations. Messages cannot be edited, or deleted for the other person. An address in a message is plain text, not a link. That
makes it a little harder to lure somebody to a bad page with one click.

Messages are not encrypted from one end to the other. Whoever runs the servers could read them in the database, see
[Privacy](Privacy.md#what-the-people-who-run-the-servers-can-reach).

## In detail

The parts for people who run or develop LetsDate are on the pages about the chat:

| You want to know | Page |
|---|---|
| the settings for who may write and for the two limits | [Chat, settings](Chat.md#settings) |
| how a message is sent, numbered and caught up | [Chat, in detail](Chat.md#in-detail) |
| how the browser and the server stay in touch | [Chat transports](Chat-Transports.md) |

The length of 2000 counts UTF-16 units, the way a browser counts text. An emoji takes two of them or more. The limit for new conversations counts the
conversations of the last 24 hours in which you wrote the first message. Opening one without writing does not count.
