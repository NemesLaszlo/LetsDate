namespace LetsDate.Startup;

/// <summary>What has to be initialized at the start. A command needs none of it.</summary>
internal enum InitFlag
{
    /// <summary>The addresses of <c>HttpSettings:Urls</c>.</summary>
    ListenUrls,

    /// <summary>The folder for files, the database and the cache.</summary>
    CoreDependencies,

    /// <summary>What answers requests.</summary>
    MiddleWares
}
