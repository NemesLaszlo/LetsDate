# Demo data

An empty LetsDate shows little: no profiles, no likes, no messages. The demo data fills it with invented people, so you can look around and try
things.

**It is for trying only.** Everybody can read the password of the demo people. Never switch it on in an installation that real people use.

- [What is in it](#what-is-in-it)
- [Switch it on](#switch-it-on)
- [Look around](#look-around)
- [Get rid of it](#get-rid-of-it)
- [In detail](#in-detail)

## What is in it

- **24 invented people**, 12 women and 12 men between 21 and 67, with first names, real cities and addresses at `example.com`. Nobody is a real
  person.
- **A profile for each** with "About me", two or three answers, short facts and interests.
- **One to four portraits for each.** LetsDate draws them itself: shoulders, a head and hair in calm colors, without a face. There is no picture of a
  person in the source code, and nothing is loaded from the internet.
- **Likes**, some of them in both directions, and a few **conversations**. One of them is closed because of a block.
- **Work for moderators**: a photo that waits for approval, an open report about a member and one about a message, and a suspended member.
- **An account for each kind of work**, such as `demo-moderator`. The page Administration > Users shows who holds which
  [permission](Permissions.md).

There is no demo administrator. You create your own, as in every installation, see [First start](First-Start.md).

## Switch it on

The easiest way is the demo with Docker, which has everything set, see
[Look around first](Install-Docker.md#look-around-first-the-demo). `dotnet run` in the source code has the demo people too.

For any other way there is a setting:

| Setting | Type | Default | Description |
|---|---|---|---|
| `DemoData:Enabled` | true or false | `false`; `true` in the environment `Development` | Whether the demo people are created at the start |

It applies at the next start, and only in the environments `Development` and `Demo`. Anywhere else, the start stops with a sentence, so that nobody
switches it on by accident. The environment is a variable that says what an installation is for:

```
ASPNETCORE_ENVIRONMENT=Demo
DemoData__Enabled=true
```

## Look around

The first page is the form for the administrator. Fill it in. After that, the sign-in page says "Demo data is on" and names the user `anna`. All demo
people have the same password. It is in the README.

1. **Meet people.** Sign in as `anna`. Like and pass somebody on Discover, and open "Members" for the whole list.
2. **Read and write.** Open "Messages". Anna has three conversations, one of them with an unread message, and a closed one with a person she has
   blocked.
3. **Chat with yourself.** Sign in as one of Anna's partners in a private window, and put the two windows side by side. Your administrator finds the
   user name on the page Administration > Users. Watch the marks for "Delivered" and "Read".
4. **Decide.** Sign in as `demo-moderator`, open "Moderation", approve the photo and settle the reports.

## Get rid of it

The demo with Docker is removed with [one command](Install-Docker.md#look-around-first-the-demo). Everywhere else, demo people are ordinary
accounts, and switching the setting off does not delete them. Begin the real installation with an empty data folder, or with an empty database. Do
not go on with the one you have tried things in.

## In detail

- At each start, LetsDate looks at the 24 people one by one. First it creates the accounts and profiles that are missing. Then it adds what each
  person has and does, in one step for each person, and only when this person has no photo yet.
- So a second start adds nothing twice, and a start that was interrupted is completed by the next one. The same is true when two servers start at the
  same moment.
- When one person fails, the log says so, and the start goes on.
- The demo is not reset at a restart. What you change stays.
- Colors and shapes of a portrait follow from the name, so every installation draws the same ones. They go through
  [the same steps as every photo](Profile-and-Photos.md#the-way-of-a-photo-step-by-step).
- At least 16 of the people live in Anna's country, so her Discover is full although it begins with the own country.
