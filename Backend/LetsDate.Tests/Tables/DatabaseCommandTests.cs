using LetsDate.Common.Settings;
using LetsDate.Database;
using LetsDate.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;

namespace LetsDate.Tests.Tables;

/// <summary>The commands that fill and copy a database reach every table on every engine.</summary>
[TestFixtureSource(typeof(TestEngines), nameof(TestEngines.All))]
[Parallelizable(ParallelScope.Self)]
public sealed class DatabaseCommandTests(InternalDbType type)
{
    private const int Count = 200;

    [Test]
    public async Task Random_rows_fill_every_table()
    {
        await using var database = new TestEngineDatabase(type);
        await database.MigrateAsync();
        await using var db = database.Open();
        await db.Populate(Count, 50, NullLogger.Instance);
        var counts = (await readAsync(db)).ToDictionary(t => t.Key, t => t.Value.Length);
        Assert.That(counts.Remove("Questions", out var questions) && counts.Remove("Interests", out var interests)
            && questions == Count + ShippedProfileCatalog.Questions.Length && interests == Count + ShippedProfileCatalog.Interests.Length);
        Assert.That(counts.Values, Has.All.EqualTo(Count));
    }

    [Test]
    public async Task A_copy_of_an_SQLite_database_has_every_row()
    {
        await using var source = new TestEngineDatabase(InternalDbType.Sqlite);
        await using var target = new TestEngineDatabase(type);
        await source.MigrateAsync();
        await target.MigrateAsync();
        await using var from = source.Open();
        await from.Populate(Count, 50, NullLogger.Instance);
        using var folder = new TempFolder();
        var (exitCode, output) = await TestProgram.RunAsync(folder.Path, [typeof(Program).Assembly.Location, "database", "copy", "--accept-data-loss",
            "--from-db-type", $"{InternalDbType.Sqlite}", "--from-db-connection-string", source.Connection.ConnectionString,
            "--to-db-type", $"{type}", "--to-db-connection-string", target.Connection.ConnectionString]);
        Assert.That(exitCode, Is.Zero, output);
        await using var to = target.Open();
        var (expected, actual) = (await readAsync(from), await readAsync(to));
        Assert.Multiple(() =>
        {
            foreach (var (table, rows) in expected)
                Assert.That(actual[table], Is.EquivalentTo(rows), table);
        });
    }

    // Every table with its rows as texts.
    private static async Task<Dictionary<string, string[]>> readAsync(AppDb db)
    {
        var tables = new Dictionary<string, string[]>();
        foreach (var table in db.Model.GetEntityTypes())
        {
            var set = (IQueryable<object>)typeof(DbContext).GetMethod(nameof(DbContext.Set), [])!.MakeGenericMethod(table.ClrType).Invoke(db, null)!;
            var rows = await set.AsNoTracking().ToArrayAsync();
            tables[table.GetTableName()!] = [.. rows.Select(row => string.Join('|', table.GetProperties().Select(p => textOf(p.PropertyInfo!.GetValue(row)))))];
        }
        return tables;

        static string textOf(object? value) => value is DateTime time ? time.ToString("O") : $"{value}";
    }
}
