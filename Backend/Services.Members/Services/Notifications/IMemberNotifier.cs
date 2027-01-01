using LetsDate.Services.Members.Models.Photos;

namespace LetsDate.Services.Members.Services.Notifications;

/// <summary>
/// Tells the open pages of a member about something. The chat does it, because it has the connections. Call it after the commit. It never
/// fails and waits only for a moment. A message can get lost, so there is always a request that brings the same.
/// </summary>
public interface IMemberNotifier
{
    /// <summary>Two members like each other now. The one who liked last learns it from the answer, the other one from this.</summary>
    /// <param name="memberId">Who is told.</param>
    /// <param name="otherId">Who just liked them.</param>
    /// <param name="otherKnownAs">The name to show.</param>
    Task MatchedAsync(Guid memberId, Guid otherId, string otherKnownAs);

    /// <summary>A moderator decided about a photo.</summary>
    Task PhotoReviewedAsync(Guid ownerId, Guid photoId, PhotoState state);

    /// <summary>
    /// The member blocked the other one of the conversation, or took it back. Only their own pages are told. The other person must not learn
    /// of it.
    /// </summary>
    Task ConversationChangedAsync(Guid memberId, Guid conversationId);
}
