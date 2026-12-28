namespace LetsDate.Services.DemoData.Settings;

/// <summary>The section <c>DemoData</c>.</summary>
public class DemoDataSettings
{
    public const string Section = "DemoData";

    /// <summary>
    /// Fills the application with invented people at the start. Only in the environments Development and Demo, because everybody can read
    /// their password. Default: false.
    /// </summary>
    public bool Enabled { get; set; }
}
