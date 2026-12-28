using CommonLibraries;
using LetsDate.Services.Chat.Models.Conversations;
using LetsDate.Services.Chat.Models.Messages;
using Microsoft.EntityFrameworkCore;

namespace LetsDate.Services.Chat;

/// <summary>The tables of the chat.</summary>
public interface IChatDbContext : IDbContext
{
    DbSet<Conversation> Conversations { get; }

    DbSet<ConversationMember> ConversationMembers { get; }

    DbSet<Message> Messages { get; }
}
