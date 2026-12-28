namespace LetsDate.Services.Members.Models.Discover.DTOs;

/// <summary>Whom to pass, or whose pass to take back.</summary>
/// <remarks>In the body and not in the address: addresses are kept in logs, and nobody should read there who was passed.</remarks>
public class PassMemberDTO
{
    public required Guid MemberId { get; init; }
}
