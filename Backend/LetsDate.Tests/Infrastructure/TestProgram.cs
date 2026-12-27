using System.Diagnostics;

namespace LetsDate.Tests.Infrastructure;

/// <summary>Runs the program as a process of its own, as people do.</summary>
public static class TestProgram
{
    private static readonly TimeSpan limit = TimeSpan.FromSeconds(60);

    /// <summary>Runs until the program ends, or until it has written a line that contains <paramref name="until"/>.</summary>
    public static async Task<(int ExitCode, string Output)> RunAsync(string folder, IEnumerable<string> arguments, string? until = null)
    {
        var start = new ProcessStartInfo("dotnet", arguments)
        {
            WorkingDirectory = folder,
            RedirectStandardOutput = true,
            RedirectStandardError = true
        };
        using var process = Process.Start(start)!;
        using var stop = new CancellationTokenSource(limit);
        try
        {
            var errors = process.StandardError.ReadToEndAsync(stop.Token);
            var output = new List<string>();
            while (await process.StandardOutput.ReadLineAsync(stop.Token) is { } line)
            {
                output.Add(line);
                if (until != null && line.Contains(until, StringComparison.Ordinal))
                    return (0, string.Join('\n', output));
            }
            await process.WaitForExitAsync(stop.Token);
            return (process.ExitCode, string.Join('\n', [.. output, await errors]));
        }
        finally
        {
            if (!process.HasExited)
            {
                process.Kill(entireProcessTree: true);
                await process.WaitForExitAsync(CancellationToken.None);
            }
        }
    }
}
