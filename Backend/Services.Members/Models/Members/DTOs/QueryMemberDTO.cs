using System.ComponentModel.DataAnnotations;
using CommonLibraries.Core.Pagination;
using LetsDate.Common.Settings;

namespace LetsDate.Services.Members.Models.Members.DTOs;

/// <summary>Which page of the members to list.</summary>
public class QueryMemberDTO : MemberFilterDTO, IPaginationInput
{
    /// <summary>Default: <c>LastActive</c>.</summary>
    public MemberOrder OrderBy { get; set; }

    /// <summary>The size of a page, from 1 to 50. Default: 12.</summary>
    [Range(1, PageLimits.MaxCount)]
    public int? Count { get; set => field = value ?? MemberLimits.DefaultCount; } = MemberLimits.DefaultCount; // "?count=" arrives as null, which would mean all

    /// <summary>How many members to skip. Default: 0.</summary>
    [Range(0, int.MaxValue)]
    public int? Offset { get; set; } = 0;
}
