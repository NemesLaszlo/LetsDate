namespace LetsDate.Services.Members.Services.Blocks;

/// <summary>Without a chat there is no message that a block could cross.</summary>
internal sealed class NoConversations : IConversationGate
{
    public Task<Guid> EnsureAsync(Guid memberId, Guid otherId, CancellationToken cancelToken) => Task.FromResult(Guid.Empty);

    public Task TakeAsync(Guid conversationId, CancellationToken cancelToken) => Task.CompletedTask;
}
