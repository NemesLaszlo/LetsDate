namespace LetsDate.Services.Members.Services.Members;

/// <summary>
/// What moderators do with a member. Each method joins the transaction of a caller, so that a report and what follows from it are stored
/// together. The caller has checked the permission, and that the member is not out of reach for this moderator.
/// </summary>
public interface IMemberModerationService
{
    /// <summary>Hides the member from everybody. The person can sign in and read the reason.</summary>
    Task SuspendAsync(Guid memberId, string reason, Guid moderatorId, CancellationToken cancelToken);

    /// <summary>Takes a suspension back.</summary>
    Task ReinstateAsync(Guid memberId, Guid moderatorId, CancellationToken cancelToken);

    /// <summary>
    /// Empties the town, "About me" and work, deletes the answers, and sets the display name to <c>Member</c>. The person is not told, and
    /// fills in both at the next change of the profile.
    /// </summary>
    Task ClearTextsAsync(Guid memberId, Guid moderatorId, CancellationToken cancelToken);

    /// <summary>Rejects a photo that waits or that everybody sees. Its files go away. Nothing happens when the photo is gone.</summary>
    Task RejectPhotoAsync(Guid photoId, string reason, Guid moderatorId, CancellationToken cancelToken);
}
