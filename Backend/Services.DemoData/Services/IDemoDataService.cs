namespace LetsDate.Services.DemoData.Services;

/// <summary>Fills the application with invented people, their profiles, conversations and reports.</summary>
public interface IDemoDataService
{
    /// <summary>Makes what is missing. A second start, a second server and a start that died half way do no harm.</summary>
    Task CreateAsync();
}
