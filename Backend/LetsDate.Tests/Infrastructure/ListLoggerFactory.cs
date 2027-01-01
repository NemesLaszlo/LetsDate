using System.Collections.Concurrent;
using Microsoft.Extensions.Logging;

namespace LetsDate.Tests.Infrastructure;

/// <summary>Keeps the messages of the log for a test.</summary>
public sealed class ListLoggerFactory(ConcurrentQueue<string> messages) : ILoggerFactory, ILogger
{
    public ILogger CreateLogger(string categoryName) => this;

    public void AddProvider(ILoggerProvider provider)
    {
    }

    public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

    public bool IsEnabled(LogLevel logLevel) => true;

    public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter) =>
        messages.Enqueue(formatter(state, exception));

    public void Dispose()
    {
    }
}
