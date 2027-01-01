# Chat transports

A transport is the way in which the browser and the server stay in touch while the chat is open. There are three of them: WebSockets, Server-Sent
Events and long polling. LetsDate knows all three and takes the best one that works. **You do not have to choose, and most people never notice which
one they have.**

This page is for those who want to know what happens there, or who look for the reason why the chat is slow. What a message goes through is on
[Chat](Chat.md).

- [Why a chat needs something special](#why-a-chat-needs-something-special)
- [The three ways](#the-three-ways)
- [Why this order](#why-this-order)
- [See which one you have](#see-which-one-you-have)
- [Settings](#settings)
- [In detail](#in-detail)
- [Sources](#sources)

## Why a chat needs something special

On the web, the browser asks and the server answers. That is enough for a page: you click, and something comes back. The server can never start by
itself, because it cannot call a browser.

In a chat it has to. Ben has not clicked anything when Anna's message arrives. Without help he would see it at his next click, or the browser would
have to ask "is there anything new?" every second, all day long, and hear "no" nearly every time.

The three transports are three answers to this. Each of them lets the server say something at the moment it happens. They work with
[SignalR](https://learn.microsoft.com/aspnet/core/signalr/introduction), the part of ASP.NET Core that LetsDate uses for its chat. SignalR hides the
difference: the chat sends and receives in the same way with all three.

## The three ways

![WebSockets, Server-Sent Events and long polling side by side](diagrams/transports-overview.png)

**WebSockets are like a phone call.** The browser calls once, and the line stays open. Both sides can say something at any time, and nobody has to
dial again.

**Server-Sent Events are like a radio.** The browser switches it on once and then hears everything the server says. It cannot talk back through the
radio. When you send something, the browser makes a separate request for it, like a postcard to the station.

**Long polling is like asking at a counter.** "Is there anything for me?" The clerk does not say no at once, but waits up to 90 seconds in case
something comes in. As soon as there is something, or when the time is over, the browser gets its answer and asks again. For sending, it makes
separate requests here too.

| | WebSockets | Server-Sent Events | Long polling |
|---|---|---|---|
| Good at | everything; fast in both directions, with the least traffic | receiving is as fast as with WebSockets | works nearly everywhere, because it is made of ordinary requests |
| Not so good at | some old proxies and strict company networks do not let it through | each thing you send is a request of its own | the most requests, and so the most work for browser and server |
| Used when | it works | WebSockets do not work | the other two do not work |

A proxy is a server that stands between the browser and the application and passes everything on. Many installations have one, and so do many company
networks. Why it matters here is on [Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md).

## Why this order

The browser tries WebSockets first, then Server-Sent Events, then long polling. It goes from the one with the least effort to the one with the best
chance to get through.

It learns from the server which ways are switched on, and then tries them like this:

![The browser asks, tries one way after the other, and stops at the first that works](diagrams/transport-negotiate.png)

A way does not work when it is refused, which the browser hears at once. It also does not work when the line opens and then nothing comes through,
like a phone call in which nobody says a word. After 15 seconds of silence the browser hangs up and asks the server something ordinary. If the answer
comes, the network is fine and this way is not. The browser then takes the next way, and it does not try the silent one again until you load the page
again. If no answer comes, the network is down. That says nothing about the way, so the browser just keeps trying.

If none of them works, the chat still does. It then uses the same ordinary requests as the rest of the application, asks for news every 5 seconds and
says "Slow connection". This is not long polling. There, a message arrives at once. Here, it arrives with the next question.

## See which one you have

**In the chat.** Click the dot that shows the state of the chat. A small panel says one of these:

| Text | Meaning |
|---|---|
| Connected, WebSockets, server a1b2c3 | connected, with the transport and a short name of the server. The name is new after each start of the server |
| Reconnecting | the connection is gone, and the browser is trying to get a new one |
| Slow connection (polling) | no transport works at the moment, or the browser is still trying them. The chat uses ordinary requests |

**For everybody.** The page Administration > Status shows how many chat connections are open on each server, and with which transport. When nearly
everybody has long polling, a proxy in front of the application is probably not set up for WebSockets.

**In the browser's tools.** Press F12, open "Network", type `hubs` into the filter and reload the page. In Chrome and Edge you see:

| Transport | What is in the list after `negotiate` | Where to read the messages |
|---|---|---|
| WebSockets | one line `chat?id=...` with status 101, type `websocket` | click it, then "Messages" |
| Server-Sent Events | one line `chat?id=...` of the type `eventsource` that does not finish, and a `POST` for each thing sent | click it, then "EventStream" |
| Long polling | `chat?id=...&_=...` again and again, the last one waiting, and a `POST` for each thing sent | click a finished one, then "Response" |

The browser sends `negotiate` before each way it tries. When you see it two or three times in a row, the ways before the last one did not work.

## Settings

Leave all three on. The browser finds out by itself what works. Switch one off only when you know that it never works for the people who use your
installation, for example because of a proxy that you cannot change. It saves their browsers the useless tries.

| Setting | Type | Default | Description |
|---|---|---|---|
| `ChatSettings:Transports:WebSockets` | `true` or `false` | `true` | offer WebSockets |
| `ChatSettings:Transports:ServerSentEvents` | `true` or `false` | `true` | offer Server-Sent Events |
| `ChatSettings:Transports:LongPolling` | `true` or `false` | `true` | offer long polling |

In `appsettings.json`, here without Server-Sent Events:

```json
"ChatSettings": {
  "Transports": {
    "WebSockets": true,
    "ServerSentEvents": false,
    "LongPolling": true
  }
}
```

As an environment variable:

```
ChatSettings__Transports__ServerSentEvents=false
```

A change applies after a restart. With all three off, the application does not start and says why.

With several servers these settings have a second effect: when WebSockets is the only one that is on, the proxy needs no sticky sessions. When this is
a good idea is on [Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md#websockets-only).

## In detail

### How the browser tries them

`GET /api/app` tells the browser which transports are switched on. SignalR could go through them by itself, but it takes the next one only when a
transport does not open. It does not notice a line that opens and stays silent. So the chat makes these tries itself. Each try is a new connection
with one transport, and the server has 15 seconds to answer its first message:

| What happens | What the browser does |
|---|---|
| The transport is refused or does not open, or the connection is closed | takes the next one at once. Nothing is remembered, so a server that stops does not push anybody to long polling |
| 15 seconds pass without an answer | ends this connection and sends one ordinary request, `GET /api/app`, to find out whose fault it was |
| That request is answered within 5 seconds | it was the transport. The browser leaves it out until the page is loaded again and takes the next one at once. The last one that is left is never left out |
| That request is not answered | it was the network. Nothing is left out, and the browser waits and tries again |
| None of them works | waits and starts again with the best one that is not left out, see [Connecting again](Chat.md#connecting-again) |
| A connection that worked breaks | the same |

When there has been no connection for 5 seconds, the chat goes over to ordinary requests and says "Slow connection". So messages keep coming while the
browser tries.

So a phone that loses its network for a while does not end up with long polling. When you have changed something in a proxy, load the page again. Then
all three get a new chance.

### Negotiation

This is the name for the first request of a connection. The browser asks for an id, and the server also names the transports that are on.

```
POST /hubs/chat/negotiate?negotiateVersion=1
```

The server answers with JSON:

```json
{
  "negotiateVersion": 1,
  "connectionId": "kQ2v...",
  "connectionToken": "9dXw...",
  "availableTransports": [
    { "transport": "WebSockets", "transferFormats": ["Text", "Binary"] },
    { "transport": "ServerSentEvents", "transferFormats": ["Text"] },
    { "transport": "LongPolling", "transferFormats": ["Text", "Binary"] }
  ]
}
```

- `connectionToken` stands as `id` in the address of all requests that follow. The server that gave it finds the connection by it. Another server does
  not know it and answers 404.
- `connectionId` is the name of the connection inside the server. The two are different, so that nobody can take over a connection whose name they
  have seen.
- `availableTransports` has the transports that are switched on, the best one first.

A token is good for one connection. So the browser negotiates again for each transport it tries.

**Without negotiation.** When WebSockets is the only transport that is on in the settings, the browser leaves this request out and opens the WebSocket
at once, without an `id`. The server makes the connection at that moment. Everything is then in one request, and any server can take it.

### What goes over the line

It is the same text with every transport: JSON, and after each message the character `0x1E`, which most tools do not show. Large things never go this
way. A hub message has at most 32 KB, and pictures are ordinary uploads.

| Text | From | Meaning |
|---|---|---|
| `{"protocol":"json","version":1}` | browser | the first message: we talk JSON |
| `{}` | server | agreed |
| `{"type":1,"invocationId":"7","target":"SendMessage","arguments":[...]}` | browser | a call that expects an answer |
| `{"type":3,"invocationId":"7","result":{...}}` | server | the answer to call 7 |
| `{"type":1,"target":"Message","arguments":[...]}` | server | a push |
| `{"type":6}` | both | a sign of life, called ping |

### WebSockets

![The requests of a WebSocket connection](diagrams/transport-websockets.png)

| Direction | How |
|---|---|
| Opening | `GET /hubs/chat?id=<token>` with `Upgrade: websocket` and `Connection: Upgrade`. The answer is `101 Switching Protocols` |
| Browser to server | on the line |
| Server to browser | on the line |
| End | either side closes the line |

It starts as an ordinary request. With the header `Upgrade` the browser asks to use the connection for something else from now on, and with 101 the
server agrees. After that it is no longer HTTP. This is where a proxy can get in the way: the two headers are meant for the next station only, so a
proxy has to pass them on deliberately.

Some proxies carry WebSockets over HTTP/2. The browser's tools then show the method `CONNECT` and status 200.

### Server-Sent Events

![The requests with Server-Sent Events](diagrams/transport-server-sent-events.png)

| Direction | How |
|---|---|
| Opening | `GET /hubs/chat?id=<token>` with `Accept: text/event-stream` |
| Server to browser | the answer to this request, with `Content-Type: text/event-stream`. It does not end, and each message is a line `data: ...` in it |
| Browser to server | `POST /hubs/chat?id=<token>` for each message. The answer is 200 and empty |
| End | the browser closes the request |

The answer to a call does not come back with the `POST`. It comes on the open line, like everything else. The browser's pings are `POST` requests as
well, so the list in the browser's tools grows every 15 seconds even when nobody writes.

A proxy must not collect the answer before it passes it on, as many do to save effort. The answer never ends, so it would wait for the end forever.

**When the line opens and nothing comes through.** This is what the browser sees when a proxy holds the messages back. It waits 15 seconds for the
first answer, then leaves Server-Sent Events out and goes on to long polling. The chat works, but the wait comes again after each loading of the page,
and meanwhile the chat says "Slow connection". Set up the proxy, or switch Server-Sent Events off.

### Long polling

![The requests with long polling](diagrams/transport-long-polling.png)

| Direction | How |
|---|---|
| Opening | `GET /hubs/chat?id=<token>`. The first one is answered at once with an empty 200 |
| Server to browser | the answer to the next `GET`: 200 with one or more messages as soon as there is something, or an empty 200 after 90 seconds. The browser asks again immediately |
| Browser to server | `POST /hubs/chat?id=<token>` for each message. The answer is 200 and empty |
| End | the browser sends `DELETE /hubs/chat?id=<token>`, answered with 202. When the server ends it, the waiting `GET` gets 204 |

Each address also has `&_=` with the time. It makes every address different, so that nothing on the way answers from a cache.

There are no pings, because the questions themselves show that the browser is there. When a tab just disappears, no `DELETE` is sent. The server
forgets the connection when no question has come for 15 seconds.

### Times

| Time | Value | What for |
|---|---|---|
| Ping of the server | 15 seconds without another message | keeps the line open, and shows the browser that the server is there. Not with long polling |
| Ping of the browser | 15 seconds without another message | the same in the other direction |
| The browser gives up a new connection that stays silent | 15 seconds | it asks `GET /api/app`, for 5 seconds at most, and then decides, see [How the browser tries them](#how-the-browser-tries-them) |
| The browser gives up a connection that worked | 30 seconds without anything from the server | two missed pings. Not with long polling |
| The server gives the connection up | 30 seconds without anything from the browser | the same |
| First message of the browser | within 15 seconds | otherwise the server closes the connection |
| Longest wait of a question in long polling | 90 seconds in the server, 100 in the browser | the server answers first |
| Sending one message to a browser | 10 seconds | a browser that no longer takes anything is let go |

The third one is LetsDate's own. The others are the defaults of SignalR, and LetsDate does not change them. When and how often the browser connects
again is on [Chat](Chat.md#connecting-again).

### What a proxy has to do

| | WebSockets | Server-Sent Events | Long polling |
|---|---|---|---|
| Headers | pass on `Upgrade` and `Connection`, and use HTTP/1.1 to the application | nothing special | nothing special |
| Methods | `GET` and `POST` | `GET` and `POST` | `GET`, `POST` and `DELETE` |
| Buffering | does not matter | off | does not matter |
| Time without data | more than 15 seconds | more than 15 seconds | more than 90 seconds; take 100 |
| Several servers | sticky sessions, except when it is the only transport | sticky sessions | sticky sessions |

100 seconds without data is right for all three. Settings to copy for nginx, Traefik and HAProxy are on
[Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md#nginx).

### Many tabs

A browser opens at most six connections to one site at the same time when it speaks HTTP/1.1. A tab with Server-Sent Events or long polling keeps one
of them busy all the time. With six such tabs, none is left for sending or for loading a page, and everything waits.

With HTTP/2 all requests share one connection, and this limit is gone. Browsers use HTTP/2 only over HTTPS. So serve LetsDate over HTTPS, with HTTP/2
switched on in the proxy. WebSockets do not count towards the six.

### Login and other sites

The login is a cookie, and browsers send cookies with all three transports by themselves. So there is no login token in an address, where it would end
up in log files. The `id` in the address belongs to one connection and is of no use without the cookie of the same person.

Browsers let every website open a WebSocket to every other. For the hub, the application therefore checks for each request with the login cookie
whether it comes from its own pages. It compares the header `Origin`, or `Sec-Fetch-Site`, with its own address. Behind a proxy it has to know this
address, see [Tell the application about the proxy](Proxies-and-Sticky-Sessions.md#tell-the-application-about-the-proxy).

### Force one of them

This is for finding faults, for example to see whether long polling gets through a proxy.

**In one browser.** Open the developer tools (F12) on a page of LetsDate, go to "Console" and enter:

```js
localStorage.setItem('letsdate.chat.transport', 'LongPolling')
```

The values are `WebSockets`, `ServerSentEvents` and `LongPolling`. Reload the page. The panel in the chat should name this transport. If it does not
work, the browser takes no other one, and the chat says "Slow connection". The negotiation stays, also with `WebSockets`, so with several servers this
browser still needs sticky sessions. To go back:

```js
localStorage.removeItem('letsdate.chat.transport')
```

**For everybody.** Switch the other two off. This leaves only long polling:

```
ChatSettings__Transports__WebSockets=false
ChatSettings__Transports__ServerSentEvents=false
```

A transport that is off on the server cannot be forced in a browser.

## Sources

- [Overview of ASP.NET Core SignalR](https://learn.microsoft.com/aspnet/core/signalr/introduction): the transports and their order
- [SignalR configuration](https://learn.microsoft.com/aspnet/core/signalr/configuration): the time values and their defaults
- [Transport protocols of SignalR](https://github.com/dotnet/aspnetcore/blob/main/src/SignalR/docs/specs/TransportProtocols.md): every request and
  status code
- [Hub protocol of SignalR](https://github.com/dotnet/aspnetcore/blob/main/src/SignalR/docs/specs/HubProtocol.md): the messages on the line
- [The transports in the JavaScript client](https://github.com/dotnet/aspnetcore/tree/release/10.0/src/SignalR/clients/ts/signalr/src): when it
  goes on to the next one by itself, and its pings
- [SignalR security](https://learn.microsoft.com/aspnet/core/signalr/security) and
  [WebSockets in ASP.NET Core](https://learn.microsoft.com/aspnet/core/fundamentals/websockets): tokens in addresses, and other sites
- [Server-sent events](https://developer.mozilla.org/docs/Web/API/Server-sent_events/Using_server-sent_events) on MDN: the limit of six connections
