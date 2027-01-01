namespace LetsDate.Services.Members.Services.Blocks;

/// <summary>
/// Lets a block and a message that cross wait for each other. Both take the row of the conversation first, so either the message is stored
/// before the block or not at all. The chat does it, because the row is its own.
/// </summary>
public interface IConversationGate
{
    /// <summary>
    /// Makes sure that the two have a conversation: a row that is not there cannot be taken, and a first message could slip past the block.
    /// Call it before the transaction, because two callers at the same moment can both try to insert it.
    /// </summary>
    /// <returns>The id of the conversation.</returns>
    Task<Guid> EnsureAsync(Guid memberId, Guid otherId, CancellationToken cancelToken);

    /// <summary>Takes the row until the transaction of the caller ends. It has to be its first statement.</summary>
    /// <exception cref="CommonLibraries.AppException"><c>NotFound</c>: one of the two has just deleted their account.</exception>
    Task TakeAsync(Guid conversationId, CancellationToken cancelToken);
}
