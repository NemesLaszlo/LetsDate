using LetsDate.Common.Authorization;

namespace LetsDate.Tests.Authorization;

[Parallelizable(ParallelScope.All)]
public sealed class PermissionTreeTests
{
    [Test]
    public void Every_permission_has_a_line_but_the_one_that_has_all() =>
        Assert.That(PermissionTree.Includes.Keys, Is.EquivalentTo(Enum.GetValues<Permission>().Except([Permission.SuperAdmin])));

    [TestCaseSource(nameof(lines))]
    public void Every_line_ends_at_Public_and_never_at_itself(Permission permission)
    {
        var included = new HashSet<Permission>();
        add(permission);
        Assert.That(included, Does.Not.Contain(permission), "a circle would never end");
        Assert.That(included, Does.Not.Contain(Permission.SuperAdmin), "it would give everything");
        if (permission != Permission.Public)
            Assert.That(included, Does.Contain(Permission.Public));

        void add(Permission holder)
        {
            foreach (var next in PermissionTree.Includes[holder])
                if (included.Add(next) && next != Permission.SuperAdmin)
                    add(next);
        }
    }

    private static IEnumerable<Permission> lines() => PermissionTree.Includes.Keys;
}
