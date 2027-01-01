using System.ComponentModel.DataAnnotations;

namespace LetsDate.Common.Models;

/// <summary>
/// Refuses characters that nobody can see. PostgreSQL stores no text with the character zero, and the others only confuse whoever reads
/// the text somewhere else.
/// </summary>
[AttributeUsage(AttributeTargets.Property)]
public sealed class PlainTextAttribute() : ValidationAttribute("The text has control characters.")
{
    /// <summary>Refuses line breaks and tabs too, for example in a title, which is also the subject of a mail.</summary>
    public bool OneLine { get; init; }

    public override bool IsValid(object? value) =>
        value is not string text || !text.Any(c => char.IsControl(c) && (OneLine || c is not ('\n' or '\r' or '\t')));
}
