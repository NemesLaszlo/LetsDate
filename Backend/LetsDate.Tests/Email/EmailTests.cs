using LetsDate.Services.Email.Models;
using LetsDate.Services.Email.Services;
using LetsDate.Services.Email.Settings;
using LetsDate.Tests.Infrastructure;
using MailKit.Net.Smtp;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using MimeKit;

namespace LetsDate.Tests.Email;

[Parallelizable(ParallelScope.All)]
public class EmailTests
{
    private static readonly EmailMessage message = new("ada@example.com", "Grüße", "Hello Ada", "<p>Hello Ada</p>");

    [Test]
    public async Task Without_a_server_nothing_is_sent_and_nothing_fails()
    {
        await using var app = new TestApp();
        var mail = app.Services.GetRequiredService<IEmailSender>();
        Assert.That(mail.IsEnabled, Is.False);
        Assert.That(await mail.SendAsync(message, CancellationToken.None), Is.False);
    }

    [Test]
    public async Task A_mail_reaches_the_server_with_both_texts()
    {
        using var server = new SmtpStandIn();
        Assert.That(await senderFor(server).SendAsync(message, CancellationToken.None), Is.True);
        Assert.That(server.Commands, Does.Contain("RCPT TO:<ada@example.com>"));
        using var mail = await MimeMessage.LoadAsync(new MemoryStream(System.Text.Encoding.UTF8.GetBytes(server.Mail)));
        Assert.That(mail.From.ToString(), Is.EqualTo("\"LetsDate\" <no-reply@example.com>"));
        Assert.That(mail.Subject, Is.EqualTo("Grüße"));
        Assert.That(mail.TextBody!.Trim(), Is.EqualTo("Hello Ada"));
        Assert.That(mail.HtmlBody!.Trim(), Is.EqualTo("<p>Hello Ada</p>"));
    }

    [Test]
    public void A_refused_recipient_is_an_error()
    {
        using var server = new SmtpStandIn { RefuseRecipients = true };
        Assert.That(() => senderFor(server).SendAsync(message, CancellationToken.None), Throws.InstanceOf<SmtpCommandException>());
    }

    [Test]
    public void Without_encryption_StartTls_sends_nothing()
    {
        using var server = new SmtpStandIn();
        Assert.That(() => senderFor(server, EmailEncryption.StartTls).SendAsync(message, CancellationToken.None), Throws.InstanceOf<NotSupportedException>());
        Assert.That(server.Commands, Has.None.StartsWith("MAIL"));
    }

    [Test]
    public void A_server_without_encryption_does_not_get_the_password()
    {
        using var server = new SmtpStandIn();
        Assert.That(() => senderFor(server, user: "ada").SendAsync(message, CancellationToken.None), Throws.InstanceOf<NotSupportedException>());
        Assert.That(server.Commands, Has.None.StartsWith("AUTH"));
    }

    [Test]
    public async Task With_None_written_out_the_password_goes_without_encryption()
    {
        using var server = new SmtpStandIn();
        Assert.That(await senderFor(server, EmailEncryption.None, "ada").SendAsync(message, CancellationToken.None), Is.True);
        Assert.That(server.Commands, Has.One.StartsWith("AUTH PLAIN"));
    }

    [TestCase("ada@example.com, eve@example.com", "Hello")]
    [TestCase("ada@example.com\r\nBcc: eve@example.com", "Hello")]
    [TestCase("ada@example.com", "Hello\r\nBcc: eve@example.com")]
    public void Nobody_can_add_a_recipient(string to, string subject)
    {
        using var server = new SmtpStandIn();
        Assert.That(() => senderFor(server).SendAsync(new(to, subject, "text"), CancellationToken.None), Throws.Exception);
        Assert.That(server.Commands, Is.Empty);
    }

    private static EmailSender senderFor(SmtpStandIn server, EmailEncryption encryption = EmailEncryption.Auto, string user = "") => new(
        new EmailSettings
        {
            SmtpHost = "127.0.0.1",
            SmtpPort = server.Port,
            Encryption = encryption,
            SmtpUser = user,
            SmtpPassword = user.Length > 0 ? "a password" : "",
            FromEmail = "no-reply@example.com",
            FromName = "LetsDate"
        },
        NullLogger<EmailSender>.Instance);
}
