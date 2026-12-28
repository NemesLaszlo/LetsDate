namespace LetsDate.Services.Members.Services.Members;

/// <summary>Remembers when a member last used the application. The list and Discover have the last ones first.</summary>
public interface IMemberActivity
{
    /// <summary>
    /// Notes that the member is here. Only for the person who sends the request or calls the hub: nobody is active because somebody else
    /// opens their profile.
    /// </summary>
    /// <param name="memberId">Who is signed in.</param>
    /// <param name="cancelToken">Stops the work.</param>
    Task NoteAsync(Guid memberId, CancellationToken cancelToken);
}
