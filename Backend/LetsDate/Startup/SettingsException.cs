namespace LetsDate.Startup;

/// <summary>The settings are wrong, so the application does not start.</summary>
/// <param name="problems">One sentence for each problem, without secrets.</param>
internal sealed class SettingsException(IReadOnlyList<string> problems) : Exception(string.Join(" ", problems))
{
    public IReadOnlyList<string> Problems => problems;
}
