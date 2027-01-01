using LetsDate.Common.Models.DTOs;

namespace LetsDate.Services.Safety.Models.Reports.DTOs;

/// <summary>Which page of the reports. The oldest comes first.</summary>
public class QueryReportDTO : QueryPageDTO
{
    /// <summary>Default: <c>Open</c>.</summary>
    public ReportState State { get; set; }
}
