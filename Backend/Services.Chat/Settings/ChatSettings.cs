using System.ComponentModel.DataAnnotations;

namespace LetsDate.Services.Chat.Settings;

/// <summary>
/// The section <c>ChatSettings</c>. Read it through <c>IOptionsMonitor</c> each time it is needed: an administrator will be able to change
/// the first three while the application runs. <see cref="Transports"/> counts from the start on.
/// </summary>
/// <remarks>The rules are on the properties, so that every way to change a value checks the same ones.</remarks>
public class ChatSettings
{
    public const string Section = "ChatSettings";

    /// <summary>Who may write to whom. Default: <see cref="ChatPartners.Everybody"/>.</summary>
    public ChatPartners WhoMayWrite { get; set; }

    /// <summary>How many messages a member can send in a minute, pictures included, from 1 to 600. Default: 30.</summary>
    [Range(1, 600, ErrorMessage = $"{Section}:{nameof(MessagesPerMinute)} has to be a number from 1 to 600.")]
    public int MessagesPerMinute { get; set; } = 30;

    /// <summary>How many new conversations a member can start in 24 hours, from 1 to 1000. Default: 20.</summary>
    [Range(1, 1000, ErrorMessage = $"{Section}:{nameof(NewConversationsPerDay)} has to be a number from 1 to 1000.")]
    public int NewConversationsPerDay { get; set; } = 20;

    /// <summary>How the browsers and the server talk.</summary>
    [CustomValidation(typeof(ChatSettings), nameof(CheckTransports))]
    public ChatTransportSettings Transports { get; set; } = new();

    // The attribute above only finds public methods.
    public static ValidationResult? CheckTransports(ChatTransportSettings transports) => transports.GetEnabled().Count > 0
        ? ValidationResult.Success
        : new($"{Section}:{nameof(Transports)} switches all three off, but the chat needs at least one way to the browsers.", [nameof(Transports)]);
}
