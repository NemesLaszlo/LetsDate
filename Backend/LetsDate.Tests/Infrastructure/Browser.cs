using System.Net.Http.Json;
using System.Text.Json;

namespace LetsDate.Tests.Infrastructure;

/// <summary>Somebody who is signed in at one of the two servers.</summary>
internal sealed record Browser(Guid Id, HttpClient Client)
{
    /// <summary>The answer of a request that has to work.</summary>
    public async Task<T> GetAsync<T>(string path) => (await Client.GetFromJsonAsync<T>(path, TwoServers.Json))!;

    /// <summary>The body as it is, with the status in front.</summary>
    public async Task<string> ReadAsync(string path)
    {
        using var response = await Client.GetAsync(path);
        return $"{(int)response.StatusCode} {await response.Content.ReadAsStringAsync()}";
    }

    /// <summary>Sends a request. The answer is the status, with the name of the error if there is one: <c>409 ProfileChanged</c>.</summary>
    public async Task<string> SendAsync(string method, string path, object? body = null)
    {
        using var request = new HttpRequestMessage(new(method), path) { Content = body == null ? null : JsonContent.Create(body, options: TwoServers.Json) };
        using var response = await Client.SendAsync(request);
        if (response.IsSuccessStatusCode)
            return $"{(int)response.StatusCode}";
        using var error = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return $"{(int)response.StatusCode} {error.RootElement.GetProperty("error").GetString()}";
    }
}
