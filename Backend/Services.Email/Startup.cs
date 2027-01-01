using LetsDate.Common;
using LetsDate.Services.Email.Services;
using LetsDate.Services.Email.Settings;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using MimeKit;

namespace LetsDate.Services.Email;

public static class StartupExtensions
{
    private const string Section = "EmailSettings";

    /// <summary>Registers <see cref="IEmailSender"/> with the section <c>EmailSettings</c>.</summary>
    public static IServiceCollection AddEmail(this IServiceCollection services, IConfiguration configuration) =>
        services.AddSingleton(configuration.ReadSection<EmailSettings>(Section, []))
            .AddSingleton<IEmailSender, EmailSender>();

    /// <summary>What is wrong with the settings, one sentence each.</summary>
    public static IEnumerable<string> CheckEmailSettings(IConfiguration configuration)
    {
        var problems = new List<string>();
        configuration.ReadChoice<EmailEncryption>($"{Section}:Encryption", problems);
        if (problems.Count > 0)
            return problems;
        var settings = configuration.ReadSection<EmailSettings>(Section, problems);
        if (settings.SmtpHost.Length == 0 || problems.Count > 0)
            return problems;
        if (settings.SmtpPort is < 1 or > 65535)
            problems.Add($"{Section}:SmtpPort is {settings.SmtpPort}, but a port is a number from 1 to 65535.");
        problems.Require($"{Section}:SmtpHost is set", ($"{Section}:FromEmail", settings.FromEmail));
        if (settings.FromEmail.Length > 0 && !(MailboxAddress.TryParse(settings.FromEmail, out var sender) && sender.Address == settings.FromEmail))
            problems.Add($"{Section}:FromEmail is \"{settings.FromEmail}\", which is not an email address.");
        if (settings.SmtpUser.Length == 0 && settings.SmtpPassword.Length > 0)
            problems.Add($"{Section}:SmtpPassword is set, but {Section}:SmtpUser is empty.");
        if (settings.SmtpUser.Length > 0 && settings.SmtpPassword.Length == 0)
            problems.Add($"{Section}:SmtpUser is set, but {Section}:SmtpPassword is empty.");
        return problems;
    }
}
