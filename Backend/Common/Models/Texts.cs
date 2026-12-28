using System.Text;

namespace LetsDate.Common.Models;

/// <summary>Brings what people typed into the form in which it is stored.</summary>
public static class Texts
{
    /// <summary>For a name or a title: every run of white space becomes one space, and there is none at the ends.</summary>
    public static string OneLine(string text) => string.Join(' ', text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));

    /// <summary>For a longer text: every line ends in the same way, and there is no white space at the ends.</summary>
    public static string Lines(string text) => text.ReplaceLineEndings("\n").Trim();

    /// <summary>
    /// The form for a search: upper case does not count, accents do. A column that holds it needs <c>ExactCollation</c> of <c>AppDb</c>,
    /// because the engines do not agree about letters: MySQL finds "Zoe" in "Zoë", and SQLite does not know that "Ë" is a capital "ë".
    /// </summary>
    // Twice, because some capital letters with an accent are two characters and the small letter is one, such as J with a caron.
    public static string ForSearch(string text) =>
        text.Trim().Normalize(NormalizationForm.FormC).ToLowerInvariant().Normalize(NormalizationForm.FormC);
}
