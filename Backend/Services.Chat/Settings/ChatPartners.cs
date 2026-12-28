namespace LetsDate.Services.Chat.Settings;

/// <summary>Who may write to whom.</summary>
public enum ChatPartners
{
    /// <summary>A member can write to every member whom they can see.</summary>
    Everybody,

    /// <summary>Only two members who like each other can write.</summary>
    MutualLikes
}
