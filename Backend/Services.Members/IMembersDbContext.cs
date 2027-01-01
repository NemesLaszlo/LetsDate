using CommonLibraries;
using LetsDate.Services.Members.Models.Blocks;
using LetsDate.Services.Members.Models.CleanUp;
using LetsDate.Services.Members.Models.Discover;
using LetsDate.Services.Members.Models.Likes;
using LetsDate.Services.Members.Models.Members;
using LetsDate.Services.Members.Models.Photos;
using LetsDate.Services.Members.Models.Profile;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.Members;

/// <summary>The tables of the members: their profiles and photos, and whom they like, pass and block.</summary>
public interface IMembersDbContext : IDbContext
{
    DbSet<Member> Members { get; }

    DbSet<Question> Questions { get; }

    DbSet<MemberAnswer> MemberAnswers { get; }

    DbSet<Interest> Interests { get; }

    DbSet<MemberInterest> MemberInterests { get; }

    DbSet<Photo> Photos { get; }

    DbSet<MemberLike> MemberLikes { get; }

    DbSet<MemberPass> MemberPasses { get; }

    DbSet<MemberBlock> MemberBlocks { get; }

    DbSet<FileCleanup> FileCleanups { get; }
}
