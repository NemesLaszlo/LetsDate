namespace LetsDate.Services.Members.Services.Members;

/// <summary>The one place that says whether somebody can take part. Endpoints ask it through a filter, the chat at every call.</summary>
public interface ICurrentMember
{
    /// <summary>Reads it from the database each time, because a moderator can suspend somebody at any moment.</summary>
    /// <param name="accountId">Who is signed in.</param>
    /// <param name="cancelToken">Stops the work.</param>
    Task<MemberStatus> GetStatusAsync(Guid accountId, CancellationToken cancelToken);
}
