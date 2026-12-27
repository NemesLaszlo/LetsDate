namespace LetsDate;

/// <summary>Says why the application did not start, in one line. The stack trace is in the log at the level Debug.</summary>
internal static class StartFailure
{
    /// <param name="step">What the application was doing, such as <c>database</c>.</param>
    /// <param name="exception">What went wrong.</param>
    public static string Describe(string step, Exception exception)
    {
        // The outer message often only says that something failed, and the inner one why.
        var messages = new List<string>();
        for (var ex = exception; ex != null; ex = ex.InnerException)
        {
            var message = string.Join(' ', ex.Message.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
            if (!messages.Any(m => m.Contains(message, StringComparison.Ordinal)))
                messages.Add(message);
        }
        return $"The application cannot start ({step}): {string.Join(" ", messages)}";
    }
}
