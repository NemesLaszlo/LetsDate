using LetsDate.Common;

namespace LetsDate.Services.Members.Services.Members;

/// <summary>Not built yet.</summary>
internal sealed class MemberModerationService : IMemberModerationService
{
    public Task SuspendAsync(Guid memberId, string reason, Guid moderatorId, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    public Task ReinstateAsync(Guid memberId, Guid moderatorId, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    public Task ClearTextsAsync(Guid memberId, Guid moderatorId, CancellationToken cancelToken) => throw Errors.NotBuiltYet();

    public Task RejectPhotoAsync(Guid photoId, string reason, Guid moderatorId, CancellationToken cancelToken) => throw Errors.NotBuiltYet();
}
