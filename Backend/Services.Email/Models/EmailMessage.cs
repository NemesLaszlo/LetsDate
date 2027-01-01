namespace LetsDate.Services.Email.Models;

/// <summary>A mail to one person.</summary>
/// <param name="To">The address, without a name.</param>
/// <param name="Subject">One line.</param>
/// <param name="Text">The mail for programs that show no HTML.</param>
/// <param name="Html">The mail as HTML, if there is one. Whoever builds it encodes the texts in it.</param>
public sealed record EmailMessage(string To, string Subject, string Text, string? Html = null);
