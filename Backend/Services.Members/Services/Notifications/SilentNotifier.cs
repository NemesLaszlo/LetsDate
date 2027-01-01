using LetsDate.Services.Members.Models.Photos;

namespace LetsDate.Services.Members.Services.Notifications;

/// <summary>Tells nobody, for as long as there is no chat.</summary>
internal sealed class SilentNotifier : IMemberNotifier
{
    public Task MatchedAsync(Guid memberId, Guid otherId, string otherKnownAs) => Task.CompletedTask;

    public Task PhotoReviewedAsync(Guid ownerId, Guid photoId, PhotoState state) => Task.CompletedTask;

    public Task ConversationChangedAsync(Guid memberId, Guid conversationId) => Task.CompletedTask;
}
