using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests.Infrastructure;

/// <summary>The whole application in this process, with its shipped settings and a data folder of its own.</summary>
public sealed class TestApp : WebApplicationFactory<Program>
{
    private readonly TempFolder? _ownFolder;
    private readonly string _dataFolder;
    private readonly (string Name, string Value)[] _settings;

    public TestApp(params (string Name, string Value)[] settings) : this(null, settings)
    {
    }

    public TestApp(string? dataFolder, params (string Name, string Value)[] settings)
    {
        _ownFolder = dataFolder == null ? new TempFolder() : null;
        _dataFolder = dataFolder ?? _ownFolder!.Path;
        _settings = settings;
    }

    public string Environment { get; init; } = "Production";

    public Action<IServiceCollection> AddServices { get; init; } = _ => { };

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment(Environment);
        // These reach Program.cs as arguments, so they are there from its first line on.
        builder.UseSetting("DataFolder", _dataFolder);
        foreach (var (name, value) in _settings)
            builder.UseSetting(name, value);
        builder.ConfigureServices(AddServices);
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        _ownFolder?.Dispose();
    }
}
