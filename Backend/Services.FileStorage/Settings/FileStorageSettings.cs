namespace LetsDate.Services.FileStorage.Settings;

/// <summary>Where files are kept. The first one is the default.</summary>
public enum FileStoreType
{
    /// <summary>A folder or a network share. The default.</summary>
    Physical,

    /// <summary>Azure Blob Storage.</summary>
    AzureBlob,

    /// <summary>Amazon S3.</summary>
    AmazonS3,

    /// <summary>MinIO and other servers that speak the protocol of S3.</summary>
    Minio,

    /// <summary>A folder in Box.</summary>
    Box,

    /// <summary>A document library in SharePoint Online.</summary>
    SharePoint,

    /// <summary>Google Cloud Storage.</summary>
    GoogleCloudStorage
}

/// <summary>
/// The section <c>FileStorage</c>. Only the block of the chosen type is read, and its values without a default are required. The wiki tells
/// where each provider shows them.
/// </summary>
public class FileStorageSettings
{
    /// <summary>Read when the type is <see cref="FileStoreType.Physical"/>.</summary>
    public PhysicalSettings Physical { get; set; } = new();

    /// <summary>Read when the type is <see cref="FileStoreType.AzureBlob"/>.</summary>
    public AzureBlobSettings AzureBlob { get; set; } = new();

    /// <summary>Read when the type is <see cref="FileStoreType.AmazonS3"/>.</summary>
    public AmazonS3Settings AmazonS3 { get; set; } = new();

    /// <summary>Read when the type is <see cref="FileStoreType.Minio"/>.</summary>
    public MinioSettings Minio { get; set; } = new();

    /// <summary>Read when the type is <see cref="FileStoreType.Box"/>.</summary>
    public BoxSettings Box { get; set; } = new();

    /// <summary>Read when the type is <see cref="FileStoreType.SharePoint"/>.</summary>
    public SharePointSettings SharePoint { get; set; } = new();

    /// <summary>Read when the type is <see cref="FileStoreType.GoogleCloudStorage"/>.</summary>
    public GoogleCloudStorageSettings GoogleCloudStorage { get; set; } = new();
}

/// <summary>A folder.</summary>
public class PhysicalSettings
{
    /// <summary>The folder. A relative path starts at the folder of the application. Default: <c>FileStorage</c>.</summary>
    public string RootPath { get; set; } = "FileStorage";
}

/// <summary>Amazon S3.</summary>
public class AmazonS3Settings
{
    /// <summary>The access key of a user.</summary>
    public string AccessKey { get; set; } = "";

    /// <summary>The secret of that key.</summary>
    public string SecretKey { get; set; } = "";

    /// <summary>The bucket, which has to exist.</summary>
    public string BucketName { get; set; } = "";

    /// <summary>The region of the bucket, such as <c>eu-central-1</c>.</summary>
    public string BucketRegion { get; set; } = "";

    /// <summary>A folder in the bucket. Default: empty, its top.</summary>
    public string RootPath { get; set; } = "";
}

/// <summary>Azure Blob Storage.</summary>
public class AzureBlobSettings
{
    /// <summary>The storage account.</summary>
    public string AccountName { get; set; } = "";

    /// <summary>A key of the account.</summary>
    public string AccountKey { get; set; } = "";

    /// <summary>The container, which is created if it does not exist.</summary>
    public string ContainerName { get; set; } = "";

    /// <summary>The address of the service. Default: empty, the one of the account in the public cloud.</summary>
    public string Url { get; set; } = "";

    /// <summary>A folder in the container. Default: empty, its top.</summary>
    public string RootPath { get; set; } = "";
}

/// <summary>MinIO and the like.</summary>
public class MinioSettings
{
    /// <summary>Host and port, without <c>https://</c>.</summary>
    public string HostAndPort { get; set; } = "";

    /// <summary>Whether the server answers over HTTPS. Default: true.</summary>
    public bool UseSSL { get; set; } = true;

    /// <summary>The user or an access key.</summary>
    public string AccessKey { get; set; } = "";

    /// <summary>The password or the secret of the key.</summary>
    public string SecretKey { get; set; } = "";

    /// <summary>The bucket, which is created if it does not exist.</summary>
    public string BucketName { get; set; } = "";

    /// <summary>A folder in the bucket. Default: empty, its top.</summary>
    public string RootPath { get; set; } = "";
}

/// <summary>Google Cloud Storage.</summary>
public class GoogleCloudStorageSettings
{
    /// <summary>The bucket, which has to exist.</summary>
    public string BucketName { get; set; } = "";

    /// <summary>The service account. Default: empty, the login of the computer.</summary>
    public string ClientEmail { get; set; } = "";

    /// <summary>The key of the service account. Default: empty, together with <see cref="ClientEmail"/>.</summary>
    public string PrivateKey { get; set; } = "";

    /// <summary>The project. Default: empty.</summary>
    public string ProjectId { get; set; } = "";

    /// <summary>A folder in the bucket. Default: empty, its top.</summary>
    public string RootPath { get; set; } = "";
}

/// <summary>Box, with an app that logs in with JWT.</summary>
public class BoxSettings
{
    /// <summary>The app.</summary>
    public string ClientId { get; set; } = "";

    /// <summary>The secret of the app.</summary>
    public string ClientSecret { get; set; } = "";

    /// <summary>The company in Box.</summary>
    public string EnterpriseId { get; set; } = "";

    /// <summary>The number of the key pair.</summary>
    public string PublicKeyId { get; set; } = "";

    /// <summary>The private key, encrypted.</summary>
    public string PrivateKey { get; set; } = "";

    /// <summary>The password of the private key.</summary>
    public string Passphrase { get; set; } = "";

    /// <summary>The number of the folder. Default: 0, the top folder of the service account.</summary>
    public string RootFolderId { get; set; } = "0";
}

/// <summary>SharePoint Online.</summary>
public class SharePointSettings
{
    /// <summary>The address of the site.</summary>
    public string SiteUrl { get; set; } = "";

    /// <summary>The name of the library, as the site shows it.</summary>
    public string DocumentLibraryName { get; set; } = "";

    /// <summary>The directory (tenant) of the app.</summary>
    public string TenantId { get; set; } = "";

    /// <summary>The app.</summary>
    public string ClientId { get; set; } = "";

    /// <summary>The secret of the app.</summary>
    public string ClientSecret { get; set; } = "";

    /// <summary>A folder in the library. Default: empty, its top.</summary>
    public string RootPath { get; set; } = "";
}
