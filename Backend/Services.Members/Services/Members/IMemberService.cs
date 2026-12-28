using CommonLibraries;
using LetsDate.Services.Members.Models.Members.DTOs;

namespace LetsDate.Services.Members.Services.Members;

/// <summary>The list of members, their profiles, and one's own.</summary>
public interface IMemberService
{
    /// <summary>
    /// Adds the profile of an account, in the transaction of the caller if there is one. An account that has a profile keeps it as it is, so a
    /// form that is sent twice does no harm, and nobody gets another date of birth this way.
    /// </summary>
    /// <exception cref="AppException"><c>MemberTooYoung</c>, or <c>InvalidInput</c> for a date of birth that nobody has.</exception>
    Task CreateAsync(Guid accountId, CreateMemberDTO input, CancellationToken cancelToken);

    /// <summary>One page of the members whom the reader sees and who fit the filter.</summary>
    Task<PaginationDTO<MemberCardDTO>> ListAsync(Guid readerId, QueryMemberDTO query, CancellationToken cancelToken);

    /// <exception cref="AppException"><c>NotFound</c>, also for somebody whom the reader does not see.</exception>
    Task<MemberDTO> GetAsync(Guid memberId, Guid readerId, CancellationToken cancelToken);

    Task<OwnMemberDTO> GetOwnAsync(Guid memberId, CancellationToken cancelToken);

    /// <summary>Changes the texts, the country and the facts. A fact whose part is switched off keeps its stored value.</summary>
    /// <exception cref="AppException"><c>ProfileChanged</c>: a moderator cleared the texts after the page was loaded.</exception>
    Task<OwnMemberDTO> UpdateOwnAsync(Guid memberId, UpdateMemberDTO input, CancellationToken cancelToken);
}
