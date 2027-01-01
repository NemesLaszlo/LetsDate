using LetsDate.Services.Email.Models;

namespace LetsDate.Services.Email.Services;

/// <summary>Sends mail over SMTP.</summary>
public interface IEmailSender
{
    /// <summary>False when no mail server is set. Pages then offer another way, such as a link that an administrator hands out.</summary>
    bool IsEnabled { get; }

    /// <summary>Hands a mail over to the server.</summary>
    /// <returns>False when no mail server is set. A server that does not take the mail causes an exception.</returns>
    Task<bool> SendAsync(EmailMessage message, CancellationToken cancelToken);
}
