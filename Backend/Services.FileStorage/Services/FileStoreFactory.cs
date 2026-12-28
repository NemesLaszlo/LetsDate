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
        FileStoreType.S3 => new AmazonS3FileStorageManager(new AmazonS3FileStorageManagerOptions
        {
            AccessKey = settings.S3.AccessKey,
            SecretKey = settings.S3.SecretKey,
            BucketName = settings.S3.Bucket,
            BucketRegion = settings.S3.Region,
            RootDirectoryPath = settings.S3.Folder
        }),
        FileStoreType.AzureBlob => new AzureCloudFileStorageManager(new AzureCloudFileStorageManagerOptions
        {
            AccountName = settings.AzureBlob.AccountName,
            AccountKey = settings.AzureBlob.AccountKey,
            ContainerName = settings.AzureBlob.Container,
            Url = settings.AzureBlob.Endpoint,
            RootDirectoryPath = settings.AzureBlob.Folder
        }),
        FileStoreType.Minio => new MinioCloudFileStorageManager(new MinioCloudFileStorageManagerOptions
        {
            HostAndPort = settings.Minio.Endpoint,
            UseSSL = settings.Minio.UseSsl,
            AccessKey = settings.Minio.AccessKey,
            SecretKey = settings.Minio.SecretKey,
            BucketName = settings.Minio.Bucket,
            RootDirectoryPath = settings.Minio.Folder
        }),
        FileStoreType.GoogleCloudStorage => new GoogleCloudStorageFileStorageManager(new GoogleCloudStorageFileStorageManagerOptions
        {
            BucketName = settings.GoogleCloudStorage.Bucket,
            ClientEmail = settings.GoogleCloudStorage.ClientEmail,
            PrivateKey = settings.GoogleCloudStorage.PrivateKey,
            ProjectId = settings.GoogleCloudStorage.ProjectId,
            RootDirectoryPath = settings.GoogleCloudStorage.Folder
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
            DocumentLibraryName = settings.SharePoint.DocumentLibrary,
            TenantId = settings.SharePoint.TenantId,
            ClientId = settings.SharePoint.ClientId,
            ClientSecret = settings.SharePoint.ClientSecret,
            WorkFolderPath = settings.SharePoint.Folder
        }),
        _ => throw new ArgumentOutOfRangeException(nameof(type), type, null)
    };
}
