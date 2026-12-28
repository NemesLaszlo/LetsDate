using LetsDate.Common.Models;
using LetsDate.Database;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Tests.Tables;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests.Infrastructure;

/// <summary>People in a running application that uses <see cref="TestAccounts"/>.</summary>
internal static class TestMembers
{
    /// <summary>Creates the table of the accounts. Once for each application, before the first person.</summary>
    public static async Task CreateAccountsAsync(this TestApp app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        await TestAccounts.CreateTableAsync(scope.ServiceProvider.GetRequiredService<AppDb>());
    }

    /// <summary>Adds somebody.</summary>
    /// <param name="app">The application.</param>
    /// <param name="name">The user name. The display name is another one.</param>
    /// <param name="state">Null: only an account, without a profile.</param>
    /// <param name="disabled">An administrator has disabled the account.</param>
    /// <returns>The id of both.</returns>
    public static async Task<Guid> AddPersonAsync(this TestApp app, string name, MemberState? state = MemberState.Active, bool disabled = false)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDb>();
        var id = Guid.CreateVersion7();
        await TestAccounts.AddAsync(db,
            new() { Id = id, UserName = name, SearchName = Texts.ForSearch(name), Disabled = disabled, HasPermissions = false });
        if (state is { } own)
        {
            var member = TestRows.Member(id);
            member.State = own;
            db.Add(member);
            await db.SaveChangesAsync();
        }
        return id;
    }
}
