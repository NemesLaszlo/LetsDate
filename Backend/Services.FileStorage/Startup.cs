using LetsDate.Common;
using LetsDate.Services.App.Services.Health;
using LetsDate.Services.FileStorage.Services;
using LetsDate.Services.FileStorage.Settings;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace LetsDate.Services.FileStorage;

public static class StartupExtensions
{
    private const string Section = "FileStorage";
    private const string TypeSetting = $"{Section}:Type";

    /// <summary>Registers <see cref="IFileStore"/> as the section <c>FileStorage</c> says.</summary>
    public static IServiceCollection AddFileStorage(this IServiceCollection services, IConfiguration configuration)
    {
        var (type, settings) = read(configuration, []);
        var folder = type == FileStoreType.Physical ? Path.GetFullPath(settings.Physical.RootPath) : "";
        services.AddSingleton<IFileStore>(s =>
        {
            var files = FileStoreFactory.Create(type, settings, folder);
            var log = s.GetRequiredService<ILogger<FileStore>>();
            return type == FileStoreType.Physical ? new FolderFileStore(files, folder, log) : new FileStore(files, log);
        });
        services.AddHealthChecks().AddOptionalReadyCheck<FileStoreHealthCheck>("files");
        if (type == FileStoreType.Physical)
            services.AddSingleton(new FileFolder(folder));
        return services;
    }

    /// <summary>What is wrong with the settings, one sentence each.</summary>
    public static IEnumerable<string> CheckFileStorageSettings(IConfiguration configuration)
    {
        var problems = new List<string>();
        var (type, settings) = read(configuration, problems);
        var because = $"{TypeSetting} is \"{type}\"";
        switch (type)
        {
            case FileStoreType.Physical:
                require(settings.Physical, s => [(nameof(s.RootPath), s.RootPath)]);
                break;
            case FileStoreType.AmazonS3:
                require(settings.AmazonS3, s => [(nameof(s.AccessKey), s.AccessKey), (nameof(s.SecretKey), s.SecretKey),
                    (nameof(s.BucketName), s.BucketName), (nameof(s.BucketRegion), s.BucketRegion)]);
                break;
            case FileStoreType.AzureBlob:
                require(settings.AzureBlob, s => [(nameof(s.AccountName), s.AccountName), (nameof(s.AccountKey), s.AccountKey),
                    (nameof(s.ContainerName), s.ContainerName)]);
                break;
            case FileStoreType.Minio:
                require(settings.Minio, s => [(nameof(s.HostAndPort), s.HostAndPort), (nameof(s.AccessKey), s.AccessKey),
                    (nameof(s.SecretKey), s.SecretKey), (nameof(s.BucketName), s.BucketName)]);
                break;
            case FileStoreType.GoogleCloudStorage:
                require(settings.GoogleCloudStorage, s => [(nameof(s.BucketName), s.BucketName)]);
                // Both or none: without them the credentials of the machine are used, such as Workload Identity.
                if (string.IsNullOrEmpty(settings.GoogleCloudStorage.ClientEmail) != string.IsNullOrEmpty(settings.GoogleCloudStorage.PrivateKey))
                    problems.Add($"{Section}:GoogleCloudStorage needs both ClientEmail and PrivateKey, or none of them.");
                break;
            case FileStoreType.Box:
                require(settings.Box, s => [(nameof(s.ClientId), s.ClientId), (nameof(s.ClientSecret), s.ClientSecret),
                    (nameof(s.EnterpriseId), s.EnterpriseId), (nameof(s.PublicKeyId), s.PublicKeyId), (nameof(s.PrivateKey), s.PrivateKey),
                    (nameof(s.Passphrase), s.Passphrase), (nameof(s.RootFolderId), s.RootFolderId)]);
                break;
            case FileStoreType.SharePoint:
                require(settings.SharePoint, s => [(nameof(s.SiteUrl), s.SiteUrl), (nameof(s.DocumentLibraryName), s.DocumentLibraryName),
                    (nameof(s.TenantId), s.TenantId), (nameof(s.ClientId), s.ClientId), (nameof(s.ClientSecret), s.ClientSecret)]);
                break;
        }
        if (problems.Count > 0 || type == FileStoreType.Physical)
            return problems;
        // The libraries of the stores check the form of keys and addresses. None of them connects here.
        try
        {
            FileStoreFactory.Create(type, settings, "");
        }
        catch (Exception ex)
        {
            problems.Add($"{because}, but its settings cannot be used: {ex.Message}");
        }
        return problems;

        void require<T>(T block, Func<T, (string Name, string Value)[]> values) =>
            problems.Require(because, [.. values(block).Select(v => ($"{Section}:{type}:{v.Name}", (string?)v.Value))]);
    }

    /// <summary>Creates the folder for the files, and finds out at the start whether the application may write there.</summary>
    public static void PrepareFileStorage(this IServiceProvider services)
    {
        if (services.GetService<FileFolder>() is not { } folder)
            return;
        Directory.CreateDirectory(folder.Path);
        var probe = Path.Combine(folder.Path, $".write-check-{Guid.NewGuid():N}");
        using (new FileStream(probe, FileMode.CreateNew, FileAccess.Write, FileShare.None, 1, FileOptions.DeleteOnClose))
        {
        }
    }

    private static (FileStoreType Type, FileStorageSettings Settings) read(IConfiguration configuration, List<string> problems) =>
        (configuration.ReadChoice<FileStoreType>(TypeSetting, problems), configuration.ReadSection<FileStorageSettings>(Section, problems));

    private sealed record FileFolder(string Path);
}
