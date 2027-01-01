using LetsDate.Services.Members.Models.Members;

namespace LetsDate.Services.Members.Services.Members;

/// <summary>
/// The one rule for who sees whom. Every list, profile, photo and hub method that shows somebody asks here, so a block, a suspension and a
/// disabled account count everywhere at once.
/// </summary>
/// <remarks>
/// Whoever is missing here answers 404, the same as somebody who does not exist. Two things do not ask: the messages and the pictures of a
/// conversation, which its two members can always read, and moderators.
/// </remarks>
public interface IMemberVisibility
{
    /// <summary>
    /// The members whom somebody sees: active, with an account that is not disabled, and without a block between the two in either
    /// direction. Not the viewer. Nobody at all when the viewer is no active member.
    /// </summary>
    /// <param name="viewerId">Who looks.</param>
    /// <param name="cancelToken">Stops the work.</param>
    /// <returns>A query, to which the caller adds its own conditions.</returns>
    Task<IQueryable<Member>> VisibleToAsync(Guid viewerId, CancellationToken cancelToken);
}
