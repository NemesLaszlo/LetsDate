using System.Reflection;
using LetsDate.Common.Settings;
using LetsDate.Services.App.Models.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace LetsDate.Services.App.Controllers;

/// <summary>What the frontend asks before anybody has logged in.</summary>
[ApiController]
[Route("api/app")]
public class AppController(IOptionsMonitor<ChatSettings> chat, IOptionsMonitor<PhotoSettings> photos, IOptionsMonitor<DemoDataSettings> demoData)
    : ControllerBase
{
    // "2.0.0+<commit>" as the build writes it.
    private static readonly string version = typeof(AppController).Assembly
        .GetCustomAttribute<AssemblyInformationalVersionAttribute>()!.InformationalVersion.Split('+')[0];

    /// <summary>The name and the version of the application, and what the server allows.</summary>
    [HttpGet, AllowAnonymous]
    public AppInfoDTO GetInfo() => new()
    {
        Name = ApplicationInfo.Name,
        Logo = ApplicationInfo.LogoUrl,
        Links = new() { Privacy = ApplicationInfo.PrivacyUrl, Terms = ApplicationInfo.TermsUrl, Contact = ApplicationInfo.ContactUrl },
        Version = version,
        Demo = demoData.CurrentValue.Enabled,
        Chat = new() { Transports = chat.CurrentValue.Transports.GetEnabled(), WhoMayWrite = chat.CurrentValue.WhoMayWrite },
        Photos = new()
        {
            MaxUploadBytes = photos.CurrentValue.GetMaxUploadBytes(),
            MaxPhotos = photos.CurrentValue.MaxPhotosPerMember,
            RequireApproval = photos.CurrentValue.RequireApproval
        }
    };
}
