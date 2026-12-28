using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using LetsDate.Common;
using LetsDate.Services.Chat.Hubs;
using LetsDate.Tests.Infrastructure;

namespace LetsDate.Tests.Api;

[Parallelizable(ParallelScope.All)]
public sealed class OpenApiTests
{
    private static readonly JsonSerializerOptions format = new() { WriteIndented = true, NewLine = "\n" };

    private JsonNode _document = null!;

    [OneTimeSetUp]
    public async Task Read()
    {
        await using var app = new TestApp { Environment = "Development" };
        _document = JsonNode.Parse(await app.CreateClient().GetStringAsync("/openapi/v1.json"))!;
        _document.AsObject().Remove("servers"); // the address of this test
        joinLines(_document);
    }

    // A sentence goes on in the next line of a comment, and that line ends as the computer of the build does it.
    private static void joinLines(JsonNode? node)
    {
        if (node is JsonArray list)
            foreach (var entry in list)
                joinLines(entry);
        else if (node is JsonObject item)
            foreach (var (name, value) in item.ToArray())
                if (name is "summary" or "description" && value is JsonValue text)
                    item[name] = ((string)text!).ReplaceLineEndings(" ");
                else
                    joinLines(value);
    }

    /// <summary>The frontend makes its client from the file, so a change of the API has to be a change of the file.</summary>
    [Test]
    public async Task The_file_describes_the_API()
    {
        var current = _document.ToJsonString(format) + "\n";
        var file = Path.Combine(TestFolders.Backend, "openapi.json");
        if (Environment.GetEnvironmentVariable("LETSDATE_WRITE_OPENAPI") == "1")
            await File.WriteAllTextAsync(file, current);
        Assert.That((await File.ReadAllTextAsync(file)).ReplaceLineEndings("\n"), Is.EqualTo(current), "see \"The API\" in Backend/CLAUDE.md");
    }

    [Test]
    public void The_API_is_the_one_in_the_table() =>
        Assert.That(operations().Select(o => (o.Name, o.Permission, o.Answer, o.Errors)), Is.EquivalentTo(EndpointTable.All
            .Select(e => (Name: $"{e.Method} {e.Path.Split('?')[0]}", Permission: e.Permission?.ToString(), e.Answer, e.Errors))));

    /// <summary>Addresses are kept in logs, and nobody should read there who likes, passed or blocked whom.</summary>
    [Test]
    public void No_address_tells_whom_somebody_chose()
    {
        var choices = operations().Where(o => o.Name.Contains("/likes") || o.Name.Contains("/passes") || o.Name.Contains("/blocks")).ToArray();
        Assert.That(choices, Has.Length.EqualTo(8));
        Assert.That(choices.SelectMany(o => o.Node["parameters"]?.AsArray().Select(p => (string)p!["name"]!) ?? []).Distinct(),
            Is.EquivalentTo(new[] { "list", "count", "offset" }));
    }

    [Test]
    public void Every_error_that_is_named_exists_and_every_other_one_is_named()
    {
        // These can come from every endpoint, and the last one from the registration.
        var general = new[]
        {
            ErrorCode.Unexpected, ErrorCode.InvalidInput, ErrorCode.LoginRequired, ErrorCode.Forbidden, ErrorCode.NotFound, ErrorCode.ProfileIncomplete,
            ErrorCode.MemberSuspended, ErrorCode.MemberTooYoung
        };
        var named = operations().SelectMany(o => o.Errors.Split(", ", StringSplitOptions.RemoveEmptyEntries)).Distinct();
        Assert.That(named.Union(general.Select(e => $"{e}")), Is.EquivalentTo(Enum.GetNames<ErrorCode>()));
    }

    [Test]
    public void Every_endpoint_has_a_name_of_its_own_and_a_sentence()
    {
        Assert.That(operations().Select(o => (string?)o.Node["operationId"]), Is.Unique.And.No.Null);
        Assert.That(operations().Where(o => string.IsNullOrEmpty((string?)o.Node["summary"])).Select(o => o.Name), Is.Empty);
    }

    [Test]
    public void Names_are_in_camel_case_and_numbers_are_numbers()
    {
        var names = operations().SelectMany(o => o.Node["parameters"]?.AsArray().Select(p => (string)p!["name"]!) ?? [])
            .Concat(schemas().SelectMany(s => s.Value!["properties"]?.AsObject().Select(p => p.Key) ?? [])).ToArray();
        Assert.That(names, Has.Length.GreaterThan(80));
        Assert.That(names.Where(name => !char.IsAsciiLetterLower(name[0])), Is.Empty);
        // The serializer can take numbers as text too, and the types of the frontend would then be "number or text".
        Assert.That(_document.ToJsonString(), Does.Not.Contain("""["integer","string"]""").And.Not.Contain("""["null","integer","string"]"""));
    }

    [TestCase("/api/photos", "file", "file")]
    [TestCase("/api/conversations/{id}/pictures", "clientMessageId, file, text", "clientMessageId, file")]
    public void The_form_of_a_picture_names_its_fields_as_JSON_does(string path, string fields, string required)
    {
        var form = _document["paths"]![path]!["post"]!["requestBody"]!["content"]!["multipart/form-data"]!["schema"]!;
        Assert.That(string.Join(", ", form["properties"]!.AsObject().Select(p => p.Key)), Is.EqualTo(fields));
        Assert.That(string.Join(", ", form["required"]!.AsArray().Select(name => (string)name!)), Is.EqualTo(required));
    }

    [Test]
    public void What_goes_over_the_hub_is_there_too()
    {
        Assert.That(ChatHubTypes.All, Has.Count.EqualTo(24));
        Assert.That(ChatHubTypes.All.Select(t => t.Name).Except(schemas().Select(s => s.Key)), Is.Empty);
    }

    [Test]
    public void Every_reference_leads_somewhere() => Assert.That(
        Regex.Matches(_document.ToJsonString(), "\"#/components/schemas/([^\"]+)\"").Select(m => m.Groups[1].Value).Distinct()
            .Except(schemas().Select(s => s.Key)), Is.Empty);

    private JsonObject schemas() => _document["components"]!["schemas"]!.AsObject();

    private IEnumerable<(string Name, string? Permission, string Answer, string Errors, JsonNode Node)> operations() =>
        from path in _document["paths"]!.AsObject()
        from operation in path.Value!.AsObject()
        select ($"{operation.Key.ToUpperInvariant()} {path.Key}", (string?)operation.Value!["x-permission"], answerOf(operation.Value),
            ((string?)operation.Value["description"])?.Split("Errors: ")[1].TrimEnd('.') ?? "", operation.Value);

    private static string answerOf(JsonNode operation) => string.Join(", ", operation["responses"]!.AsObject().Where(r => r.Key != "default")
        .Select(r => r.Value!["content"] is JsonObject content ? $"{r.Key} {string.Join('|', content.Select(contentOf))}" : r.Key));

    private static string contentOf(KeyValuePair<string, JsonNode?> content) =>
        content.Key != "application/json" ? content.Key
        : content.Value!["schema"]!["$ref"] is { } reference ? ((string)reference!).Split('/')[^1]
        : $"{((string)content.Value["schema"]!["items"]!["$ref"]!).Split('/')[^1]}[]";
}
