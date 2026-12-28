# Login and mail

Everybody who uses LetsDate signs in first. As shipped, people do this with a user name and a password that LetsDate keeps itself. You can add the
sign-in with Microsoft and with Google, and a mail server, so that people can set a new password by themselves. This page explains all of it, also for
somebody who has never set one up.

- [Which way to take](#which-way-to-take)
- [Name and password](#name-and-password)
- [What Microsoft and Google have in common](#what-microsoft-and-google-have-in-common)
- [Microsoft](#microsoft)
- [Google](#google)
- [Mail: what it is for](#mail-what-it-is-for)
- [Set up the mail server](#set-up-the-mail-server)
- [Check the mail](#check-the-mail)
- [What usually goes wrong with mail](#what-usually-goes-wrong-with-mail)
- [In detail](#in-detail)
- [Sources](#sources)

## Which way to take

| Way | Take it when | What you need |
|---|---|---|
| [Name and password](#name-and-password) | always. It is on already | nothing. A mail server is useful |
| [Google](#google) | people should come in without a new password. Many have a Google account | a project at Google, HTTPS |
| [Microsoft](#microsoft) | the same, for people with an Outlook, Hotmail or Microsoft 365 account | an app registration at Microsoft, HTTPS |

You can switch on several. The sign-in page then shows them one below the other. Do not make Google or Microsoft the only way without a reason: not
everybody wants to tell one of them that they use a dating site.

Whichever way people take, they get an account in LetsDate, and then they fill in a profile. Create the first administrator before you switch on
another way, see [First start](First-Start.md).

## Name and password

**What it is.** People choose a user name and a password on the page "Create an account". LetsDate stores the account in its own database. The
password is stored as a hash, a value that can be calculated from the password but not turned back into it.

![The password is hashed again and compared, and the browser gets a cookie for the session](diagrams/sign-in-password.png)

A **cookie** is a small text that the browser keeps for a site and sends along with every request. This one says "I have signed in already". The time
from the sign-in to its end is called a **session**.

### Settings for name and password

| Setting | Type | Default | Description |
|---|---|---|---|
| `LoginSettings:Local:Enabled` | true or false | `true` | Whether people can sign in this way. With `false`, another way has to be on |
| `LoginSettings:Local:AllowRegistration` | true or false | `true` | `true`: visitors create their account themselves. `false`: nobody can create one on the page. Also on the page Administration > Settings, where it applies within seconds and without a restart |
| `LoginSettings:Local:RequireConfirmedEmail` | true or false | `false` | `true`: an account works only after the person has opened the link in an email. Needs a mail server. Administrators can sign in without it |

```
LoginSettings__Local__RequireConfirmedEmail=true
```

For a site that is open to everybody, `RequireConfirmedEmail` is worth switching on as soon as mail works. It makes it harder to create many false
accounts.

### Check name and password

Open the sign-in page in a private window. "Create an account" is there when registration is open, and missing when it is not. Create an account and
sign in with it.

### What usually goes wrong with name and password

| What you see | Why |
|---|---|
| The right password is refused | After 5 wrong tries, this person has to wait up to 15 minutes at this place. LetsDate does not say so, because that would help somebody who is guessing |
| Many people are refused at once | Behind a proxy that is not in `HttpSettings:TrustedProxies`, all visitors count as one, see [Proxies and sticky sessions](Proxies-and-Sticky-Sessions.md#tell-the-application-about-the-proxy) |
| There is no "Forgot your password?" | No mail server is set. Somebody with the permission "Manage users" makes a link on the page Administration > Users and passes it on |
| The start stops and names `RequireConfirmedEmail` | It is on, and there is no mail server |

## What Microsoft and Google have in common

Microsoft and Google are called **providers** here. LetsDate sends the browser to the provider, the person signs in there, and the provider sends the
browser back with a proof:

![The browser goes to the provider and comes back with a code, which LetsDate exchanges for the name](diagrams/sign-in-provider.png)

LetsDate never sees the password. If the provider asks for a second step, such as a code from the phone, that works without any setting here. The
technique is called OpenID Connect.

LetsDate gets an id, the name and the email address, and nothing else. Members see none of these. The first time, the person fills in the profile and
chooses the name to show, see [Register](Profile-and-Photos.md#register).

For each provider you do the same four things:

1. **Tell the provider about LetsDate**, on its administration page. This is called registering an application.
2. **Enter the return address there.** It is the address in LetsDate to which the provider sends the browser back. It has to be right to the letter:

   | Provider | Return address |
   |---|---|
   | Microsoft | `https://letsdate.example.com/api/account/callback/microsoft` |
   | Google | `https://letsdate.example.com/api/account/callback/google` |

   Put your own address in place of `letsdate.example.com`.
3. **Copy an id and a secret** from there into the settings of LetsDate. The secret is the password of LetsDate at the provider.
4. **Decide who may come in.** This is the setting `AllowNewUsers`:

   | Value | Who can sign in |
   |---|---|
   | `false` (default) | only people who have an account in LetsDate already and have linked it with the provider on the page "Your account" |
   | `true` | everybody whom the provider lets in. They get an account at the first sign-in |

   For a site that is open to everybody you want `true`. To close the site for new people, set it to `false` **and** close the registration.

LetsDate needs HTTPS for this, and its own address in `HttpSettings:PublicUrl`, for example `https://letsdate.example.com`. The start stops when this
address begins with `http://`, except on `localhost`.

## Microsoft

**What it is.** The account that people have for Outlook, Hotmail, Teams or Microsoft 365. Microsoft's name for the service behind it is Entra ID.

**What you need.** An Azure account with a tenant, which is an organization at Microsoft, and in it the role "Application Developer" or more.

### Set up Microsoft

1. Open the [Microsoft Entra admin center](https://entra.microsoft.com) and go to **Entra ID > App registrations > New registration**.
2. Name: `LetsDate`. People see this name when they sign in.
3. Supported account types:

   | Your site is for | Choose | `TenantId` in LetsDate |
   |---|---|---|
   | everybody | **Any Entra ID Tenant + Personal Microsoft accounts** | `common` |
   | the people of one organization | **Single tenant only** | the Directory (tenant) ID |

4. Click **Register**. The page "Overview" shows the **Application (client) ID** and the **Directory (tenant) ID**. Copy what you need.
5. **Manage > Authentication > Add Redirect URI > Web**: enter `https://letsdate.example.com/api/account/callback/microsoft` with your own address,
   then **Configure**.
6. **Manage > Certificates & secrets > Client secrets > New client secret**. Choose how long it is valid, then copy the text in the column **Value**
   at once. Microsoft shows it only this one time. The column "Secret ID" is not what you need.
7. Write the day on which the secret ends into a calendar. On that day this sign-in stops working until there is a new one.

| Setting | Type | Default | Description |
|---|---|---|---|
| `LoginSettings:OAuthSettings:Microsoft:Enabled` | true or false | `false` | Switches this way on |
| `LoginSettings:OAuthSettings:Microsoft:AppId` | text | empty, required | The Application (client) ID |
| `LoginSettings:OAuthSettings:Microsoft:AppSecret` | text | empty, required | The Value of the client secret. A secret |
| `LoginSettings:OAuthSettings:Microsoft:TenantId` | text | empty, required | `common`: private accounts and those of all organizations. `organizations`: only the second. An id: only the people of this tenant |
| `LoginSettings:OAuthSettings:Microsoft:AllowNewUsers` | true or false | `false` | See [above](#what-microsoft-and-google-have-in-common) |

```
HttpSettings__PublicUrl=https://letsdate.example.com
LoginSettings__OAuthSettings__Microsoft__Enabled=true
LoginSettings__OAuthSettings__Microsoft__AppId=00000000-0000-0000-0000-000000000000
LoginSettings__OAuthSettings__Microsoft__AppSecret=...
LoginSettings__OAuthSettings__Microsoft__TenantId=common
LoginSettings__OAuthSettings__Microsoft__AllowNewUsers=true
```

**An account from work is not private.** The administrators of an organization can see in their records to which applications its people sign in. Say
so to your members, for example in your privacy text.

### Check Microsoft

Restart LetsDate, open the sign-in page in a private window and click "Continue with Microsoft". After the page of Microsoft you should be back in
LetsDate, on the page "Complete your profile". Try it with a private account and not only with that of the administrator.

### What usually goes wrong with Microsoft

| What you see | Why, and what to do |
|---|---|
| `AADSTS50011` on the page of Microsoft | The return address is not the registered one. Compare every letter: `https`, upper and lower case, no `/` at the end. If the address in the message is wrong, correct `HttpSettings:PublicUrl` |
| `AADSTS50020`, or it works only for your own people | `TenantId` is the id of your tenant. Set it to `common`, and change the supported account types of the app registration |
| `AADSTS50194` | `TenantId` is `common`, and the app registration is for a single tenant. Change the supported account types |
| Microsoft accepts you, and LetsDate says that there is no account | `AllowNewUsers` is `false`, and this Microsoft account is not linked with an account of LetsDate |
| It worked for months and then stops for everybody | The client secret has ended. Make a new one and restart |
| "Approval required" | The organization of this person allows applications only after its administrator has agreed. The person takes a private account or another way |

## Google

**What it is.** The account that people have for Gmail, YouTube or an Android phone.

**What you need.** A project in the Google Cloud console, or the right to create one.

### Set up Google

1. Open the [Google Cloud console](https://console.cloud.google.com), choose or create a project, and go to **Google Auth Platform**. The first time,
   it asks for a name for the application and an email address for questions.
2. On the page **Audience**, choose who can use it:

   | Audience | Who gets in |
   |---|---|
   | **External** | everybody with a Google account. This is the one for a site that is open to everybody |
   | **Internal** | only people of your Google Workspace, the paid version for companies and schools |

3. With "External", click **Publish app** on the same page. Until then, Google treats the application as a test.
4. **Clients > Create client**, application type **Web application**. Under "Authorized redirect URIs", enter
   `https://letsdate.example.com/api/account/callback/google` with your own address. Google does not accept an IP address or a name without a public
   ending, such as `letsdate.local`.
5. Copy the **Client ID** and the **Client secret** at once. Google shows the secret only this one time.

| Setting | Type | Default | Description |
|---|---|---|---|
| `LoginSettings:OAuthSettings:Google:Enabled` | true or false | `false` | Switches this way on |
| `LoginSettings:OAuthSettings:Google:AppId` | text | empty, required | The Client ID |
| `LoginSettings:OAuthSettings:Google:AppSecret` | text | empty, required | The Client secret. A secret |
| `LoginSettings:OAuthSettings:Google:AllowNewUsers` | true or false | `false` | See [above](#what-microsoft-and-google-have-in-common) |

```
HttpSettings__PublicUrl=https://letsdate.example.com
LoginSettings__OAuthSettings__Google__Enabled=true
LoginSettings__OAuthSettings__Google__AppId=000000000000-example.apps.googleusercontent.com
LoginSettings__OAuthSettings__Google__AppSecret=...
LoginSettings__OAuthSettings__Google__AllowNewUsers=true
```

### Check Google

Restart LetsDate and click "Continue with Google" in a private window. Use an account that does not belong to the project. You should get to the page
"Complete your profile".

### What usually goes wrong with Google

| What you see | Why, and what to do |
|---|---|
| `redirect_uri_mismatch` | The return address is not the registered one. Compare every letter, and `HttpSettings:PublicUrl` |
| You have corrected it, and the message is still there | Google says that a change can take five minutes to a few hours |
| `org_internal` | The audience is "Internal", and this account does not belong to your Workspace. Choose "External" for an open site |
| Google does not show the name and the logo of your site | Google shows them after it has checked them. This is called brand verification, and the sign-in works without it |

## Mail: what it is for

LetsDate sends two mails, and only to the person whom they are about:

| Mail | When |
|---|---|
| Confirm your email address | somebody registers, changes the address, or asks for the mail again |
| Set a new password | somebody asks for it on the sign-in page |

There are no mails about likes, messages or photos, no newsletter and no advertising. Nobody else who reads the mailbox learns what happens in
LetsDate.

![Somebody asks for a new password, LetsDate makes a link, and the mail server delivers it](diagrams/mail.png)

LetsDate hands its mails to a **mail server**, a program that delivers them. Your mail provider or your web host has one. Without one, LetsDate works,
and only this is different:

| | Without mail |
|---|---|
| Forgotten password | the link "Forgot your password?" is missing. Somebody with the permission "Manage users" makes a link on the page Administration > Users and passes it on |
| Email addresses | nobody can confirm one, and `RequireConfirmedEmail` cannot be `true`. The start stops |

## Set up the mail server

Ask your mail provider for the values for **SMTP**, the language in which programs hand over mails:

1. the name of the server, for example `smtp.example.com`,
2. the port, usually 587 or 465,
3. a user name and a password. Many providers want a special password for programs, often called an app password,
4. which sender address is allowed. Most servers refuse any other.

Then enter them and restart LetsDate:

```
EmailSettings__SmtpHost=smtp.example.com
EmailSettings__SmtpUser=letsdate@example.com
EmailSettings__SmtpPassword=...
EmailSettings__FromEmail=letsdate@example.com
HttpSettings__PublicUrl=https://letsdate.example.com
```

The last line is the address of LetsDate itself. The links in the mails begin with it. As soon as a mail server is set, LetsDate does not start
without it, except in the environment `Development`.

| Setting | Type | Default | Description |
|---|---|---|---|
| `EmailSettings:SmtpHost` | text | empty | The mail server. Empty: no mails |
| `EmailSettings:SmtpPort` | number | `587` | `465` is for servers that are encrypted from the start |
| `EmailSettings:Encryption` | choice | `Auto` | `Auto`, `StartTls`, `Tls` or `None`, see [Encryption of the mail](#encryption-of-the-mail) |
| `EmailSettings:SmtpUser` | text | empty | The login at the server. Empty for a server that needs none |
| `EmailSettings:SmtpPassword` | text | empty | Required with `SmtpUser`. A secret |
| `EmailSettings:FromEmail` | text | empty | Required with `SmtpHost`. The address people see as the sender |
| `EmailSettings:FromName` | text | `LetsDate` | The name next to it. Members see it in their mailbox, and so does everybody who looks over their shoulder |

They apply after a restart.

## Check the mail

1. The page Administration > Status says whether mail is on.
2. Sign out and click "Forgot your password?". Enter your user name. The mail should be there within a minute, with a link that begins with your
   address.
3. Open the link and set a new password. The same link does not work a second time.

## What usually goes wrong with mail

| What you see | Why, and what to do |
|---|---|
| No mail arrives, and the log says that the login was refused | Wrong user or password. Many providers need an app password |
| The log says that the sender was refused | `SenderAddress` has to be an address that this login may use |
| No answer from the server | The port is wrong, or a firewall is in between. Many hosting companies block port 25 |
| Mails arrive in the spam folder | The domain of the sender does not say that this server may send for it. Ask whoever looks after the domain for the entries SPF, DKIM and DMARC |
| No mail arrives, and the log says nothing | There is no account with this name or address, or it is disabled. LetsDate does not tell on the page |
| The links lead nowhere | `HttpSettings:PublicUrl` is not the address that people use |

## In detail

### Sessions

The cookie holds a random secret, and the database only a hash of it. So a copy of the database does not let anybody in. Scripts in the page cannot
read the cookie.

| Setting | Default | Description |
|---|---|---|
| `LoginSettings:SessionDuration` | `14.00:00:00` | 14 days without using LetsDate, then a new sign-in. Each use starts the time again. For a sign-in with a password |
| `LoginSettings:OAuthSettings:SessionDuration` | `12:00:00` | 12 hours after a sign-in at a provider, also when somebody uses LetsDate all the time. A provider does not tell LetsDate when an account there was closed |
| `LoginSettings:SessionCheckInterval` | `00:00:30` | How long another server may take to notice that a session has ended. Between a second and a day |

The page "Your account" lists where somebody is signed in, for example "Chrome on Windows", and ends single sessions. Disabling an account, a new
password and "Sign out" end sessions on every server, and open chats lose their connection within half a minute.

### The limits for wrong passwords

They are counted in the database, so they hold on all servers together. They look back over `Window`. All begin with `LoginSettings:Limits:`.

| Setting | Default | Counts |
|---|---|---|
| `Window` | `00:15:00` | the time in which tries are counted, and so the longest wait |
| `LocalMaxFailures` | `5` | wrong passwords for one name from one address |
| `MaxFailuresPerClient` | `100` | wrong passwords from one address, for all names |
| `MaxRequestsPerClient` | `20` | registrations and requests for mails from one address |

An address is the IP address of the visitor, and for IPv6 the network it belongs to (`/48`). Somebody who guesses passwords from another place does
not lock out the person.

### Who is the same person

LetsDate recognizes people from a provider by an id that never changes, and never by their name or their email address. For Google this is Google's
own id of the person. For Microsoft it is the tenant together with the id of the person in it.

An account from a provider is never joined with another one because the email address is the same. Otherwise somebody could take over an account by
giving the provider a foreign address. When the address belongs to another account already, the new one has no address, and the page suggests to link
the two. To do that, the person signs in with the password, opens "Your account" and adds the provider under "Linked logins". It asks for the password
again.

User names are unique. When two people called `anna` arrive, the second gets `anna-2`. Members never see user names.

Only accounts with a password of LetsDate can set a new one. Whoever has lost the account at Google has to ask Google.

### Without name and password

With `LoginSettings:Local:Enabled` on `false` and a provider on, the first person who signs in through the provider becomes the administrator. So do
this yourself before others can reach the site.

### The secret of a provider

Treat it like a password: not in a file that goes into version control, and with a new one before the old one ends. Both providers allow two secrets
at the same time. Make the new one, put it into the settings, restart, and then delete the old one.

LetsDate uses the "authorization code flow" with PKCE, asks for `openid`, `profile` and `email`, and does not keep the tokens of the provider.

### The keys behind the cookies

The keys that protect the cookies are in the database, so all servers have the same ones. As shipped they are not encrypted there. They alone let
nobody in, because the secret of a session is missing. To encrypt them, give every server the same certificate:

| Setting | Default | Description |
|---|---|---|
| `LoginSettings:KeyCertificate:Path` | empty | A file in the format PKCS #12 (`.pfx`) with an RSA certificate and its private key |
| `LoginSettings:KeyCertificate:Password` | empty | The password of the file. A secret |

### Encryption of the mail

| Value | What it does |
|---|---|
| `Auto` | Port 465: encrypted from the start. Other ports: begins without and switches to encryption. Only when no `User` is set does it also send to a server that offers no encryption |
| `StartTls` | Begins without encryption and switches to it before anything is sent. No mail if the server does not offer it |
| `Tls` | Encrypted from the start, usually on port 465 |
| `None` | No encryption. The login and the mails can be read on the way. Only for a server in the same private network |

### How a mail goes out

- The page gets its answer at once, and the mail is sent right after that. The answer is the same whether the account exists or not, and it does not
  take longer either.
- One mail goes out after the other, and each may take up to a minute. They wait in the memory of the server and not in the database, because each
  one holds a link that lets somebody in.
- If a mail cannot be sent, or the server stops before that, it is lost. The log has a warning without the address, and the person asks again.
- When several accounts have the same address and none of them has confirmed it, each gets a mail, up to five, with its user name in it.
- Mails have a text part and a plain HTML part.

### The links

| Link | Works for |
|---|---|
| Set a new password | 1 hour, once. All sessions of the account end |
| Confirm the address | 3 days, once |

The links use `PublicUrl` and never the address from a request, which can be forged. The database has only a hash of the secret in a link.

## Sources

- Microsoft: [register an application](https://learn.microsoft.com/entra/identity-platform/quickstart-register-app),
  [add a redirect URI](https://learn.microsoft.com/entra/identity-platform/how-to-add-redirect-uri),
  [add credentials](https://learn.microsoft.com/entra/identity-platform/how-to-add-credentials),
  [rules for redirect URIs](https://learn.microsoft.com/entra/identity-platform/reply-url),
  [the values for the tenant](https://learn.microsoft.com/entra/identity-platform/v2-protocols-oidc),
  [error codes](https://learn.microsoft.com/entra/identity-platform/reference-error-codes),
  [records of sign-ins](https://learn.microsoft.com/entra/identity/monitoring-health/concept-sign-ins)
- Google: [clients](https://support.google.com/cloud/answer/15549257), [audience](https://support.google.com/cloud/answer/15549945),
  [when Google checks an application](https://support.google.com/cloud/answer/13463073),
  [OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect)
