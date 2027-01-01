namespace LetsDate.Services.Members.Services.Members;

/// <summary>
/// What moderators do with a member. Each method joins the transaction of a caller, so that a report and what follows from it are stored
/// together.
/// </summary>
/// <remarks>
/// Suspending, reinstating and clearing answer <c>Forbidden</c> when the member is the moderator, or was given a permission and the moderator
/// is no administrator. <c>NotFound</c>: there is no such member.
/// </remarks>
public interface IMemberModerationService
{
    /// <summary>Hides the member from everybody. The person can sign in and read the reason. A second time only changes the reason.</summary>
    Task SuspendAsync(Guid memberId, string reason, Moderator moderator, CancellationToken cancelToken);

    /// <summary>Takes a suspension back.</summary>
    Task ReinstateAsync(Guid memberId, Moderator moderator, CancellationToken cancelToken);

    /// <summary>
    /// Empties the town, "About me" and work, deletes the answers, and sets the display name to <c>Member</c>. The person is not told, and
    /// fills in both at the next change of the profile. A page that they opened before cannot bring the old texts back.
    /// </summary>
    Task ClearTextsAsync(Guid memberId, Moderator moderator, CancellationToken cancelToken);

    /// <summary>Rejects a photo that waits or that everybody sees. Its files go away. Nothing happens when the photo is gone.</summary>
    Task RejectPhotoAsync(Guid photoId, string reason, Moderator moderator, CancellationToken cancelToken);
}
