using CommonLibraries;
using CommonLibraries.Core.Services.Request;
using LetsDate.Common;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace LetsDate.Startup;

/// <summary>Gives every error of the server the same form, wherever it happens.</summary>
internal static class ErrorAnswers
{
    // The paths of the server itself. All others belong to the router of the frontend.
    private static readonly string[] serverPaths = ["/api", "/hubs", "/health"];

    /// <summary>The error for an exception that nobody expected.</summary>
    /// <param name="exception">What happened.</param>
    /// <param name="detailed">Whether the caller may see it, as <c>UseDetailedExceptions</c> says.</param>
    public static AppException For(Exception exception, bool detailed)
    {
        // Kestrel and MVC throw this one for a request that is too large or broken, and it knows its status.
        if (exception is BadHttpRequestException { StatusCode: < 500 } bad)
        {
            var isTooLarge = bad.StatusCode == StatusCodes.Status413PayloadTooLarge;
            return Errors.InvalidInput(isTooLarge ? "The request is too large." : "The request is not valid.", status: bad.StatusCode);
        }
        return detailed ? Errors.Unexpected(detailsOf(exception)) : Errors.Unexpected();
    }

    /// <summary>The error for input that is not valid, with the messages for each field.</summary>
    public static AppException ForInvalidInput(ModelStateDictionary state)
    {
        var wrongFields = state.Where(field => field.Value!.Errors.Count > 0)
            .ToDictionary(field => field.Key, field => field.Value!.Errors.Select(e => e.ErrorMessage));
        return Errors.InvalidInput("The input is not valid.", wrongFields);
    }

    /// <summary>Answers errors outside the controllers. It has to come before everything that can fail.</summary>
    public static void UseErrorAnswers(this WebApplication app)
    {
        var detailed = app.Configuration.GetValue<bool>("UseDetailedExceptions");
        app.UseExceptionHandler(new ExceptionHandlerOptions
        {
            ExceptionHandler = context =>
            {
                var error = For(context.Features.Get<IExceptionHandlerFeature>()!.Error, detailed);
                context.Response.StatusCode = error.StatusCode;
                return writeAsync(context, error);
            },
            // The mistake of a caller is no error of the application, and nobody should be able to fill the log with stack traces.
            SuppressDiagnosticsCallback = failed => failed.Exception is BadHttpRequestException
        });

        // An answer without a body, such as 401 or 404, gets the usual error.
        app.UseWhen(isServerPath, server => server.UseStatusCodePages(async answer =>
        {
            var error = forStatus(answer.HttpContext.Response.StatusCode);
            if (error != null)
                await writeAsync(answer.HttpContext, error);
        }));
    }

    /// <summary>Answers 404 for an address below the paths of the server that no endpoint knows.</summary>
    public static void MapUnknownServerPaths(this WebApplication app)
    {
        foreach (var path in serverPaths)
            app.MapFallback($"{path}/{{**rest}}", context =>
            {
                context.Response.StatusCode = StatusCodes.Status404NotFound;
                return Task.CompletedTask;
            }).AllowAnonymous();
    }

    private static bool isServerPath(HttpContext context) =>
        serverPaths.Any(path => context.Request.Path.StartsWithSegments(path, StringComparison.OrdinalIgnoreCase));

    private static AppException? forStatus(int statusCode) => statusCode switch
    {
        StatusCodes.Status401Unauthorized => Errors.LoginRequired(),
        StatusCodes.Status403Forbidden => Errors.Forbidden(),
        StatusCodes.Status404NotFound => Errors.NotFound("There is nothing at this address."),
        StatusCodes.Status405MethodNotAllowed or StatusCodes.Status406NotAcceptable or StatusCodes.Status415UnsupportedMediaType =>
            Errors.InvalidInput("The address does not take this kind of request."),
        _ => null
    };

    private static List<string> detailsOf(Exception exception)
    {
        var details = new List<string>();
        for (var ex = exception; ex != null; ex = ex.InnerException)
            details.Add($"{ex.GetType().Name}: {ex.Message}");
        return details;
    }

    // The status stays as it is: 405 and 415 are more exact than the code of the error.
    private static Task writeAsync(HttpContext context, AppException error)
    {
        var body = error.BuildDto(context.RequestServices.GetRequiredService<IRequestIdService>().RequestId);
        return context.Response.WriteAsJsonAsync(body, body.GetType(), context.RequestAborted);
    }
}
