using CommonLibraries;
using LetsDate.Common;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.Members.Services.Members;

public static class MemberVisibilityExtensions
{
    /// <summary>For whoever wants to do something with another member.</summary>
    /// <param name="visibility">The rule.</param>
    /// <param name="viewerId">Who wants to do it.</param>
    /// <param name="memberId">With whom.</param>
    /// <param name="cancelToken">Stops the work.</param>
    /// <exception cref="AppException"><c>NotFound</c>: the viewer does not see the member, or there is none.</exception>
    public static async Task EnsureVisibleAsync(this IMemberVisibility visibility, Guid viewerId, Guid memberId, CancellationToken cancelToken)
    {
        var seen = await visibility.VisibleToAsync(viewerId, cancelToken);
        if (!await seen.AnyAsync(m => m.Id == memberId, cancelToken))
            throw NoSuchMember();
    }

    /// <summary>The one answer for a member who does not exist and for one who is hidden, for example by a block.</summary>
    internal static AppException NoSuchMember() => Errors.NotFound("There is no such member.");
}
