using Microsoft.Extensions.Options;

namespace LetsDate.Tests.Infrastructure;

/// <summary>Settings for a service that a test creates itself. They never change.</summary>
internal sealed class TestSettings<T>(T value) : IOptionsMonitor<T>
{
    public T CurrentValue => value;

    public T Get(string? name) => value;

    public IDisposable? OnChange(Action<T, string?> listener) => null;
}
