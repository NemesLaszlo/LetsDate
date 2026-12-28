namespace LetsDate.Services.Chat.Models.Live.DTOs;

/// <summary>What a method of the hub answers that brings something back.</summary>
/// <typeparam name="T">What it brings.</typeparam>
public class HubAnswerDTO<T> : HubAnswerDTO where T : class
{
    /// <summary>Null after an error.</summary>
    public T? Data { get; init; }
}
