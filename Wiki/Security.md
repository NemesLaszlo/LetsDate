# Security

This page is for the person who runs LetsDate and wants to know how it is protected, and what they have to do themselves. People tell a dating site
things that they tell nobody else, so take the first list seriously. What members see of each other is on [Privacy](Privacy.md).

- [What you have to do](#what-you-have-to-do)
- [What LetsDate does by itself](#what-letsdate-does-by-itself)
- [What a request has to pass](#what-a-request-has-to-pass)
- [Secrets](#secrets)
- [What is written down](#what-is-written-down)
- [Check it](#check-it)
- [In detail](#in-detail)
- [Sources](#sources)

## What you have to do

1. **Create the first administrator before others can reach LetsDate**, see [First start](First-Start.md).
2. **Use HTTPS** as soon as anybody but you uses it. Without it, everybody on the way can read passwords and messages. Usually a proxy does this, see
   [Open it for others](Install.md#open-it-for-others).
3. **Name the proxy** in `HttpSettings:TrustedProxies`, and the address in `HttpSettings:PublicUrl`, see
   [Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md#tell-the-application-about-the-proxy).
4. **Decide who may come in.** As shipped, everybody who can open the page can create an account, see [Login and mail](Login-and-Mail.md).
5. **Look at photos and reports.** LetsDate puts new photos in front of a person, and somebody has to be this person, see
   [Moderation](Moderation.md).
6. **Give few people a permission**, and only what they need, see [Permissions](Permissions.md).
7. **Keep passwords and keys out of files** that others can read, see [Secrets](#secrets).
8. **Keep the database and the file store closed.** Whoever can open them can read the messages and see every photo.
9. **Never switch on the [demo data](Demo-Data.md)** where real people are.
10. **Install updates**, of LetsDate and of what it runs on, and **make backups**, see [Upgrade and backup](Upgrade-and-Backup.md).

## What LetsDate does by itself

| Against | Protection |
|---|---|
| Strangers | everything needs a sign-in, except the pages for it. There is no profile, photo or number of members to see from outside |
| Guessing passwords | limits for each name and each address, on all servers together, see [Login and mail](Login-and-Mail.md#the-limits-for-wrong-passwords) |
| A stolen database | passwords and sessions are stored as hashes, so nobody can sign in with what is in there. Messages and profiles can be read |
| Finding out who is a member | a wrong name and a wrong password get the same answer, and so does "Forgot your password?" for an address that is unknown. Only the registration says when a user name is taken, and members never see user names |
| Somebody who was blocked | gets the same answer as for a member who does not exist, on every page and for every photo |
| Other websites that use your open session | a change must come from a page of LetsDate itself |
| Scripts that somebody types into a message or a profile | texts are shown as text, addresses in them are no links, and the browser runs only scripts that come from LetsDate |
| Bad files | only pictures are accepted, each one is painted anew, and the place where a photo was taken is gone, see [Profile and photos](Profile-and-Photos.md#what-happens-to-a-photo) |
| Somebody who writes to everybody | limits for messages, for new conversations and for reports |
| Curious moderators | they cannot open conversations. They see what somebody reports |
| Children | registration refuses a birth date of somebody under 18. LetsDate cannot check whether the date is true, so there is a reason "Underage" for a report |

## What a request has to pass

![A request passes six checks, one after the other, and each stops somebody else](diagrams/request-protection.png)

One lock is never enough, so there are several, and each stops something else. The browser hides what somebody cannot use, but that is only a
convenience. The server checks again at every request.

The fifth check is the one that matters most here. Whether one member can see another is decided in one place in the code, and every list, profile, photo and chat
asks there. So a blocked person cannot disappear from one list and stay in another. How permissions work is on
[Permissions](Permissions.md#how-a-request-is-checked), and who gets a photo is on [Databases and files](Databases-and-Files.md#who-gets-a-photo).

## Secrets

These settings are secret. `appsettings.json` ships with all of them empty:

| Setting | |
|---|---|
| `ConnectionStrings:InternalDb` | the password of the database is in it |
| `CacheSettings:RedisCacheSettings:Configuration` | the password of Redis is in it |
| `LoginSettings:OAuthSettings:Microsoft:AppSecret`, `LoginSettings:OAuthSettings:Google:AppSecret` | the password of LetsDate at the provider |
| `LoginSettings:KeyCertificate:Password` | the file with the certificate |
| `EmailSettings:SmtpPassword` | the mail server |
| `FileStorage`, the values marked "secret" on [Databases and files](Databases-and-Files.md#a-store-in-the-cloud) | the file store |

Give them as environment variables or through the secret store of your platform. Whoever can read `appsettings.json` can read what is in it. The
page Administration > Settings does not show them and cannot change them.

If one of them has become known, make a new one where it comes from, put it into the settings, restart LetsDate, and delete the old one.

## What is written down

They help to find out what happened. Each has a permission of its own:

| | What it tells |
|---|---|
| Audit | who did what: accounts, permissions, settings, decisions of moderators |
| API errors | requests that failed, with the account and the path |
| Log files | what the program says about itself |

None of them holds messages, profile texts, or whom somebody liked, passed or blocked. An entry in the audit and the change it describes are saved
together, or neither of them is. What they can tell about a member is on [Privacy](Privacy.md#what-administrators-see), and how long they are kept is
[there](Privacy.md#how-long-things-are-kept) too.

Ordinary sign-ins are not in the audit. When somebody reaches the limit for wrong passwords, there is at most one entry a day for this account.

## Check it

1. Copy the address of a photo and open it in a private window. You must not see the photo.
2. Block somebody with a second account, and open the address of your profile with the blocked one. It must say that there is nothing.
3. Let [Mozilla Observatory](https://developer.mozilla.org/en-US/observatory) or [securityheaders.com](https://securityheaders.com) look at your
   address, if it can be reached from the internet. They show whether the headers below arrive, or whether a proxy removes them.
4. Enter a wrong password for your account five times. The right one is then refused too, for up to 15 minutes.

## In detail

### Headers

Each answer tells the browser what the pages may do. All of these are on as shipped. The settings begin with `SecurityHeaders:`.

| Header | As shipped | Setting |
|---|---|---|
| `Strict-Transport-Security` | the browser uses only HTTPS for a year. Sent over HTTPS only | `StrictTransportSecurity:Enabled`, `:MaxAge` (`365.00:00:00`), `:IncludeSubdomains` (`false`), `:Preload` (`false`) |
| `Content-Security-Policy` | scripts, pictures and connections from LetsDate only | `ContentSecurityPolicy:Enabled`, `:Value` |
| `X-Frame-Options` | no other page may show LetsDate in a frame | `Frame:Enabled`, `:Value` (`Deny`) |
| `X-Content-Type-Options` | the browser does not guess what a file is | `ContentType:Enabled` |
| `Referrer-Policy` | other websites do not learn which page you came from | `ReferrerPolicy:Enabled`, `:Value` (`no-referrer`) |
| `Permissions-Policy` | no camera, no microphone, no location | `PermissionsPolicy:Enabled` |

The policy as shipped:

```
default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

`'unsafe-inline'` is there for styles only, because the components of the pages set some of their own. Scripts written into a page are not allowed.

A browser that has seen `Strict-Transport-Security` does not use HTTP for this address again before the year is over. Switch it off first if the same
name also has to work without HTTPS.

### Requests from other websites

Another website can make your browser call LetsDate, and there are cases in which the browser sends the session cookie along. So LetsDate looks at
where a request comes from. A change, and every connection of the chat, must come from its own address (`Sec-Fetch-Site: same-origin`), from
`HttpSettings:PublicUrl`, or from a site that you have named in `HttpSettings:Cors:AllowOrigins`. Everything else is answered with 403.

As shipped, no other site is named. LetsDate's own pages need nothing there. A site that you name can use the session of a member only when
`HttpSettings:Cors:AllowCredentials` is `true` as well, and the value `*` never counts for a change.

### The session

The cookie holds a random secret. Scripts cannot read it, and with HTTPS it is never sent without. More is under
[Sessions](Login-and-Mail.md#sessions), and how to encrypt the keys that protect the cookies is under
[The keys behind the cookies](Login-and-Mail.md#the-keys-behind-the-cookies).

### Passwords

LetsDate asks for at least 10 characters and has no rules about digits or signs, because length helps more. Passwords are stored with PBKDF2
(HMAC-SHA512, 220,000 rounds), each with a random addition. For a name that does not exist, the check takes as long as for one that does.

### What is not in an address

The address of a request ends up in the logs of servers and proxies. So the id of a person whom you pass, like or block is in the body of the request
and not in its address. The one-time secret of a link in a mail is hidden in the log.

### Pictures

A small file can hold a picture so large that it fills the memory of a server. LetsDate reads the size from the beginning of the file and refuses more
than 8 million pixels before it opens the picture. It opens at most 2 at the same time. The numbers are on
[Profile and photos](Profile-and-Photos.md#the-way-of-a-photo-step-by-step).

### What can be reached without signing in

| Address | Why |
|---|---|
| the pages of the application and their files | they are the same for everybody and hold no data |
| the part of `/api/account` for signing in, registering and new passwords | people need it before they are signed in |
| `GET /api/app` | name, version, links, and what is switched on |
| the logo | the sign-in page shows it |
| `/health/live`, `/health/ready` | for the proxy and the platform. They say what does not answer, and not why |

`/openapi` and `/swagger` are there only when `Swagger:Enabled` is `true`. As shipped, that is only on the computer of a developer.

### The server

LetsDate needs no rights of an administrator on the computer. Its account has to write into the data folder and into the folder for temporary files,
and nowhere else. The guides for [Docker](Install-Docker.md) and [Kubernetes](Install-Kubernetes.md) set it up that way.

## Sources

- [Content-Security-Policy](https://developer.mozilla.org/docs/Web/HTTP/Reference/Headers/Content-Security-Policy), at MDN
- [HSTS preload list](https://hstspreload.org), to read before you set `Preload` to `true`
- [Storing passwords](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), at OWASP, with the number of rounds
