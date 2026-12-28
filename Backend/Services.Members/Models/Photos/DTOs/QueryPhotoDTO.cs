using LetsDate.Common.Models.DTOs;

namespace LetsDate.Services.Members.Models.Photos.DTOs;

/// <summary>Which photos moderators see. The oldest comes first.</summary>
public class QueryPhotoDTO : QueryPageDTO
{
    /// <summary>Default: <c>Pending</c>, those that wait.</summary>
    public PhotoState State { get; set; }
}
