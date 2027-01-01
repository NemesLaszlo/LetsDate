using CommonLibraries;
using LetsDate.Services.Members.Models.Profile.DTOs;

namespace LetsDate.Services.Members.Services.Profile;

/// <summary>The questions, interests and optional parts that members choose from, and the work of those who edit them.</summary>
public interface IProfileCatalogService
{
    /// <summary>Everything that is switched on.</summary>
    Task<ProfileCatalogDTO> GetAsync(CancellationToken cancelToken);

    /// <summary>All questions, in the order in which they were added.</summary>
    Task<AdminQuestionDTO[]> ListQuestionsAsync(CancellationToken cancelToken);

    Task<AdminQuestionDTO> CreateQuestionAsync(SaveQuestionDTO input, CancellationToken cancelToken);

    /// <exception cref="AppException"><c>NotFound</c>.</exception>
    Task<AdminQuestionDTO> UpdateQuestionAsync(Guid id, SaveQuestionDTO input, CancellationToken cancelToken);

    /// <summary>All interests, in the order of the alphabet.</summary>
    Task<AdminInterestDTO[]> ListInterestsAsync(CancellationToken cancelToken);

    /// <exception cref="AppException"><c>InvalidInput</c>: there is an interest with this name.</exception>
    Task<AdminInterestDTO> CreateInterestAsync(SaveInterestDTO input, CancellationToken cancelToken);

    /// <exception cref="AppException"><c>NotFound</c>, or <c>InvalidInput</c>: another interest has this name.</exception>
    Task<AdminInterestDTO> UpdateInterestAsync(Guid id, SaveInterestDTO input, CancellationToken cancelToken);
}
