# Scheduled jobs

A scheduled job is work that LetsDate does by itself, at fixed times and without a click, such as deleting what is too old. This page says which jobs
there are, how one is timed, and why several nodes do not do the same work twice.

- [Which jobs there are](#which-jobs-there-are)
- [How a job is timed](#how-a-job-is-timed)
- [One run on several nodes](#one-run-on-several-nodes)
- [What the log says](#what-the-log-says)
- [In detail](#in-detail)

## Which jobs there are

**This version has no scheduled job.** So there is nothing to set and nothing to watch. The part that runs jobs is there, with a table `JobRun` in
the database, and the rest of this page says how it works.

| Job | What it does | How often | On several nodes |
|---|---|---|---|
| none | | | |

Two other things are done again and again. They are no jobs, and every node does them for itself:

| What | When |
|---|---|
| Old log files are deleted | when a new file begins, so once a day as shipped. 31 files stay, see [`Serilog`](Settings.md#serilog) |
| The database, the cache and the file storage are asked whether they answer | when somebody opens `/health/ready`, at most every 5 seconds |

## How a job is timed

You do not need `cron` or the Task Scheduler of Windows. The timer is in LetsDate, so a job runs only while LetsDate runs.

A job has a section of its own in `appsettings.json`, with the same settings in each:

| Setting | Type | Meaning |
|---|---|---|
| `Enabled` | true or false | whether the job runs at all |
| `IntervalSettings:FirstRunAt` | time span | the time of day of the first run, such as `03:00:00` for 3 in the morning. Empty: right after the start of LetsDate |
| `IntervalSettings:Interval` | time span | the time from one run to the next. `01:00:00` is an hour, `1.00:00:00` a day |
| `IntervalSettings:DayFilter` | list | only on these days of the week, such as `Monday`. Empty: every day |
| `IntervalSettings:DateFilter` | list | only on these days of the month, 1 to 31. Empty: every day |
| `IntervalSettings:MonthFilter` | list | only in these months, 1 to 12. Empty: every month |

`FirstRunAt` is a time in the **time zone of the computer**. A container has UTC if you do not set `TZ`, see
[Settings that are not in the file](Settings.md#settings-that-are-not-in-the-file).

A change counts after a restart, as with all settings.

## One run on several nodes

Every node has the timer of every job. When it rings, the node first asks the database, in the table `JobRun`, when the job was last taken:

1. Was that long enough ago? Then the node writes the present time into the row and does the work.
2. Was it only just now? Then another node has this run. This one skips it.

The question and the entry are a single step in the database, so two nodes cannot both get a yes. No node is the special one for jobs, and when one is
away, the others go on.

For this to work, the nodes need the same database, the same interval and the same time zone, and clocks that are right. More about several nodes is
on [Several servers](Several-Servers.md#scheduled-jobs-and-the-time-zone).

## What the log says

In place of `<job>` there is the name of the job:

| Line | Meaning |
|---|---|
| `Hosted job: '<job>' starting. Interval: 01:00:00. Time to wait until first run: ... (at ...)` | the timer runs. At the start of LetsDate |
| `<job> ran less than 01:00:00 ago, so this server skips it` | another node has done this run, or this node did shortly before a restart |
| `Hosted job: '<job>' completed successfully` | the run is over. The node that skipped the work says this too |
| `Hosted job: '<job>' failed` | the work failed. The reason is below the line. The next run tries again |
| `Hosted job: '<job>' is already running, job aborted` | the run before is not finished, so this one is left out |
| `Hosted job: '<job>' does not match day filter (...), job aborted` | not today. The same with `date filter` and `month filter` |
| `Hosted job: '<job>' did not stop before the shutdown timeout` | LetsDate was stopped in the middle of the work |

## In detail

### When a run counts as done

- A node takes a run when the last one was taken at least **nine tenths of the interval** ago. With an hour, that is 54 minutes. If it had to be the
  whole hour, a timer that rings a moment early would skip a run that is due.
- The time is written **before** the work. If the work fails or the node crashes, no other node takes over this run. The next run comes after the
  interval, and has to find what was left.
- A restart does not repeat a job. The row is in the database, so a node that starts again a few minutes later skips the run.
- If a clock was wrong and the row has a time in the far future, LetsDate ignores it. Otherwise the job would stand still until then.

### `FirstRunAt` and `Interval` together

The runs are counted from `FirstRunAt`, each day anew. `03:00:00` with an interval of `06:00:00` means 3, 9, 15 and 21 o'clock. So an interval below
a day has to divide the day evenly: `06:00:00` does, `07:00:00` does not. With the second one, LetsDate does not start and says:

```
The application cannot start: <section>:IntervalSettings:Interval has to divide a day evenly, such as 06:00:00, because FirstRunAt is set.
```

| | |
|---|---|
| Without `Interval` | once a day |
| The shortest interval | a second |
| On the days on which the clocks change | the run stays at the same time of day |
| A filter with an interval of several days | the two may never meet, and the log warns of it. Take an interval of one day with a filter |
