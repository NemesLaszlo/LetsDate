using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using LetsDate.Common.Authorization;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Tests.Infrastructure;

namespace LetsDate.Tests.Api;

/// <summary>Who may call what, for every line of <see cref="EndpointTable"/>.</summary>
[Parallelizable(ParallelScope.All)]
public sealed class EndpointTests
{
    private const string AnyId = EndpointTable.AnyId;
    private const string LongerThanAnyText = "{long}";

    private readonly TestApp _app = new()
    {
        AddServices = services =>
        {
            TestLogin.Add(services);
            TestAccounts.Add(services);
        }
    };

    private Guid _member;
    private Guid _suspended;
    private Guid _withoutProfile;

    [OneTimeSetUp]
    public async Task AddPeople()
    {
        await _app.CreateAccountsAsync();
        _member = await _app.AddPersonAsync("ada");
        _suspended = await _app.AddPersonAsync("ben", MemberState.Suspended);
        _withoutProfile = await _app.AddPersonAsync("cleo", state: null);
    }

    [OneTimeTearDown]
    public ValueTask Stop() => _app.DisposeAsync();

    [TestCaseSource(typeof(EndpointTable), nameof(EndpointTable.All))]
    public async Task Only_who_has_the_permission_gets_in(Endpoint endpoint)
    {
        var nobody = await sendAsync(_app.CreateClient(), endpoint);
        if (endpoint.Permission is not { } needed)
        {
            Assert.That(nobody, isIn);
            return;
        }
        Assert.That(nobody, Is.EqualTo("401 LoginRequired"));
        Assert.That(await signedInWithAsync(needed), isIn, "with the permission itself");
        Assert.That(await signedInWithAsync(Permission.SuperAdmin), isIn, "with all of them");
        if (needed == Permission.Public)
            return;
        // Written down here once more: a list that is read from the tree would be wrong together with the tree.
        Permission[] above = needed == Permission.PhotoModerator ? [Permission.Moderator] : [];
        foreach (var permission in above)
            Assert.That(await signedInWithAsync(permission), isIn, $"with {permission}, which includes it");
        var others = Enum.GetValues<Permission>().Except([needed, Permission.SuperAdmin, .. above]).ToArray();
        Assert.That(await signedInWithAsync(others), Is.EqualTo("403 Forbidden"), "with all others");

        Task<string> signedInWithAsync(params Permission[] permissions) => sendAsync(signIn(_member, permissions), endpoint);
    }

    [TestCaseSource(typeof(EndpointTable), nameof(EndpointTable.All))]
    public async Task Only_who_has_the_profile_gets_in(Endpoint endpoint)
    {
        if (endpoint.Permission is not { } needed)
            return; // nobody asks who it is
        Assert.That(await sendAsync(signIn(_withoutProfile, needed), endpoint),
            endpoint.Profile == NeededProfile.None ? isIn : Is.EqualTo("403 ProfileIncomplete"), "without a profile");
        Assert.That(await sendAsync(signIn(_suspended, needed), endpoint),
            endpoint.Profile == NeededProfile.Active ? Is.EqualTo("403 MemberSuspended") : isIn, "suspended");
    }

    [TestCase("GET", "/api/members?country=XX")]
    [TestCase("GET", "/api/members?country=0")]
    [TestCase("GET", "/api/members?gender=Any")]
    [TestCase("GET", "/api/members?minAge=17")]
    [TestCase("GET", "/api/members?maxAge=121")]
    [TestCase("GET", "/api/members?minAge=40&maxAge=30")]
    [TestCase("GET", "/api/members?interests=1&interests=2&interests=3&interests=4&interests=5&interests=6")]
    [TestCase("GET", "/api/members?orderBy=Likes")]
    [TestCase("GET", "/api/members?count=51")]
    [TestCase("GET", "/api/members?offset=-1")]
    [TestCase("PUT", "/api/members/me", """{"revision":0,"knownAs":" ","city":"Budapest","country":"HU","aboutMe":"","facts":{}}""")]
    [TestCase("PUT", "/api/members/me", """{"revision":0,"knownAs":"Ada\nAda","city":"Budapest","country":"HU","aboutMe":"","facts":{}}""")]
    [TestCase("PUT", "/api/members/me", """{"revision":0,"knownAs":"Ada","city":"","country":"HU","aboutMe":"","facts":{}}""")]
    [TestCase("PUT", "/api/members/me", """{"revision":0,"knownAs":"Ada","city":"Budapest","country":"Any","aboutMe":"","facts":{}}""")]
    [TestCase("PUT", "/api/members/me", """{"revision":0,"knownAs":"Ada","city":"Budapest","country":"HU","aboutMe":"","facts":null}""")]
    [TestCase("PUT", "/api/members/me", """{"revision":0,"knownAs":"Ada","city":"Budapest","country":"HU","aboutMe":"","facts":{"heightCm":119}}""")]
    [TestCase("PUT", "/api/members/me", """{"revision":0,"knownAs":"Ada","city":"Budapest","country":"HU","aboutMe":"","facts":{"languages":["hu","en","de","fr","it","es"]}}""")]
    [TestCase("PUT", "/api/members/me", """{"revision":0,"knownAs":"Ada","city":"Budapest","country":"HU","aboutMe":"","facts":{"languages":["xx"]}}""")]
    [TestCase("PUT", "/api/members/me", """{"revision":0,"knownAs":"Ada","city":"Budapest","country":"HU","aboutMe":"{long}","facts":{}}""")]
    [TestCase("PUT", "/api/members/me/answers", $$"""{"revision":0,"answers":[{"questionId":"{{AnyId}}","answer":""}]}""")]
    [TestCase("PUT", "/api/members/me/answers", """{"revision":0,"answers":null}""")]
    [TestCase("PUT", "/api/members/me/interests", $$"""{"interestIds":["{{AnyId}}","{{AnyId}}","{{AnyId}}","{{AnyId}}","{{AnyId}}","{{AnyId}}"]}""")]
    [TestCase("POST", "/api/admin/questions", """{"text":"","enabled":true}""")]
    [TestCase("POST", "/api/admin/questions", """{"text":"What makes you laugh?"}""")]
    [TestCase("POST", "/api/admin/interests", """{"name":"{long}","enabled":true}""")]
    [TestCase("GET", "/api/discover?count=11")]
    [TestCase("POST", "/api/likes", "{}")]
    [TestCase("GET", "/api/likes?list=Passed")]
    [TestCase("PUT", "/api/photos/order", """{"photoIds":null}""")]
    [TestCase("GET", "/api/photos/{id}/huge")]
    [TestCase("POST", "/api/moderation/photos/{id}/reject", """{"reason":" "}""")]
    [TestCase("POST", "/api/reports", """{"kind":"Member","reason":"Spam"}""")]
    [TestCase("POST", "/api/reports", $$"""{"kind":"Member","photoId":"{{AnyId}}","reason":"Spam"}""")]
    [TestCase("POST", "/api/reports", $$"""{"kind":"Photo","memberId":"{{AnyId}}","photoId":"{{AnyId}}","reason":"Spam"}""")]
    [TestCase("POST", "/api/moderation/reports/{id}/close", """{"resolution":"None"}""")]
    [TestCase("POST", "/api/moderation/reports/{id}/close", """{"resolution":"AccountDeleted"}""")]
    [TestCase("POST", "/api/moderation/reports/{id}/close", """{"resolution":"PhotoRemoved"}""")]
    [TestCase("POST", "/api/moderation/reports/{id}/close", """{"resolution":"MemberSuspended","reason":" "}""")]
    [TestCase("PUT", "/api/moderation/members/{id}/suspended", """{"suspended":true}""")]
    [TestCase("GET", "/api/conversations/{id}/messages?limit=101")]
    [TestCase("GET", "/api/conversations/{id}/messages?afterSeq=1&beforeSeq=5")]
    [TestCase("POST", "/api/conversations/{id}/messages", $$"""{"clientMessageId":"{{AnyId}}","text":" "}""")]
    [TestCase("POST", "/api/conversations/{id}/messages", $$"""{"clientMessageId":"{{AnyId}}","text":"\u0000"}""")]
    [TestCase("POST", "/api/conversations/{id}/messages", $$"""{"clientMessageId":"{{AnyId}}","text":"{long}"}""")]
    [TestCase("POST", "/api/conversations/{id}/messages", """{"text":"Hello"}""")]
    public async Task What_the_description_does_not_allow_is_refused(string method, string path, string? body = null) =>
        Assert.That(await sendAsync(signIn(_member, Permission.SuperAdmin),
            new(method, path, null, NeededProfile.None, "", Body: body?.Replace(LongerThanAnyText, new string('x', 2001)))), Is.EqualTo("400 InvalidInput"));

    [TestCase("/api/photos")]
    [TestCase($"/api/conversations/{AnyId}/pictures", "clientMessageId")]
    public async Task A_picture_without_a_file_is_refused(string path, string field = "file")
    {
        using var form = new MultipartFormDataContent { { new StringContent(AnyId), field } };
        Assert.That(await readAsync(await signIn(_member).PostAsync(path, form)), Is.EqualTo("400 InvalidInput"));
    }

    [Test]
    public async Task A_picture_for_the_chat_needs_its_id()
    {
        using var form = new MultipartFormDataContent { { fileOf("a picture"), "file", "me.png" } };
        Assert.That(await readAsync(await signIn(_member).PostAsync($"/api/conversations/{AnyId}/pictures", form)), Is.EqualTo("400 InvalidInput"));
    }

    [Test]
    public async Task An_endpoint_without_code_says_so()
    {
        var response = await signIn(_member).GetAsync("/api/blocks");
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotImplemented));
        Assert.That(await response.Content.ReadAsStringAsync(), Does.Contain("LetsDate cannot do this yet."));
    }

    private HttpClient signIn(Guid accountId, params Permission[] permissions) => TestLogin.SignIn(_app.CreateClient(), accountId, permissions);

    private static async Task<string> sendAsync(HttpClient client, Endpoint endpoint)
    {
        var path = endpoint.Path.Replace("{size}", "thumb").Replace("{id}", AnyId).Replace("{messageId}", AnyId);
        using var request = new HttpRequestMessage(new HttpMethod(endpoint.Method), path) { Content = contentOf(endpoint.Body) };
        return await readAsync(await client.SendAsync(request));
    }

    // The status, with the name of the error if there is one.
    private static async Task<string> readAsync(HttpResponseMessage response)
    {
        using (response)
        {
            if (response.IsSuccessStatusCode)
                return $"{(int)response.StatusCode}";
            using var error = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            return $"{(int)response.StatusCode} {error.RootElement.GetProperty("error").GetString()}";
        }
    }

    // The sample ids exist nowhere, so "not found" is a fine answer. "Invalid input" is not: the sample has to reach the action.
    private static NUnit.Framework.Constraints.Constraint isIn => Is.AnyOf("200", "201", "204", "404 NotFound", "501 Unexpected");

    private static HttpContent? contentOf(string? body) => body switch
    {
        null => null,
        EndpointTable.Picture => new MultipartFormDataContent { { fileOf(body), "file", "me.png" }, { new StringContent(AnyId), "clientMessageId" } },
        _ => new StringContent(body.Replace(EndpointTable.NewName, $"{Guid.NewGuid():N}"), Encoding.UTF8, "application/json")
    };

    private static ByteArrayContent fileOf(string content)
    {
        var file = new ByteArrayContent(Encoding.UTF8.GetBytes(content));
        file.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        return file;
    }
}
