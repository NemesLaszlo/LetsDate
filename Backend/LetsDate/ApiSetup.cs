using System.Text.Json.Serialization;
using CommonLibraries;
using CommonLibraries.Core.ErrorHandling.DTOs;
using CommonLibraries.Core.Services.Request;
using LetsDate.Common;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.OpenApi;

namespace LetsDate;

/// <summary>How the application answers: JSON, errors, headers, the frontend and the description of the API.</summary>
internal static class ApiSetup
{
    private const string FrontendFolder = "Frontend";

    // Paths of the server itself. Everything else belongs to the router of the frontend.
    private static readonly string[] serverPaths = ["/api", "/hubs", "/health"];

    public static void AddApi(this IServiceCollection services, IConfiguration configuration)
    {
        var enumsAsText = new JsonStringEnumConverter();
        // With views, because AddBaseServices has a service that renders them, for mails.
        services.AddControllersWithViews().AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(enumsAsText));
        // The same for answers outside the controllers, and for the description of the API.
        services.ConfigureHttpJsonOptions(options => options.SerializerOptions.Converters.Add(enumsAsText));
        // One form for all errors: the filters below answer, not [ApiController].
        services.Configure<ApiBehaviorOptions>(options =>
        {
            options.SuppressModelStateInvalidFilter = true;
            options.SuppressMapClientErrors = true;
        });
        services.Common().AddBaseServices();
        services.Common().AddMvcFilters(filters => filters
            .SetUnhandledExceptionHandler(_ => Errors.Unexpected())
            .SetInvalidInputHandler((_, state) => Errors.InvalidInput("The input is not valid.",
                state.Where(s => s.Value!.Errors.Count > 0).ToDictionary(s => s.Key, s => s.Value!.Errors.Select(e => e.ErrorMessage)))));
        services.Common().AddSecurityHeaders(configuration);
        services.Common().AddCors(cors => cors.SetDefault(configuration));
        // The names of built files hold a hash of their content, so a browser may keep them.
        services.Common().AddFrontend(frontend =>
        {
            frontend.RootFolder = FrontendFolder;
            frontend.CacheFor = TimeSpan.FromDays(365);
        });
        services.AddAuthorization();
        services.AddOpenApi(options => options.AddOperationTransformer(async (operation, context, cancelToken) =>
        {
            if (context.Description.ActionDescriptor is ControllerActionDescriptor action)
                operation.OperationId = $"{action.ControllerName}_{action.ActionName}";
            var error = await context.GetOrCreateSchemaAsync(typeof(ErrorResponseDTO<ErrorCode>), null, cancelToken);
            context.Document!.AddComponent("ErrorResponseDTO", error);
            operation.Responses!["default"] = new OpenApiResponse
            {
                Description = "Any error",
                Content = new Dictionary<string, OpenApiMediaType>
                {
                    ["application/json"] = new() { Schema = new OpenApiSchemaReference("ErrorResponseDTO", context.Document) }
                }
            };
        }));
    }

    public static void UseApi(this WebApplication app)
    {
        app.Common().UseSecurityHeaders();
        app.UseExceptionHandler(handler => handler.Run(context => writeErrorAsync(context, Errors.Unexpected())));
        app.UseWhen(context => serverPaths.Any(p => context.Request.Path.StartsWithSegments(p, StringComparison.OrdinalIgnoreCase)),
            server => server.UseStatusCodePages(context => errorFor(context.HttpContext.Response.StatusCode) is { } error
                ? writeErrorAsync(context.HttpContext, error)
                : Task.CompletedTask));
        if (hasFrontend(app))
            app.Common().UseFrontend();
        else
            app.Logger.LogInformation("There is no built frontend in wwwroot/{Folder}, so only the API is served", FrontendFolder);
        if (app.Environment.IsDevelopment())
        {
            app.MapOpenApi().AllowAnonymous();
            app.UseSwaggerUI(page => page.SwaggerEndpoint("/openapi/v1.json", "LetsDate"));
        }
        app.UseRouting();
        app.Common().UseCors();
        app.UseAuthorization();
    }

    /// <summary>Answers what no endpoint knows: with an error below the paths of the server, otherwise with the page of the frontend.</summary>
    public static void MapUnknownPaths(this WebApplication app)
    {
        foreach (var path in serverPaths)
            app.MapFallback($"{path}/{{**rest}}", context =>
            {
                context.Response.StatusCode = StatusCodes.Status404NotFound;
                return Task.CompletedTask;
            }).AllowAnonymous();
        if (hasFrontend(app))
            app.MapFrontendFallback().AllowAnonymous();
    }

    private static bool hasFrontend(WebApplication app) =>
        app.Environment.WebRootFileProvider.GetFileInfo($"{FrontendFolder}/index.html").Exists;

    private static AppException? errorFor(int statusCode) => statusCode switch
    {
        StatusCodes.Status401Unauthorized => Errors.LoginRequired(),
        StatusCodes.Status403Forbidden => Errors.Forbidden(),
        StatusCodes.Status404NotFound => Errors.NotFound("There is nothing at this address."),
        StatusCodes.Status405MethodNotAllowed or StatusCodes.Status406NotAcceptable or StatusCodes.Status415UnsupportedMediaType =>
            Errors.InvalidInput("The address does not take this kind of request."),
        _ => null
    };

    // The status stays as it is: 405 and 415 are more exact than the code of the error.
    private static Task writeErrorAsync(HttpContext context, AppException error)
    {
        var body = error.BuildDto(context.RequestServices.GetRequiredService<IRequestIdService>().RequestId);
        return context.Response.WriteAsJsonAsync(body, body.GetType(), context.RequestAborted);
    }
}
