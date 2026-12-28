using System.Xml.Linq;
using LetsDate.Tests.Infrastructure;

namespace LetsDate.Tests.Common;

/// <summary>Which project uses which. A feature uses those below it and never one above, otherwise nobody could tell what a change touches.</summary>
[Parallelizable(ParallelScope.All)]
public sealed class ProjectTests
{
    [TestCase("Common")]
    [TestCase("Services.Email", "Common")]
    [TestCase("Services.FileStorage", "Common", "Services.App")]
    [TestCase("Services.App", "Common")]
    [TestCase("Services.Members", "Common", "Services.FileStorage")]
    [TestCase("Services.Chat", "Common", "Services.FileStorage", "Services.Members")]
    [TestCase("Services.Safety", "Common", "Services.Chat", "Services.Members")]
    [TestCase("Services.DemoData", "Common", "Services.Chat", "Services.Members", "Services.Safety")]
    [TestCase("Database", "Common", "Services.App", "Services.Chat", "Services.Members", "Services.Safety")]
    public void A_project_uses_only_those_below_it(string project, params string[] uses)
    {
        var own = XDocument.Load(Path.Combine(TestFolders.Backend, project, $"{project}.csproj")).Descendants("ProjectReference")
            .Select(r => ((string)r.Attribute("Include")!).Replace('\\', '/')).Where(path => !path.Contains("/submodules/"));
        Assert.That(own.Select(Path.GetFileNameWithoutExtension), Is.EquivalentTo(uses));
    }

    [Test]
    public void Every_service_has_a_line_above() => Assert.That(
        Directory.EnumerateDirectories(TestFolders.Backend, "Services.*").Select(Path.GetFileName),
        Is.EquivalentTo(new[] { "App", "Chat", "DemoData", "Email", "FileStorage", "Members", "Safety" }.Select(name => $"Services.{name}")));
}
