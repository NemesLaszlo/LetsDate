using CommonLibraries;
using Microsoft.AspNetCore.Http;

namespace LetsDate.Common;

/// <summary>Creates the errors of the API: <c>throw Errors.NotFound("There is no such member.")</c>.</summary>
public static class Errors
{
    public static AppException Unexpected() =>
        new AppException<ErrorCode>(ErrorCode.Unexpected, "Something went wrong.", StatusCodes.Status500InternalServerError);

    /// <param name="message">What is wrong with the input.</param>
    /// <param name="details">The fields and their messages, if there are any.</param>
    /// <param name="status">A more exact status, if there is one.</param>
    public static AppException InvalidInput(string message, object? details = null, int status = StatusCodes.Status400BadRequest) =>
        new AppException<ErrorCode>(ErrorCode.InvalidInput, details, message, status);

    public static AppException LoginRequired() =>
        new AppException<ErrorCode>(ErrorCode.LoginRequired, "Log in first.", StatusCodes.Status401Unauthorized);

    public static AppException Forbidden() =>
        new AppException<ErrorCode>(ErrorCode.Forbidden, "This is not allowed.", StatusCodes.Status403Forbidden);

    public static AppException NotFound(string message) =>
        new AppException<ErrorCode>(ErrorCode.NotFound, message, StatusCodes.Status404NotFound);
}
