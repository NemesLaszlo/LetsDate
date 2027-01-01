using CommonLibraries;
using CommonLibraries.Core.Pagination;
using LetsDate.Services.Members.Models.Likes.DTOs;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Members.DTOs;

namespace LetsDate.Services.Members.Services.Members;

/// <summary>
/// The one place that turns members into what somebody gets to see of them. The page of cards and the profiles have
/// <see cref="IMemberVisibility"/> in them. No other code makes a card or a profile, so a field that nobody may see has one place where it could slip through.
/// </summary>
public interface IMemberReader
{
    /// <summary>A page of cards.</summary>
    /// <param name="viewerId">Who looks.</param>
    /// <param name="choose">
    /// Gets the members whom the viewer sees, filters them and puts them in an order that ends with the id. Otherwise somebody could be on two
    /// pages.
    /// </param>
    /// <param name="page">Which page.</param>
    /// <param name="cancelToken">Stops the work.</param>
    Task<PaginationDTO<MemberCardDTO>> ListCardsAsync(Guid viewerId, Func<IQueryable<Member>, IQueryable<Member>> choose, IPaginationInput page,
        CancellationToken cancelToken);

    /// <summary>A page of cards for a list of likes. They also say whether the two like each other.</summary>
    /// <param name="viewerId">Who looks.</param>
    /// <param name="found">
    /// Members whom the viewer sees, so they have to come from <see cref="IMemberVisibility"/>. Their order has to end with the id.
    /// </param>
    /// <param name="page">Which page.</param>
    /// <param name="cancelToken">Stops the work.</param>
    Task<PaginationDTO<LikedMemberDTO>> ListLikesAsync(Guid viewerId, IQueryable<Member> found, IPaginationInput page, CancellationToken cancelToken);

    /// <summary>Whole profiles, for the page of a member and for Discover.</summary>
    /// <param name="viewerId">Who looks.</param>
    /// <param name="choose">Gets the members whom the viewer sees, and picks a few of them. The answer keeps their order.</param>
    /// <param name="cancelToken">Stops the work.</param>
    Task<IReadOnlyList<MemberDTO>> ListProfilesAsync(Guid viewerId, Func<IQueryable<Member>, IQueryable<Member>> choose,
        CancellationToken cancelToken);

    /// <summary>One's own profile, with the photos that nobody else sees. Null: there is none.</summary>
    Task<OwnMemberDTO?> GetOwnAsync(Guid memberId, CancellationToken cancelToken);

    /// <summary>
    /// A profile as moderators see it, in every state and also behind a block. Null: there is none. The caller has to check the permission.
    /// </summary>
    Task<MemberForModeratorsDTO?> GetForModeratorsAsync(Guid memberId, CancellationToken cancelToken);
}
