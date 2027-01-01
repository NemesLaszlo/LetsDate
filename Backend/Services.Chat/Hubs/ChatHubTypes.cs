using System.Reflection;

namespace LetsDate.Services.Chat.Hubs;

/// <summary>
/// What goes over the hub, for the description of the API: what its methods take, what they bring back, and what the server sends. Each answer
/// has the form of <see cref="Models.Live.DTOs.HubAnswerDTO"/> around what it brings.
/// </summary>
public static class ChatHubTypes
{
    public static IReadOnlyList<Type> All { get; } =
    [
        .. typeof(ChatHub).GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly)
            .Where(m => m.ReturnType.IsGenericType) // the others begin and end a connection
            .SelectMany(m => m.GetParameters().Select(p => p.ParameterType).Append(contentOf(m.ReturnType.GetGenericArguments()[0])))
            .Concat(typeof(IChatClient).GetMethods().SelectMany(m => m.GetParameters()).Select(p => p.ParameterType))
            .Distinct()
    ];

    private static Type contentOf(Type answer) => answer.IsGenericType ? answer.GetGenericArguments()[0] : answer;
}
