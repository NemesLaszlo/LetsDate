using CommonLibraries;
using LetsDate.Services.Members.Models.Members.DTOs;
using LetsDate.Services.Members.Models.Profile.DTOs;

namespace LetsDate.Services.Members.Services.Profile;

/// <summary>What members choose for their own profile: answers to questions, and interests.</summary>
public interface IProfileChoiceService
{
    /// <summary>
    /// Replaces all answers. An answer that stays keeps the question as the member read it, also when somebody has written the question anew.
    /// </summary>
    /// <exception cref="AppException">
    /// <c>InvalidInput</c>: a question twice, or one that is not there or switched off, unless the member has answered it before.
    /// <c>ProfileChanged</c>: a moderator cleared the texts after the page was loaded.
    /// </exception>
    Task<OwnMemberDTO> SetAnswersAsync(Guid memberId, SetAnswersDTO input, CancellationToken cancelToken);

    /// <summary>Replaces all interests.</summary>
    /// <exception cref="AppException">
    /// <c>InvalidInput</c>: an interest that is not there or switched off, unless the member has it already.
    /// </exception>
    Task<OwnMemberDTO> SetInterestsAsync(Guid memberId, SetInterestsDTO input, CancellationToken cancelToken);
}
