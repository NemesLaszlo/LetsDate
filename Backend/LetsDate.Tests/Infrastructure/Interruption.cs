namespace LetsDate.Tests.Infrastructure;

/// <summary>What happens right before or right after a transaction, as if another request had been that fast. Null: nothing.</summary>
internal sealed class Interruption
{
    /// <summary>It runs after everything that a service checks first.</summary>
    public Func<Task>? Before { get; set; }

    /// <summary>It runs right after the commit.</summary>
    public Func<Task>? After { get; set; }
}
