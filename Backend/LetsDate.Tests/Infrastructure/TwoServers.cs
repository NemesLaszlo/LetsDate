using System.Text.Json;
using System.Text.Json.Serialization;
using LetsDate.Common.Authorization;
using LetsDate.Common.Models;
using LetsDate.Common.Settings;
using LetsDate.Database;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Tests.Tables;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests.Infrastructure;

/// <summary>Two servers on one database of any engine, with a clock that both share.</summary>
internal sealed class TwoServers : IAsyncDisposable
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private readonly TestEngineDatabase _database;
    private readonly Action<IServiceCollection> _addServices;
    private readonly TestApp[] _servers;
    private int _next;

    private TwoServers(TestEngineDatabase database, Action<IServiceCollection> addServices)
    {
        _database = database;
        _addServices = addServices;
        _servers = [StartAnother(), StartAnother()];
    }

    public TestClock Clock { get; } = new(TestRows.Now);

    /// <param name="type">The engine.</param>
    /// <param name="addServices">What a test replaces on both servers.</param>
    public static async Task<TwoServers> StartAsync(InternalDbType type, Action<IServiceCollection>? addServices = null)
    {
        var database = new TestEngineDatabase(type);
        await database.MigrateAsync();
        await using (var db = database.Open())
            await TestAccounts.CreateTableAsync(db);
        return new TwoServers(database, addServices ?? (_ => { }));
    }

    /// <summary>One more server on the same database, with other settings. The caller stops it.</summary>
    public TestApp StartAnother(params (string, string)[] settings) => new([.. _database.Settings, .. settings])
    {
        AddServices = services =>
        {
            TestLogin.Add(services);
            TestAccounts.Add(services);
            services.AddSingleton<TimeProvider>(Clock);
            _addServices(services);
        }
    };

    /// <summary>Where the database of both is.</summary>
    public DatabaseConnection Connection => _database.Connection;

    /// <summary>A connection of its own to the database of both.</summary>
    public AppDb Open() => _database.Open();

    /// <summary>Adds a member with an account.</summary>
    /// <param name="member">The profile. Null: the one of <see cref="TestRows.Member"/>.</param>
    /// <param name="userName">Null: one that nobody has.</param>
    /// <param name="disabled">An administrator has disabled the account.</param>
    /// <param name="hasPermissions">The account was given something.</param>
    /// <returns>A browser where the member is signed in.</returns>
    public async Task<Browser> AddAsync(Member? member = null, string? userName = null, bool disabled = false, bool hasPermissions = false)
    {
        member ??= TestRows.Member();
        await addAccountAsync(member.Id, userName, disabled, hasPermissions);
        await _database.SaveAsync(member);
        return BrowserAt(0, member.Id);
    }

    /// <summary>Somebody with an account and without a profile.</summary>
    public async Task<Browser> AddWithoutProfileAsync(params Permission[] permissions)
    {
        var id = Guid.CreateVersion7();
        await addAccountAsync(id, null, false, permissions.Length > 0);
        return BrowserAt(1, id, permissions);
    }

    /// <param name="server">0 or 1.</param>
    /// <param name="accountId">Who is signed in.</param>
    /// <param name="permissions">What the account was given.</param>
    public Browser BrowserAt(int server, Guid accountId, params Permission[] permissions) =>
        new(accountId, TestLogin.SignIn(_servers[server].CreateClient(), accountId, permissions));

    /// <summary>Uses the services of one server, as a request does.</summary>
    public async Task UseAsync(Func<IServiceProvider, Task> work, int server = 0)
    {
        await using var scope = _servers[server].Services.CreateAsyncScope();
        await work(scope.ServiceProvider);
    }

    public async Task<Member> ReadAsync(Guid memberId)
    {
        await using var db = Open();
        return await db.Members.SingleAsync(m => m.Id == memberId);
    }

    public async ValueTask DisposeAsync()
    {
        foreach (var server in _servers)
            await server.DisposeAsync();
        await _database.DisposeAsync();
    }

    private async Task addAccountAsync(Guid id, string? userName, bool disabled, bool hasPermissions)
    {
        userName ??= $"user{Interlocked.Increment(ref _next)}";
        await using var db = Open();
        await TestAccounts.AddAsync(db,
            new() { Id = id, UserName = userName, SearchName = Texts.ForSearch(userName), Disabled = disabled, HasPermissions = hasPermissions });
    }
}
