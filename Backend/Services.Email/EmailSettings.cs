namespace LetsDate.Services.Email;

public enum EmailEncryption
{
    /// <summary>TLS from the start on port 465, otherwise STARTTLS when the server offers it.</summary>
    Auto,

    /// <summary>STARTTLS, and no mail when the server does not offer it.</summary>
    StartTls,

    /// <summary>TLS from the start.</summary>
    Tls,

    None
}

/// <summary>The section <c>EmailSettings</c>. The comments are in <c>appsettings.json</c>.</summary>
public class EmailSettings
{
    public string Host { get; set; } = "";

    public int Port { get; set; } = 587;

    public EmailEncryption Encryption { get; set; }

    public string User { get; set; } = "";

    public string Password { get; set; } = "";

    public string SenderAddress { get; set; } = "";

    public string SenderName { get; set; } = "";
}
