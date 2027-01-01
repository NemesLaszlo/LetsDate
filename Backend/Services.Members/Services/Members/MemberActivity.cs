using LetsDate.Common.Settings;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.Members.Services.Members;

internal sealed class MemberActivity(IMembersDbContext db, TimeProvider time) : IMemberActivity
{
    public async Task NoteAsync(Guid memberId, CancellationToken cancelToken)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var limit = now - MemberLimits.ActivityInterval;
        var due = db.Members.Where(m => m.Id == memberId && m.LastActiveAt < limit);
        // Nearly every request ends here. The update alone would do, but on SQLite it waits for every other writer, also when it changes nothing.
        if (await due.AnyAsync(cancelToken))
            // With the condition again: of several requests at the same moment, one writes.
            await due.ExecuteUpdateAsync(m => m.SetProperty(x => x.LastActiveAt, now), cancelToken);
    }
}
