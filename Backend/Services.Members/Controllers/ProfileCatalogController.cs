using LetsDate.Common.Authorization;
using LetsDate.Services.Members.Models.Profile.DTOs;
using LetsDate.Services.Members.Services.Profile;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LetsDate.Services.Members.Controllers;

/// <summary>What members can choose for their profile.</summary>
[ApiController]
[Route("api/profile-catalog")]
[Authorize(nameof(Permission.Public))]
[AllowIncompleteProfile]
public class ProfileCatalogController(IProfileCatalogService catalog) : ControllerBase
{
    /// <summary>The questions, the interests and the optional parts that are switched on.</summary>
    [HttpGet]
    public Task<ProfileCatalogDTO> Get(CancellationToken cancelToken) => catalog.GetAsync(cancelToken);
}
