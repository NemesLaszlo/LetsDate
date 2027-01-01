using System.Collections.Concurrent;
using LetsDate.Services.Members.Models.Photos;
using LetsDate.Services.Members.Services.Notifications;

namespace LetsDate.Tests.Infrastructure;

/// <summary>Writes down who is told about what, instead of telling them.</summary>
internal sealed class TestNotifier : IMemberNotifier
{
    /// <summary>Who was told that they have a match, and with whom.</summary>
    public ConcurrentQueue<(Guid MemberId, Guid OtherId, string OtherKnownAs)> Matches { get; } = new();

    public Task MatchedAsync(Guid memberId, Guid otherId, string otherKnownAs)
    {
        Matches.Enqueue((memberId, otherId, otherKnownAs));
        return Task.CompletedTask;
    }

    public Task PhotoReviewedAsync(Guid ownerId, Guid photoId, PhotoState state) => Task.CompletedTask;

    public Task ConversationChangedAsync(Guid memberId, Guid conversationId) => Task.CompletedTask;
}
