using System.Reflection;
using LetsDate.Services.App.Models.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.App.Controllers;

/// <summary>What the frontend asks before anybody has logged in.</summary>
[ApiController]
[Route("api/app")]
public class AppController : ControllerBase
{
    // "2.0.0+<commit>" as the build writes it.
    private static readonly string version = typeof(AppController).Assembly
        .GetCustomAttribute<AssemblyInformationalVersionAttribute>()!.InformationalVersion.Split('+')[0];

    /// <summary>The version of the server. A page that was loaded from an older one can then ask for a reload.</summary>
    [HttpGet, AllowAnonymous]
    public AppInfoDTO GetInfo() => new() { Version = version };
}
