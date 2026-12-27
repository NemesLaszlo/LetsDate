namespace LetsDate.Services.FileStorage;

/// <summary>Where files are kept. Folder is the first one, so it is the default.</summary>
public enum FileStoreType
{
    Physical,
    S3,
    AzureBlob,
    Minio,
    GoogleCloudStorage,
    Box,
    SharePoint
}

/// <summary>The section <c>FileStorage</c>. Only the block of the chosen type is read. The comments are in <c>appsettings.json</c>.</summary>
public class FileStorageSettings
{
    public PhysicalSettings Physical { get; set; } = new();

    public S3Settings S3 { get; set; } = new();

    public AzureBlobSettings AzureBlob { get; set; } = new();

    public MinioSettings Minio { get; set; } = new();

    public GoogleCloudStorageSettings GoogleCloudStorage { get; set; } = new();

    public BoxSettings Box { get; set; } = new();

    public SharePointSettings SharePoint { get; set; } = new();
}

public class PhysicalSettings
{
    public string Folder { get; set; } = "";
}

public class S3Settings
{
    public string AccessKey { get; set; } = "";

    public string SecretKey { get; set; } = "";

    public string Bucket { get; set; } = "";

    public string Region { get; set; } = "";

    public string Folder { get; set; } = "";
}

public class AzureBlobSettings
{
    public string AccountName { get; set; } = "";

    public string AccountKey { get; set; } = "";

    public string Container { get; set; } = "";

    public string Endpoint { get; set; } = "";

    public string Folder { get; set; } = "";
}

public class MinioSettings
{
    public string Endpoint { get; set; } = "";

    public bool UseSsl { get; set; } = true;

    public string AccessKey { get; set; } = "";

    public string SecretKey { get; set; } = "";

    public string Bucket { get; set; } = "";

    public string Folder { get; set; } = "";
}

public class GoogleCloudStorageSettings
{
    public string Bucket { get; set; } = "";

    public string ClientEmail { get; set; } = "";

    public string PrivateKey { get; set; } = "";

    public string ProjectId { get; set; } = "";

    public string Folder { get; set; } = "";
}

public class BoxSettings
{
    public string ClientId { get; set; } = "";

    public string ClientSecret { get; set; } = "";

    public string EnterpriseId { get; set; } = "";

    public string PublicKeyId { get; set; } = "";

    public string PrivateKey { get; set; } = "";

    public string Passphrase { get; set; } = "";

    public string RootFolderId { get; set; } = "0";
}

public class SharePointSettings
{
    public string SiteUrl { get; set; } = "";

    public string DocumentLibrary { get; set; } = "";

    public string TenantId { get; set; } = "";

    public string ClientId { get; set; } = "";

    public string ClientSecret { get; set; } = "";

    public string Folder { get; set; } = "";
}
