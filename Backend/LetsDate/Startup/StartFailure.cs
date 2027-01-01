namespace LetsDate.Startup;

/// <summary>Says why the application did not start, in one line for each reason. The stack trace is in the log at the level Debug.</summary>
internal static class StartFailure
{
    /// <param name="app">The application, or null when it failed before there was a log.</param>
    /// <param name="exception">What went wrong.</param>
    /// <returns>The exit code of the program.</returns>
    public static async Task<int> ReportAsync(WebApplication? app, Exception exception)
    {
        var reasons = exception is SettingsException wrong ? wrong.Problems : [describe(exception)];
        if (app == null)
        {
            foreach (var reason in reasons)
                await Console.Error.WriteLineAsync($"The application cannot start: {reason}");
            return 1;
        }

        foreach (var reason in reasons)
            app.Logger.LogCritical("The application cannot start: {Reason}", reason);
        app.Logger.LogDebug(exception, "The details");
        await app.DisposeAsync(); // this writes the rest of the log
        return 1;
    }

    // The outer message often only says that something failed, and the inner one says why.
    private static string describe(Exception exception)
    {
        var messages = new List<string>();
        for (var ex = exception; ex != null; ex = ex.InnerException)
        {
            var message = string.Join(' ', ex.Message.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
            if (!messages.Any(known => known.Contains(message, StringComparison.Ordinal)))
                messages.Add(message);
        }
        return string.Join(" ", messages);
    }
}
