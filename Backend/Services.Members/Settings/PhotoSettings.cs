using System.ComponentModel.DataAnnotations;
using CommonLibraries.Core.Helpers;

namespace LetsDate.Services.Members.Settings;

/// <summary>
/// The section <c>PhotoSettings</c>. Read it through <c>IOptionsMonitor</c> each time it is needed: an administrator will be able to change
/// the first two while the application runs. <see cref="MaxUploadSize"/> counts from the start on.
/// </summary>
/// <remarks>The rules are on the properties, so that every way to change a value checks the same ones.</remarks>
public class PhotoSettings
{
    public const string Section = "PhotoSettings";

    /// <summary>
    /// Whether a moderator has to approve a photo before other members see it. It counts for new photos: those that wait go on waiting.
    /// Default: true.
    /// </summary>
    public bool RequireApproval { get; set; } = true;

    /// <summary>How many photos a member can have, waiting and approved ones together, from 1 to 12. Default: 8.</summary>
    [Range(1, 12, ErrorMessage = $"{Section}:{nameof(MaxPhotosPerMember)} has to be a number from 1 to 12.")]
    public int MaxPhotosPerMember { get; set; } = 8;

    /// <summary>The largest file that is taken, as a photo or as a picture in the chat, a number with its unit. Default: <c>10mb</c>.</summary>
    [CustomValidation(typeof(PhotoSettings), nameof(CheckMaxUploadSize))]
    public string MaxUploadSize { get; set; } = "10mb";

    /// <summary><see cref="MaxUploadSize"/> in bytes.</summary>
    public long GetMaxUploadBytes() => SizeHelper.GetSize(MaxUploadSize);

    // The attribute above only finds public methods.
    public static ValidationResult? CheckMaxUploadSize(string size)
    {
        try
        {
            if (SizeHelper.GetSize(size) > 0)
                return ValidationResult.Success;
        }
        catch (FormatException)
        {
            // The sentence below says what is right.
        }
        return new($"{Section}:{nameof(MaxUploadSize)} has to be a size with its unit, such as 500kb or 10mb.", [nameof(MaxUploadSize)]);
    }
}
