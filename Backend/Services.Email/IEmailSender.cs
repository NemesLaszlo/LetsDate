namespace LetsDate.Services.Email;

/// <summary>Sends mail over SMTP.</summary>
public interface IEmailSender
{
    /// <summary>False when no mail server is set. Pages then offer another way, such as a link that an administrator hands out.</summary>
    bool IsEnabled { get; }

    /// <summary>Hands a mail over to the server.</summary>
    /// <returns>False when no mail server is set. A server that does not take the mail causes an exception.</returns>
    Task<bool> SendAsync(EmailMessage message, CancellationToken cancelToken);
}

/// <summary>A mail to one person.</summary>
/// <param name="To">The address, without a name.</param>
/// <param name="Subject">One line.</param>
/// <param name="Text">The mail for programs that show no HTML.</param>
/// <param name="Html">The mail as HTML, if there is one. Whoever builds it encodes the texts in it.</param>
public sealed record EmailMessage(string To, string Subject, string Text, string? Html = null);
