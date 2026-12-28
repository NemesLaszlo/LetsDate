namespace LetsDate.Services.Email.Settings;

/// <summary>How the way to the mail server is encrypted.</summary>
public enum EmailEncryption
{
    /// <summary>The default. TLS from the start on port 465, otherwise STARTTLS. Without a user, also no encryption when the server offers none.</summary>
    Auto,

    /// <summary>STARTTLS, and no mail when the server does not offer it.</summary>
    StartTls,

    /// <summary>TLS from the start.</summary>
    Tls,

    /// <summary>No encryption, not even for the password.</summary>
    None
}

/// <summary>The section <c>EmailSettings</c>.</summary>
public class EmailSettings
{
    /// <summary>The SMTP server. Default: empty, no mail is sent.</summary>
    public string SmtpHost { get; set; } = "";

    /// <summary>The port of the server. Default: 587.</summary>
    public int SmtpPort { get; set; } = 587;

    /// <summary>Default: <see cref="EmailEncryption.Auto"/>.</summary>
    public EmailEncryption Encryption { get; set; }

    /// <summary>The login at the server. Default: empty, none.</summary>
    public string SmtpUser { get; set; } = "";

    /// <summary>The password of that login. Required with <see cref="SmtpUser"/>.</summary>
    public string SmtpPassword { get; set; } = "";

    /// <summary>The address that people see as the sender. Required with <see cref="SmtpHost"/>.</summary>
    public string FromEmail { get; set; } = "";

    /// <summary>The name next to that address. Default: empty here, <c>LetsDate</c> in <c>appsettings.json</c>.</summary>
    public string FromName { get; set; } = "";
}
