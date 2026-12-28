using CommonLibraries;
using LetsDate.Services.Safety.Models.Moderation.DTOs;

namespace LetsDate.Services.Safety.Services.Moderation;

/// <summary>The members as moderators see them. What moderators do with a member is in <c>IMemberModerationService</c>.</summary>
public interface IModerationMemberService
{
    /// <summary>One page of the members in every state, by their display name.</summary>
    Task<PaginationDTO<ModerationMemberCardDTO>> ListAsync(QueryModerationMemberDTO query, CancellationToken cancelToken);

    /// <summary>The profile, with the numbers of the reports about the member.</summary>
    /// <param name="memberId">The member.</param>
    /// <param name="readerId">The moderator. Reports that concern them are not counted.</param>
    /// <param name="cancelToken">Stops the work.</param>
    /// <exception cref="AppException"><c>NotFound</c>.</exception>
    Task<ModerationMemberDTO> GetAsync(Guid memberId, Guid readerId, CancellationToken cancelToken);
}
