using LetsDate.Common.Authorization;

namespace LetsDate.Tests.Api;

/// <summary>One endpoint: who may call it, what it answers, and which errors it has beyond those of every endpoint.</summary>
/// <param name="Method">Such as <c>GET</c>.</param>
/// <param name="Path">Such as <c>/api/members/{id}</c>.</param>
/// <param name="Permission">Null: everybody, also without a login.</param>
/// <param name="Profile">Which profile the caller needs.</param>
/// <param name="Answer">Each status with the name of its content.</param>
/// <param name="Errors">The names of the error codes.</param>
/// <param name="Body">A sample that is valid.</param>
public record Endpoint(string Method, string Path, Permission? Permission, NeededProfile Profile, string Answer, string Errors = "", string? Body = null)
{
    public override string ToString() => $"{Method} {Path}";
}
