# Proxies and sticky sessions

A proxy is a server that stands in front of the application. The browser talks to the proxy, and the proxy passes everything on. People use one for
HTTPS certificates, to serve several applications from one address, and to spread the visitors over several servers. nginx, Traefik and HAProxy are
well-known ones.

The chat of LetsDate needs a little more from a proxy than ordinary pages do. This page says what, with settings to copy for these three and for IIS.

Without a proxy, for example on your own computer, you need nothing from this page.

- [What the chat needs from a proxy](#what-the-chat-needs-from-a-proxy)
- [Tell the application about the proxy](#tell-the-application-about-the-proxy)
- [What sticky sessions are](#what-sticky-sessions-are)
- [When you need them](#when-you-need-them)
- [Checklist](#checklist)
- [Check that it works](#check-that-it-works)
- [In detail](#in-detail): [nginx](#nginx), [Traefik](#traefik), [HAProxy](#haproxy), [IIS](#iis), [Kubernetes](#kubernetes)
- [Sources](#sources)

## What the chat needs from a proxy

A page is loaded in a moment, and the request is over. The chat keeps a line open for as long as you have the page open, so that the server can say
something at any time. How this works is on [Chat transports](Chat-Transports.md). A proxy is often set up for pages only, and then four things can go
wrong:

| What the proxy does | What the chat needs instead |
|---|---|
| It does not pass on that the browser wants a WebSocket, the best kind of line | pass it on |
| It closes a line on which nothing was said for a while | wait at least 100 seconds |
| It collects an answer and passes it on when it is complete. The answer of an open line is never complete | pass everything on at once |
| It sends every request to another server | keep a browser on one server; this is called sticky sessions |

The last one only matters when LetsDate runs on more than one server.

If something is missing here, the chat still works. The browser takes one of the slower ways, or the chat says "Slow connection" and brings messages a
few seconds late.

## Tell the application about the proxy

Behind a proxy, every request seems to come from the proxy, and with plain HTTP. The proxy adds headers that say who really asked and with which
address: `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Forwarded-Host`. Anybody can write such headers, so the application believes them only from
proxies that you name.

| Setting | Type | Default | Description |
|---|---|---|---|
| `HttpSettings:PublicUrl` | address | empty | The address people type into the browser, for example `https://letsdate.example.com`. Links in emails begin with it, and the chat accepts connections from it. |
| `HttpSettings:TrustedProxies` | list of IP addresses or ranges | empty | The proxies whose headers are believed. A range must contain proxies only, because every computer in it can claim to be any visitor. |

As environment variables. The number at the end counts the entries of the list, from 0:

```
HttpSettings__PublicUrl=https://letsdate.example.com
HttpSettings__TrustedProxies__0=10.20.30.4
```

Both apply after a restart.

If the proxy runs on the same computer, its address is `127.0.0.1`. LetsDate does not believe that one by itself either.

Without `TrustedProxies`, all visitors look like one person to the application. The limit for wrong passwords then counts for all of them together,
and one visitor can lock out the others.

## What sticky sessions are

With several servers, the proxy decides for each request which one gets it. Often it takes turns. For pages this is fine, because every server knows
everything it needs from the database.

A chat connection is different. It begins on one server, and only this server knows it. It is like a cloakroom ticket: you get number 42 at one
counter, and at another counter nobody can do anything with it.

![Without sticky sessions the second request reaches a server that does not know the connection](diagrams/sticky-sessions.png)

Sticky sessions means that the proxy sends a browser to the same server every time. With the first answer it gives the browser a small cookie, which
says for example "server 1". The browser sends it along from then on, and the proxy reads it.

This has nothing to do with your login. The login is stored in the database and is valid on every server. When a server stops, the proxy picks another
one for its browsers, and nobody has to sign in again.

## When you need them

| Your installation | Sticky sessions |
|---|---|
| One server | not needed |
| Several servers | needed |
| Several servers, and WebSockets is the only transport that is on | not needed, see [WebSockets only](#websockets-only) |

Redis does not replace them. Redis brings a message from one server to the other. Sticky sessions make sure that the requests of one connection stay
together. With several servers you need both, see [Several servers](Several-Servers.md).

## Checklist

1. The proxy has a certificate and serves HTTPS with HTTP/2. The reason for HTTP/2 is under [Many tabs](Chat-Transports.md#many-tabs).
2. `Upgrade` and `Connection` are passed on for WebSockets.
3. The time without data is at least 100 seconds.
4. Answers below `/hubs/` are not buffered.
5. Requests of 50 MB are allowed. Large files arrive in pieces of 25 MB, and a request is a little larger than its piece.
6. `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Forwarded-Host` are set by the proxy.
7. `HttpSettings:PublicUrl` and `HttpSettings:TrustedProxies` are set in the application.
8. With several servers: sticky sessions are on, and the proxy asks `/health/ready` to find out which servers are there.

## Check that it works

1. Open the application through the proxy, sign in, open the chat and click the dot that shows its state. The panel should say "Connected, WebSockets"
   with the name of the server.
2. Leave the page alone for two minutes and look again. It should still be connected, to the same server.
3. Try the other two transports as well, as described under [Force one of them](Chat-Transports.md#force-one-of-them). With several servers this is
   the real test of sticky sessions, because each of these transports makes many requests.
4. Send a picture of nearly 10 MB.
5. With several servers: open the application in a second browser until the two panels name different servers, and write from one to the other.

## In detail

### What happens without sticky sessions

The browser first asks for a connection (`negotiate`) and gets a token. All requests that follow carry this token, and only the server that gave it
knows it. The others answer `404`.

| Transport | What happens with two servers and no sticky sessions |
|---|---|
| WebSockets | one request follows, so half of the tries work. Once the line is open, it stays |
| Server-Sent Events | the line opens in half of the tries. Then every message of the browser is a request of its own, and the first one that reaches the wrong server ends the connection. The browser's sign of life after 15 seconds is enough for that |
| Long polling | many requests, so it breaks almost at once |

The browser asks for a new token before each transport it tries. So some people get a connection by luck and others do not. If connections come and go
without a pattern, look here first.

### WebSockets only

With `ChatSettings:Transports:ServerSentEvents` and `:LongPolling` set to `false`, the browser leaves out the question and opens the WebSocket at
once. That is a single request, and any server can take it. The proxy needs no sticky sessions then.

The price is that there is no second choice. A person whose network does not let WebSockets through has the slow connection all the time. Take this
way when your proxy cannot do sticky sessions, or when you know the networks of the people who use the application. Otherwise leave all three on.

This is about the settings of the application. [WebSockets forced in one browser](Chat-Transports.md#force-one-of-them) still begin with the question
and need sticky sessions.

### nginx

For one application server. In the `http` block:

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

upstream letsdate {
    server 10.20.30.11:8080;
}

server {
    listen 443 ssl;
    http2 on;
    server_name letsdate.example.com;

    ssl_certificate     /etc/nginx/certs/letsdate.crt;
    ssl_certificate_key /etc/nginx/certs/letsdate.key;

    client_max_body_size 50m;

    proxy_http_version 1.1;
    proxy_request_buffering off;
    proxy_read_timeout 600s;
    proxy_send_timeout 600s;
    proxy_set_header Host              $host;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host  $host;
    proxy_set_header Upgrade           $http_upgrade;
    proxy_set_header Connection        $connection_upgrade;

    location / {
        proxy_pass http://letsdate;
    }

    location /hubs/ {
        proxy_pass http://letsdate;
        proxy_buffering off;
    }
}
```

| Line | Why |
|---|---|
| `map`, `Upgrade`, `Connection` | nginx does not pass these two headers on by itself. The `map` sends `upgrade` only when the browser asked for it |
| `proxy_http_version 1.1` | WebSockets need it. Before nginx 1.29.7 the default was 1.0 |
| `proxy_buffering off` | the default is `on`, which holds back Server-Sent Events |
| `proxy_read_timeout 600s`, `proxy_send_timeout 600s` | how long nginx waits when no data comes or goes. The default is 60 seconds, but a question in long polling waits for up to 90, and the store for the files can need a while for a piece |
| `client_max_body_size 50m` | the default is 1 MB. Files arrive in pieces of 25 MB, and nginx would refuse them with 413 before the application sees them |
| `proxy_request_buffering off` | the default is `on`, so nginx would write each piece to its own disk before it passes it on |

Keep the `proxy_set_header` lines in the `server` block. A `location` that has a line of this kind takes over none of those above it.

**Several servers.** With nginx 1.29.6 or later, which has `sticky` in the free version too:

```nginx
upstream letsdate {
    zone letsdate 64k;
    server 10.20.30.11:8080;
    server 10.20.30.12:8080;
    sticky cookie letsdate-server httponly secure samesite=lax path=/;
}
```

With an older version, `ip_hash` keeps a visitor on a server by the IP address:

```nginx
upstream letsdate {
    ip_hash;
    server 10.20.30.11:8080;
    server 10.20.30.12:8080;
}
```

`ip_hash` looks at the first three parts of an IPv4 address only. Everybody in one office, or behind a second proxy, lands on the same server. A phone
that changes its network can land on another one, and the chat then connects again.

The free version of nginx does not ask `/health/ready`. It notices that a server is gone when a request to it fails, and then takes the next one.

### Traefik

Traefik passes WebSockets on, does not hold answers back and sets the forwarded headers, all without a setting. Here are the labels for a container in
a compose file, with an entry point `websecure` and a certificate resolver `letsencrypt` that you have set up in Traefik:

```yaml
services:
  letsdate:
    labels:
      - traefik.enable=true
      - traefik.http.routers.letsdate.rule=Host(`letsdate.example.com`)
      - traefik.http.routers.letsdate.entrypoints=websecure
      - traefik.http.routers.letsdate.tls.certresolver=letsencrypt
      - traefik.http.services.letsdate.loadbalancer.server.port=8080
      # For several servers: the sticky cookie, and the question which servers are ready.
      - traefik.http.services.letsdate.loadbalancer.sticky.cookie=true
      - traefik.http.services.letsdate.loadbalancer.sticky.cookie.name=letsdate-server
      - traefik.http.services.letsdate.loadbalancer.sticky.cookie.httpOnly=true
      - traefik.http.services.letsdate.loadbalancer.sticky.cookie.secure=true
      - traefik.http.services.letsdate.loadbalancer.sticky.cookie.sameSite=lax
      - traefik.http.services.letsdate.loadbalancer.healthcheck.path=/health/ready
      - traefik.http.services.letsdate.loadbalancer.healthcheck.interval=2s
      - traefik.http.services.letsdate.loadbalancer.healthcheck.timeout=2s
```

Two values of the entry point matter, in the static configuration of Traefik:

| Setting | Default | What to do |
|---|---|---|
| `entryPoints.websecure.transport.respondingTimeouts.readTimeout` | 60 seconds | It covers a whole request with its content. Set it to `600s`: a piece of 25 MB takes longer than 60 seconds below about 3.5 Mbit/s, which is common on a phone. There is no limit for the size |
| `entryPoints.websecure.forwardedHeaders.trustedIPs` | empty | Only needed when another proxy stands in front of Traefik. Enter its address, otherwise Traefik throws its headers away |

### HAProxy

```haproxy
defaults
    mode http
    timeout connect 5s
    timeout http-request 10s
    timeout client  100s
    timeout server  100s
    timeout tunnel  1h

frontend https
    bind :443 ssl crt /etc/haproxy/certs/letsdate.pem alpn h2,http/1.1
    http-request set-header X-Forwarded-Proto https
    http-request set-header X-Forwarded-Host %[req.hdr(Host)]
    default_backend letsdate

backend letsdate
    balance leastconn
    option forwardfor
    option redispatch
    option httpchk
    http-check send meth GET uri /health/ready ver HTTP/1.1 hdr Host letsdate.example.com
    cookie letsdate-server insert indirect nocache httponly secure attr "SameSite=Lax"
    server s1 10.20.30.11:8080 check inter 2s fall 2 cookie s1
    server s2 10.20.30.12:8080 check inter 2s fall 2 cookie s2
```

| Line | Why |
|---|---|
| `timeout client`, `timeout server` | the time without data. A question in long polling waits for up to 90 seconds |
| `timeout tunnel` | takes the place of the two above once a WebSocket is open |
| `balance leastconn` | new browsers go to the server with the fewest connections. This suits a chat, where connections stay open for long |
| `cookie ... insert indirect nocache` | the sticky cookie. HAProxy adds it, reads it and does not pass it on to the application |
| `option redispatch` | when the server in the cookie does not answer, take another one |

For one server, leave out the `cookie` line, the second `server` line and `cookie s1`.

### IIS

IIS is the web server of Windows. It passes requests on with two additions from Microsoft. This is for one server, with LetsDate on the same computer:

1. Install [URL Rewrite](https://www.iis.net/downloads/microsoft/url-rewrite) and
   [Application Request Routing](https://www.iis.net/downloads/microsoft/application-request-routing). Also add the part "WebSocket Protocol" of IIS.
   On Windows Server, this does it:

   ```powershell
   Install-WindowsFeature Web-WebSockets
   ```

2. In the IIS Manager, click the server, then Application Request Routing Cache > Server Proxy Settings, and set:

   | Field | Value | Why |
   |---|---|---|
   | Enable proxy | on | without it, IIS passes nothing on |
   | Time-out (seconds) | at least 100 | a question in long polling waits for up to 90 seconds |
   | Reverse rewrite host in response headers | off | otherwise IIS changes the address when a sign-in sends the browser to another site |
   | Response buffer threshold (KB) | 0 | otherwise IIS holds back Server-Sent Events |

   Leave `X-Forwarded-For` in the field for the client IP address.
3. Click the server again, then URL Rewrite > View Server Variables, and add `HTTP_X_FORWARDED_PROTO` and `HTTP_X_FORWARDED_HOST`. IIS lets a rule
   set only the names on this list.
4. Make a website with an empty folder of its own. Give it one binding: `https`, port 443, your name and your certificate.
5. Put a file `web.config` into this folder:

   ```xml
   <configuration>
     <system.webServer>
       <rewrite>
         <rules>
           <rule name="LetsDate" stopProcessing="true">
             <match url="(.*)" />
             <serverVariables>
               <set name="HTTP_X_FORWARDED_PROTO" value="https" />
               <set name="HTTP_X_FORWARDED_HOST" value="{HTTP_HOST}" />
             </serverVariables>
             <action type="Rewrite" url="http://127.0.0.1:5100/{R:1}" />
           </rule>
         </rules>
       </rewrite>
     </system.webServer>
   </configuration>
   ```

6. In LetsDate, set `HttpSettings:PublicUrl` to your address and `HttpSettings:TrustedProxies` to `127.0.0.1`.

IIS accepts requests of up to about 28 MB as installed, which is enough for pieces of 25 MB. For several servers, take one of the three proxies above.

### Kubernetes

The ingress controller is the proxy here, and each one has its own way. The lines go into your `my-values.yaml`: `app.serviceAnnotations` are for the
Service, `advanced.ingress.annotations` for the Ingress. The cookie is only needed with several servers, the rest always.

**Traefik.** The chat works as installed. This is the cookie:

```yaml
app:
  serviceAnnotations:
    traefik.ingress.kubernetes.io/service.sticky.cookie: "true"
    traefik.ingress.kubernetes.io/service.sticky.cookie.name: letsdate-server
    traefik.ingress.kubernetes.io/service.sticky.cookie.httponly: "true"
    traefik.ingress.kubernetes.io/service.sticky.cookie.secure: "true"
    traefik.ingress.kubernetes.io/service.sticky.cookie.samesite: lax
```

For large files over a slow connection, Traefik itself needs [one more setting](Install-Kubernetes.md#ingress).

**HAProxy Kubernetes Ingress Controller**, the one of HAProxy Technologies. In addition, `timeout-client: 100s` goes into the ConfigMap of the
controller:

```yaml
app:
  serviceAnnotations:
    haproxy.org/cookie-persistence: letsdate-server
advanced:
  ingress:
    annotations:
      haproxy.org/timeout-server: 100s
```

**NGINX Ingress Controller of F5.** In the last line, `letsdate` is the name of the Service and `letsdate-server` that of the cookie:

```yaml
advanced:
  ingress:
    annotations:
      nginx.org/websocket-services: letsdate
      nginx.org/proxy-buffering: "false"
      nginx.org/proxy-read-timeout: 600s
      nginx.org/proxy-send-timeout: 600s
      nginx.org/client-max-body-size: 50m
      nginx.org/sticky-cookie-services: serviceName=letsdate letsdate-server httponly secure path=/
```

**AWS Load Balancer Controller.** The last line is the cookie:

```yaml
advanced:
  ingress:
    annotations:
      alb.ingress.kubernetes.io/target-type: ip
      alb.ingress.kubernetes.io/healthcheck-path: /health/ready
      alb.ingress.kubernetes.io/load-balancer-attributes: idle_timeout.timeout_seconds=100
      alb.ingress.kubernetes.io/target-group-attributes: stickiness.enabled=true,stickiness.type=lb_cookie
```

**A controller that reads `nginx.ingress.kubernetes.io`** gets the size and the times from the chart. The cookie is
`nginx.ingress.kubernetes.io/affinity: cookie` under `advanced.ingress.annotations`.

**Gateway API.** The route has no common setting for sticky sessions yet. Look for it in the documentation of your controller.

The controller "Ingress NGINX" of the Kubernetes project has had no updates since March 2026, not even for security. Do not choose it for a new
installation.

### Two proxies in a row

A company proxy and an ingress controller, for example. Every one of them needs the times, the headers and the buffering from the
[checklist](#checklist). Each proxy adds the address it sees to the end of `X-Forwarded-For`. The application reads the list from the end and stops at
the first address that is not in `TrustedProxies`: that is the visitor. So enter the addresses of all your proxies.

### Faults and what they look like

| What you see | Where to look |
|---|---|
| Nobody gets WebSockets, but Server-Sent Events work | the proxy does not pass on `Upgrade` and `Connection` |
| After each loading of a page the chat says "Slow connection" for some seconds, and then it has long polling. In the browser's tools, a line of the type `eventsource` stays empty for 15 seconds | the proxy buffers answers, and does not pass WebSockets on either |
| The chat loses its connection after the same time again and again, for example 60 seconds | a time value of the proxy is too short |
| Connections come and go, with `404` below `/hubs/chat` | sticky sessions are missing |
| `403` for `/hubs/chat/negotiate`, and in the log "A request was refused, because its page is at ..." | `PublicUrl` is wrong or missing, or the proxy is not in `TrustedProxies` |
| In the log "Forwarded headers from ... are ignored, because it is not a known proxy" | enter this address in `TrustedProxies`, if it is your proxy |
| A picture is refused with `413`, although it is smaller than `MaxUploadSize` | the proxy allows less than a piece of 25 MB. Raise its limit, `client_max_body_size` in nginx. If nobody can change the proxy, make `FileUploadSettings:ChunkSize` smaller, for example `1mb` |
| Large uploads over a slow connection break off after 60 seconds | `readTimeout` in Traefik, see [above](#traefik). Set it to `600s` |

## Sources

- [Hosting and scaling SignalR](https://learn.microsoft.com/aspnet/core/signalr/scale): when sticky sessions are needed, and settings for proxies
- [ASP.NET Core behind a proxy](https://learn.microsoft.com/aspnet/core/host-and-deploy/proxy-load-balancer): the forwarded headers
- nginx: [WebSockets](https://nginx.org/en/docs/http/websocket.html), [proxy settings](https://nginx.org/en/docs/http/ngx_http_proxy_module.html),
  [groups of servers and `sticky`](https://nginx.org/en/docs/http/ngx_http_upstream_module.html)
- Traefik: [services](https://doc.traefik.io/traefik/reference/routing-configuration/http/load-balancing/service/),
  [entry points](https://doc.traefik.io/traefik/reference/install-configuration/entrypoints/),
  [Kubernetes annotations](https://doc.traefik.io/traefik/reference/routing-configuration/kubernetes/ingress/)
- HAProxy: [configuration manual](https://www.haproxy.org/download/3.2/doc/configuration.txt)
- Kubernetes: [the end of Ingress NGINX](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/)
- IIS: [URL Rewrite and Application Request Routing](https://learn.microsoft.com/iis/extensions/url-rewrite-module/reverse-proxy-with-url-rewrite-v2-and-application-request-routing),
  [headers in URL Rewrite](https://learn.microsoft.com/iis/extensions/url-rewrite-module/setting-http-request-headers-and-iis-server-variables)
