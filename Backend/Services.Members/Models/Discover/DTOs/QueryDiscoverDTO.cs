using System.ComponentModel.DataAnnotations;
using LetsDate.Common.Settings;
using LetsDate.Services.Members.Models.Members.DTOs;

namespace LetsDate.Services.Members.Models.Discover.DTOs;

/// <summary>Whom Discover shows next.</summary>
public class QueryDiscoverDTO : MemberFilterDTO
{
    /// <summary>How many profiles, from 1 to 10. Default: 5.</summary>
    [Range(1, MemberLimits.MaxDiscoverCount)]
    public int Count { get; set; } = MemberLimits.DefaultDiscoverCount;
}
