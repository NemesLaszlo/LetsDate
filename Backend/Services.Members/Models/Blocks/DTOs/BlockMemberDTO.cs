namespace LetsDate.Services.Members.Models.Blocks.DTOs;

/// <summary>Whom to block, or whose block to take back.</summary>
/// <remarks>In the body and not in the address: addresses are kept in logs, and nobody should read there who blocked whom.</remarks>
public class BlockMemberDTO
{
    public required Guid MemberId { get; init; }
}
