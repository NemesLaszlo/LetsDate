namespace LetsDate.Services.Members.Models.Blocks.DTOs;

/// <summary>Somebody whom the reader has blocked. The name is there to find the right one; nothing else of the profile is.</summary>
public class BlockedMemberDTO
{
    public required Guid Id { get; init; }

    public required string KnownAs { get; init; }

    public required DateTime BlockedAt { get; init; }
}
