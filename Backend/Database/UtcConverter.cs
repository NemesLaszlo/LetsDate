using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace LetsDate.Database;

/// <summary>
/// Times are UTC. PostgreSQL insists on it, the other engines forget it: a time would come back without its zone, and the browser
/// would read it as local time. All engines keep microseconds, so a time is cut to them before it is saved.
/// </summary>
internal sealed class UtcConverter() : ValueConverter<DateTime, DateTime>(time => ToDatabase(time), time => DateTime.SpecifyKind(time, DateTimeKind.Utc))
{
    private static DateTime ToDatabase(DateTime time)
    {
        var utc = time.Kind == DateTimeKind.Local ? time.ToUniversalTime() : time;
        return new DateTime(utc.Ticks - utc.Ticks % TimeSpan.TicksPerMicrosecond, DateTimeKind.Utc);
    }
}
