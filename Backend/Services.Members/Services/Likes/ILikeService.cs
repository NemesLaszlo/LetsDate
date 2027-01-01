using CommonLibraries;
using LetsDate.Services.Members.Models.Likes.DTOs;

namespace LetsDate.Services.Members.Services.Likes;

/// <summary>Who likes whom.</summary>
public interface ILikeService
{
    /// <summary>One page of a list of likes, the newest one first. When two like each other, that is the time of the second like.</summary>
    Task<PaginationDTO<LikedMemberDTO>> ListAsync(Guid readerId, QueryLikeDTO query, CancellationToken cancelToken);

    /// <summary>
    /// Likes a member, and deletes a pass of them. When this makes it mutual, the other one is told. Nothing changes when the reader likes
    /// them already.
    /// </summary>
    /// <exception cref="AppException">
    /// <c>NotFound</c>, also for somebody whom the reader does not see. <c>InvalidInput</c> for oneself.
    /// </exception>
    Task<LikeDTO> LikeAsync(Guid readerId, Guid memberId, CancellationToken cancelToken);

    /// <summary>Takes a like back. Nothing changes when there is none.</summary>
    Task RemoveAsync(Guid readerId, Guid memberId, CancellationToken cancelToken);
}
