using System.ComponentModel.DataAnnotations;

namespace LetsDate.Services.Members.Models.Photos.DTOs;

/// <summary>The new order of one's own photos.</summary>
public class OrderPhotosDTO
{
    /// <summary>The ids of all photos, also of those that wait or were rejected. The first approved one becomes the main photo.</summary>
    [Required]
    public required IReadOnlyList<Guid> PhotoIds { get; init; }
}
