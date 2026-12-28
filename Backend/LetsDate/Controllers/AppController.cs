using LetsDate.Common.Settings;
using LetsDate.Models.DTOs;
using LetsDate.Services.App.Services.App;
using LetsDate.Services.Chat.Settings;
using LetsDate.Services.DemoData.Settings;
using LetsDate.Services.Members.Settings;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace LetsDate.Controllers;

/// <summary>What the frontend asks before anybody has logged in.</summary>
[ApiController]
[Route("api/app")]
public class AppController(IAppService app, IOptionsMonitor<ChatSettings> chat, IOptionsMonitor<PhotoSettings> photos,
    IOptionsMonitor<DemoDataSettings> demoData) : ControllerBase
{
    /// <summary>The name and the version of the application, and what the server allows.</summary>
    [HttpGet, AllowAnonymous]
    public AppInfoDTO GetInfo() => new()
    {
        Name = ApplicationInfo.Name,
        Logo = ApplicationInfo.LogoUrl,
        Links = new() { Privacy = ApplicationInfo.PrivacyUrl, Terms = ApplicationInfo.TermsUrl, Contact = ApplicationInfo.ContactUrl },
        Version = app.Version,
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
