using CommonLibraries;
using LetsDate.Services.Members.Models.Discover.DTOs;
using LetsDate.Services.Members.Models.Members.DTOs;

namespace LetsDate.Services.Members.Services.Discover;

/// <summary>Members one at a time, to like or to pass.</summary>
public interface IDiscoverService
{
    /// <summary>
    /// The next profiles, starting with whoever was here last. Fewer than asked for means that there is nobody else. The order does not look at
    /// likes or passes of others, because it would give away who was passed often.
    /// </summary>
    Task<IReadOnlyList<MemberDTO>> ListAsync(Guid readerId, QueryDiscoverDTO query, CancellationToken cancelToken);

    /// <summary>Does not show a member again for some time. Passing them again starts the time anew.</summary>
    /// <exception cref="AppException"><c>NotFound</c>, also for somebody whom the reader does not see.</exception>
    Task PassAsync(Guid readerId, Guid memberId, CancellationToken cancelToken);

    /// <summary>Takes a pass back. Nothing changes when there is none.</summary>
    Task UndoPassAsync(Guid readerId, Guid memberId, CancellationToken cancelToken);
}
