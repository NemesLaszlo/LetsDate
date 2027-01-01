using System.ComponentModel.DataAnnotations;
using CommonLibraries.Core.Pagination;
using LetsDate.Common.Settings;

namespace LetsDate.Common.Models.DTOs;

/// <summary>Which page of a list to return. Nobody can ask for a whole table.</summary>
public class QueryPageDTO : IPaginationInput
{
    /// <summary>The size of a page, from 1 to 50. Default: 20.</summary>
    [Range(1, PageLimits.MaxCount)]
    public int? Count { get; set => field = value ?? PageLimits.DefaultCount; } = PageLimits.DefaultCount; // "?count=" arrives as null, which would mean all

    /// <summary>How many items to skip. Default: 0.</summary>
    [Range(0, int.MaxValue)]
    public int? Offset { get; set; } = 0;
}
