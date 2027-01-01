using LetsDate.Common.Services.Accounts;
using LetsDate.Database;
using LetsDate.Services.Members.Models.Members;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;

namespace LetsDate.Tests.Infrastructure;

// The names of tables and columns cannot be parameters. All of them are written here; every value is a parameter.
#pragma warning disable EF1002

/// <summary>
/// A stand-in for the accounts on every engine, in a table of its own. No member can be stored whose account is not there, as with a foreign
/// key.
/// </summary>
internal sealed class TestAccounts(AppDb db) : IAccountQuery
{
    private const string Table = "TestAccounts";

    public IQueryable<AccountInfo> Accounts => db.Database.SqlQueryRaw<AccountInfo>($"SELECT * FROM {quote(db, Table)}");

    public static void Add(IServiceCollection services) => services.AddScoped<IAccountQuery, TestAccounts>();

    /// <summary>Creates the table, with an account for each member who is there already.</summary>
    public static async Task CreateTableAsync(AppDb db)
    {
        var types = db.GetService<IRelationalTypeMappingSource>();
        var id = types.GetMapping(typeof(Guid)).StoreType + (db is MySqlDb ? " COLLATE ascii_general_ci" : "");
        // The search compares character by character, as the column of the real accounts has to.
        var exact = db.GetService<IDesignTimeModel>().Model.FindEntityType(typeof(Member))!.FindProperty(nameof(Member.SearchName))!.GetCollation();
        var collate = exact == null ? "" : $"COLLATE {(db is PostgresDb ? quote(db, exact) : exact)}";
        var (text, flag) = (types.GetMapping(typeof(string)).StoreType, types.GetMapping(typeof(bool)).StoreType);
        await db.Database.ExecuteSqlRawAsync($"""
            CREATE TABLE {quote(db, Table)} ({quote(db, "Id")} {id} NOT NULL PRIMARY KEY, {quote(db, "UserName")} {text} NOT NULL,
            {quote(db, "SearchName")} {text} {collate} NOT NULL,
            {quote(db, "Disabled")} {flag} NOT NULL, {quote(db, "HasPermissions")} {flag} NOT NULL)
            """);
        await db.Database.ExecuteSqlRawAsync($"""
            INSERT INTO {quote(db, Table)} ({columns(db)}) SELECT {quote(db, "Id")}, {quote(db, "KnownAs")}, {quote(db, "SearchName")}, {"{0}"}, {"{0}"} FROM {quote(db, "Members")}
            """, false);
        // SQLite adds no foreign key to a table that is there.
        await db.Database.ExecuteSqlRawAsync(db is SqliteDb
            ? $"""
                CREATE TRIGGER Members_Id BEFORE INSERT ON Members WHEN NOT EXISTS (SELECT 1 FROM {Table} WHERE Id = NEW.Id)
                BEGIN SELECT RAISE(ABORT, 'FOREIGN KEY constraint failed'); END
                """
            : $"""
                ALTER TABLE {quote(db, "Members")} ADD CONSTRAINT {quote(db, $"FK_Members_{Table}")}
                FOREIGN KEY ({quote(db, "Id")}) REFERENCES {quote(db, Table)} ({quote(db, "Id")})
                """);
    }

    public static Task AddAsync(AppDb db, AccountInfo account) => db.Database.ExecuteSqlRawAsync(
        $"INSERT INTO {quote(db, Table)} ({columns(db)}) VALUES ({{0}}, {{1}}, {{2}}, {{3}}, {{4}})", account.Id, account.UserName, account.SearchName,
        account.Disabled, account.HasPermissions);

    /// <summary>Deletes an account whose member is gone already.</summary>
    public static Task DeleteAsync(AppDb db, Guid id) =>
        db.Database.ExecuteSqlRawAsync($"DELETE FROM {quote(db, Table)} WHERE {quote(db, "Id")} = {{0}}", id);

    /// <param name="db">The database.</param>
    /// <param name="ids">A query for the ids, without parameters.</param>
    public static Task DisableAsync(AppDb db, IQueryable<Guid> ids) =>
        db.Database.ExecuteSqlRawAsync($"UPDATE {quote(db, Table)} SET {quote(db, "Disabled")} = {{0}} WHERE {quote(db, "Id")} IN ({ids.ToQueryString()})", true);

    private static string columns(AppDb db) => string.Join(", ", new[] { "Id", "UserName", "SearchName", "Disabled", "HasPermissions" }.Select(c => quote(db, c)));

    private static string quote(AppDb db, string name) => db.GetService<ISqlGenerationHelper>().DelimitIdentifier(name);
}
