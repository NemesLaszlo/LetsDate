using System.Security.Cryptography;
using System.Text;
using CommonLibraries;
using LetsDate.Common.Models;
using LetsDate.Services.Members.Settings;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace LetsDate.Services.Members.Models.Profile;

/// <summary>
/// Something that members can say they like, such as hiking. It is never deleted, only switched off, because profiles point to it. Pages
/// show the interests by name.
/// </summary>
public class Interest : DbModel<Interest>
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required string Name { get; set; }

    /// <summary>What <see cref="KeyOf"/> makes of the name. It is unique.</summary>
    public required string NameKey { get; set; }

    /// <summary>Whether it can be picked. Profiles that have it already keep it.</summary>
    public required bool Enabled { get; set; }

    /// <summary>
    /// The same text for "Chess" and "chess ", and another one for each other name: the SHA-256 of the trimmed name in lower case, in hex.
    /// The engines do not agree on this: MySQL and SQL Server take "Chess" for "chess", and MySQL also "Pate" for "Pâté".
    /// </summary>
    public static string KeyOf(string name) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(Texts.ForSearch(name))));

    protected override void OnModelCreating(EntityTypeBuilder<Interest> builder)
    {
        builder.Property(i => i.Id).ValueGeneratedNever();
        builder.Property(i => i.Name).HasMaxLength(ProfileLimits.InterestLength);
        builder.Property(i => i.NameKey).HasMaxLength(2 * SHA256.HashSizeInBytes);
        builder.HasIndex(i => i.NameKey).IsUnique();
    }
}
