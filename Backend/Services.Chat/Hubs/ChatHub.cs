using System.ComponentModel.DataAnnotations;
using CommonLibraries;
using LetsDate.Common;
using LetsDate.Common.Authorization;
using LetsDate.Services.Chat.Models.Live.DTOs;
using LetsDate.Services.Chat.Models.Messages.DTOs;
using LetsDate.Services.Members.Services.Members;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace LetsDate.Services.Chat.Hubs;

/// <summary>
/// The connection of an open page. Everything here also has an endpoint, for browsers that cannot hold a connection, except typing and who is
/// online.
/// </summary>
/// <remarks>
/// Each method takes one object, so that a field can be added without breaking a page that was loaded before. Each answers with a
/// <see cref="HubAnswerDTO"/>, because an exception reaches a browser without its code. An error that nobody expected does so on purpose: the
/// browser then knows as little as after a lost connection, and sends again.
/// </remarks>
[Authorize(nameof(Permission.Public))]
public class ChatHub(ICurrentMember members, IMemberActivity activity) : Hub<IChatClient>
{
    public const string Path = "/hubs/chat";

    /// <summary>Sends a text. When it is sent again with the same <c>clientMessageId</c>, the answer has the message that is there already.</summary>
    /// <remarks>Errors: NotFound, ConversationClosed, ChatNotAllowed, RateLimited, DailyLimitReached.</remarks>
    public Task<HubAnswerDTO<MessageAckDTO>> SendMessage(HubSendMessageDTO message) =>
        answerAsync<MessageAckDTO>(message, () => throw Errors.NotBuiltYet());

    /// <summary>Messages of a conversation: those after a number, those before one, or the newest.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    public Task<HubAnswerDTO<MessagesPageDTO>> GetMessages(HubQueryMessageDTO query) =>
        answerAsync<MessagesPageDTO>(query, () => throw Errors.NotBuiltYet());

    /// <summary>What a page asks after each new connection, and now and then: the state of all conversations, and what is missing in the open one.</summary>
    public Task<HubAnswerDTO<SyncDTO>> Sync(QuerySyncDTO query) => answerAsync<SyncDTO>(query, () => throw Errors.NotBuiltYet());

    /// <summary>This browser has all messages up to a number.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    public Task<HubAnswerDTO<DeliveredMarkDTO>> MarkDelivered(HubMarkDTO mark) => answerAsync<DeliveredMarkDTO>(mark, () => throw Errors.NotBuiltYet());

    /// <summary>The member has seen all messages up to a number.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    public Task<HubAnswerDTO<ReadMarkDTO>> MarkRead(HubMarkDTO mark) => answerAsync<ReadMarkDTO>(mark, () => throw Errors.NotBuiltYet());

    /// <summary>Tells the other member that this one is typing. In a closed conversation nothing happens, and the answer does not say so.</summary>
    /// <remarks>Errors: NotFound.</remarks>
    public Task<HubAnswerDTO> Typing(TypingDTO typing) => answerAsync(typing, () => throw Errors.NotBuiltYet());

    /// <summary>From now on this connection hears when these members come and go, and no others. The answer has those whom the reader can see.</summary>
    public Task<HubAnswerDTO<PresenceListDTO>> WatchPresence(WatchPresenceDTO watch) =>
        answerAsync<PresenceListDTO>(watch, () => throw Errors.NotBuiltYet());

    private async Task<HubAnswerDTO<T>> answerAsync<T>(object? input, Func<Task<T>> work) where T : class
    {
        try
        {
            await checkAsync(input);
            return new() { Ok = true, Data = await work() };
        }
        catch (AppException<ErrorCode> refusal)
        {
            return new() { Ok = false, Error = refusal.Error, RetryAfterSeconds = secondsOf(refusal) };
        }
    }

    private async Task<HubAnswerDTO> answerAsync(object? input, Func<Task> work)
    {
        try
        {
            await checkAsync(input);
            await work();
            return new() { Ok = true };
        }
        catch (AppException<ErrorCode> refusal)
        {
            return new() { Ok = false, Error = refusal.Error, RetryAfterSeconds = secondsOf(refusal) };
        }
    }

    // SignalR checks none of this. The member is asked at every call, because the connection may be older than a suspension.
    private async Task checkAsync(object? input)
    {
        if (input == null || !Validator.TryValidateObject(input, new ValidationContext(input), null, validateAllProperties: true))
            throw Errors.InvalidInput("The input is not valid.");
        var accountId = Context.User!.GetAccountId();
        switch (await members.GetStatusAsync(accountId, Context.ConnectionAborted))
        {
            case MemberStatus.NoProfile:
                throw Errors.ProfileIncomplete();
            case MemberStatus.Suspended:
                throw Errors.MemberSuspended();
        }
        await activity.NoteAsync(accountId, Context.ConnectionAborted);
    }

    private static int? secondsOf(AppException refusal) => (refusal as LimitReachedException)?.RetryAfterSeconds;
}
