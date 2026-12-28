namespace LetsDate.Tests.Infrastructure;

[Parallelizable(ParallelScope.All)]
public sealed class TestAppTests
{
    [Test]
    public async Task Tests_that_ask_at_the_same_time_share_one_application()
    {
        var starts = 0;
        await using var app = new TestApp { AddServices = _ => Interlocked.Increment(ref starts) };
        using var together = new Barrier(8);
        await Task.WhenAll(Enumerable.Range(0, together.ParticipantCount).Select(_ => Task.Factory.StartNew(() =>
        {
            together.SignalAndWait();
            app.CreateClient();
        }, TaskCreationOptions.LongRunning)));
        Assert.That(starts, Is.EqualTo(1));
    }
}
