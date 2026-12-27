namespace LetsDate.Common;

/// <summary>The errors that a caller can tell apart. The frontend chooses its text by them, so names are only added.</summary>
public enum ErrorCode
{
    Unexpected,
    InvalidInput,
    LoginRequired,
    Forbidden,
    NotFound
}
