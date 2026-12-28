namespace LetsDate.Services.Members.Services.Profile;

internal static class Alphabet
{
    /// <summary>
    /// Sorts by a name as people expect it, with "Äpfel" next to "Apple". Here and not in the database, because each engine has an order of its
    /// own. The lists are short.
    /// </summary>
    public static IEnumerable<T> InAlphabet<T>(this IEnumerable<T> items, Func<T, string> nameOf) =>
        items.OrderBy(nameOf, StringComparer.InvariantCultureIgnoreCase).ThenBy(nameOf, StringComparer.Ordinal);
}
