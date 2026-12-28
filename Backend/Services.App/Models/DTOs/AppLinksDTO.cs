namespace LetsDate.Services.App.Models.DTOs;

/// <summary>The links at the end of each page. Null: there is no such page, and no link.</summary>
public class AppLinksDTO
{
    public required string? Privacy { get; init; }

    public required string? Terms { get; init; }

    public required string? Contact { get; init; }
}
