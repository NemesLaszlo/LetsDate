using LetsDate.Common.Models.DTOs;

namespace LetsDate.Services.Members.Models.Likes.DTOs;

/// <summary>Which page of which list of likes. The newest like comes first.</summary>
public class QueryLikeDTO : QueryPageDTO
{
    /// <summary>Default: <c>Liked</c>.</summary>
    public LikeList List { get; set; }
}
