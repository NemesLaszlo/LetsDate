using LetsDate.Common.Models;

namespace LetsDate.Tests.Common;

public sealed class TextsTests
{
    [TestCase("  Ada \u00a0  Lovelace ", "Ada Lovelace")]
    [TestCase("Ada\tL.", "Ada L.")]
    [TestCase(" \u3000 ", "")]
    public void One_line_has_single_spaces(string typed, string stored) => Assert.That(Texts.OneLine(typed), Is.EqualTo(stored));

    [Test]
    public void Lines_keep_their_breaks_and_end_in_one_way() => Assert.That(Texts.Lines(" One\r\n\r\ntwo\rthree \n"), Is.EqualTo("One\n\ntwo\nthree"));

    [TestCase("ZOË", "zoë", true)]
    [TestCase("Zoe\u0308", "Zoë", true, Description = "the letter and its accent as two characters")]
    [TestCase("J\u030c", "\u01f0", true, Description = "only the small letter exists as one character")]
    [TestCase("Zoe", "Zoë", false)]
    [TestCase("Strasse", "Straße", false)]
    public void A_search_ignores_upper_case_and_no_accent(string one, string other, bool same) =>
        Assert.That(Texts.ForSearch(one) == Texts.ForSearch(other), Is.EqualTo(same));
}
