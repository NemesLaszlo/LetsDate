namespace LetsDate.Services.FileStorage.Models;

/// <summary>A file that is open for reading.</summary>
/// <param name="Content">The content. Not every store can move back in it.</param>
/// <param name="Length">The size in bytes.</param>
public sealed record StoredFile(Stream Content, long Length);
