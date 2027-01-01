using Cloud.File.Storage.Manager.AmazonS3;
using Cloud.File.Storage.Manager.AzureBlob;
using Cloud.File.Storage.Manager.Box;
using Cloud.File.Storage.Manager.Common;
using Cloud.File.Storage.Manager.GoogleCloudStorage;
using Cloud.File.Storage.Manager.Minio;
using Cloud.File.Storage.Manager.Physical;
using Cloud.File.Storage.Manager.SharePoint;
using LetsDate.Services.FileStorage.Settings;

namespace LetsDate.Services.FileStorage.Services;

/// <summary>Turns the settings into those of Cloud.File.Storage.Manager.</summary>
internal static class FileStoreFactory
{
    public static ICloudFileStorageManager Create(FileStoreType type, FileStorageSettings settings, string folder) => type switch
    {
        FileStoreType.Physical => new PhysicalFileStorage(new PhysicalFileStorageOptions { RootDirectoryPath = folder }),
        FileStoreType.AmazonS3 => new AmazonS3FileStorageManager(new AmazonS3FileStorageManagerOptions
        {
            AccessKey = settings.AmazonS3.AccessKey,
            SecretKey = settings.AmazonS3.SecretKey,
            BucketName = settings.AmazonS3.BucketName,
            BucketRegion = settings.AmazonS3.BucketRegion,
            RootDirectoryPath = settings.AmazonS3.RootPath
        }),
        FileStoreType.AzureBlob => new AzureCloudFileStorageManager(new AzureCloudFileStorageManagerOptions
        {
            AccountName = settings.AzureBlob.AccountName,
            AccountKey = settings.AzureBlob.AccountKey,
            ContainerName = settings.AzureBlob.ContainerName,
            Url = settings.AzureBlob.Url,
            RootDirectoryPath = settings.AzureBlob.RootPath
        }),
        FileStoreType.Minio => new MinioCloudFileStorageManager(new MinioCloudFileStorageManagerOptions
        {
            HostAndPort = settings.Minio.HostAndPort,
            UseSSL = settings.Minio.UseSSL,
            AccessKey = settings.Minio.AccessKey,
            SecretKey = settings.Minio.SecretKey,
            BucketName = settings.Minio.BucketName,
            RootDirectoryPath = settings.Minio.RootPath
        }),
        FileStoreType.GoogleCloudStorage => new GoogleCloudStorageFileStorageManager(new GoogleCloudStorageFileStorageManagerOptions
        {
            BucketName = settings.GoogleCloudStorage.BucketName,
            ClientEmail = settings.GoogleCloudStorage.ClientEmail,
            PrivateKey = settings.GoogleCloudStorage.PrivateKey,
            ProjectId = settings.GoogleCloudStorage.ProjectId,
            RootDirectoryPath = settings.GoogleCloudStorage.RootPath
        }),
        FileStoreType.Box => new BoxCloudFileStorageManager(new BoxCloudFileStorageManagerOptions
        {
            ClientId = settings.Box.ClientId,
            ClientSecret = settings.Box.ClientSecret,
            EnterpriseId = settings.Box.EnterpriseId,
            PublicKeyId = settings.Box.PublicKeyId,
            PrivateKey = settings.Box.PrivateKey,
            Passphrase = settings.Box.Passphrase,
            RootFolderId = settings.Box.RootFolderId
        }),
        FileStoreType.SharePoint => new SharePointCloudFileStorageManager(new SharePointCloudFileStorageManagerOptions
        {
            SiteUrl = settings.SharePoint.SiteUrl,
            DocumentLibraryName = settings.SharePoint.DocumentLibraryName,
            TenantId = settings.SharePoint.TenantId,
            ClientId = settings.SharePoint.ClientId,
            ClientSecret = settings.SharePoint.ClientSecret,
            WorkFolderPath = settings.SharePoint.RootPath
        }),
        _ => throw new ArgumentOutOfRangeException(nameof(type), type, null)
    };
}
