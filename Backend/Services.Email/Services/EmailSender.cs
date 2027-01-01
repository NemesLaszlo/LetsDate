using LetsDate.Services.Email.Models;
using LetsDate.Services.Email.Settings;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Logging;
using MimeKit;

namespace LetsDate.Services.Email.Services;

internal sealed class EmailSender(EmailSettings settings, ILogger<EmailSender> log) : IEmailSender
{
    private static readonly TimeSpan timeout = TimeSpan.FromSeconds(30);

    public bool IsEnabled => settings.SmtpHost.Length > 0;

    public async Task<bool> SendAsync(EmailMessage message, CancellationToken cancelToken)
    {
        if (!IsEnabled)
        {
            // No address and no text: a mail can hold a link that logs its reader in.
            log.LogInformation("A mail was not sent, because EmailSettings:SmtpHost is empty");
            return false;
        }
        using var mail = build(message);
        using var client = new SmtpClient { Timeout = (int)timeout.TotalMilliseconds };
        await client.ConnectAsync(settings.SmtpHost, settings.SmtpPort, settings.Encryption switch
        {
            EmailEncryption.StartTls => SecureSocketOptions.StartTls,
            EmailEncryption.Tls => SecureSocketOptions.SslOnConnect,
            EmailEncryption.None => SecureSocketOptions.None,
            // With a password, "when the server offers it" would let anybody between the two read it.
            _ when settings.SmtpUser.Length > 0 => settings.SmtpPort == 465 ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTls,
            _ => SecureSocketOptions.Auto
        }, cancelToken);
        if (settings.SmtpUser.Length > 0)
            await client.AuthenticateAsync(settings.SmtpUser, settings.SmtpPassword, cancelToken);
        await client.SendAsync(mail, cancelToken);
        try
        {
            await client.DisconnectAsync(true, cancelToken);
        }
        catch (Exception ex)
        {
            // The server has the mail already. An error here would make the caller send it again.
            log.LogDebug(ex, "The mail server did not end the connection properly");
        }
        return true;
    }

    private MimeMessage build(EmailMessage message)
    {
        if (message.Subject.Any(char.IsControl))
            throw new ArgumentException("The subject has a line break or another control character.", nameof(message));
        var mail = new MimeMessage { Subject = message.Subject };
        mail.From.Add(new MailboxAddress(settings.FromName, settings.FromEmail));
        // Throws for anything that is not exactly one address.
        mail.To.Add(new MailboxAddress(null, message.To));
        mail.Body = new BodyBuilder { TextBody = message.Text, HtmlBody = message.Html }.ToMessageBody();
        return mail;
    }
}
