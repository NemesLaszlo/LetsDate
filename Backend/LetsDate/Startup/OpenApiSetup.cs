using System.Text.Json;
using System.Text.Json.Nodes;
using CommonLibraries.Core.ErrorHandling.DTOs;
using LetsDate.Common;
using LetsDate.Services.Chat.Hubs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.ApiExplorer;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;

namespace LetsDate.Startup;

/// <summary>The description of the API, from which the frontend builds its client.</summary>
internal static class OpenApiSetup
{
    public static void Configure(OpenApiOptions options)
    {
        options.AddOperationTransformer(describeOperationAsync);
        options.AddDocumentTransformer(addHubTypesAsync);
    }

    private static async Task describeOperationAsync(OpenApiOperation operation, OpenApiOperationTransformerContext context,
        CancellationToken cancelToken)
    {
        // The name of the function in the client.
        if (context.Description.ActionDescriptor is ControllerActionDescriptor action)
            operation.OperationId = $"{action.ControllerName}_{action.ActionName}";

        // The permission that it needs. An endpoint without one is for everybody.
        var permission = context.Description.ActionDescriptor.EndpointMetadata.OfType<IAuthorizeData>().LastOrDefault()?.Policy;
        if (permission != null)
            operation.AddExtension("x-permission", new JsonNodeExtension(JsonValue.Create(permission)));

        // Parameters have the same form as the names in JSON. The server takes both.
        var parameters = operation.Parameters?.OfType<OpenApiParameter>() ?? [];
        foreach (var parameter in parameters.Where(p => p.In == ParameterLocation.Query))
            parameter.Name = JsonNamingPolicy.CamelCase.ConvertName(parameter.Name!);

        describeForm(operation, context.Description);
        await describeErrorsAsync(operation, context, cancelToken);
    }

    // The fields of a form get neither the names of JSON nor the mark "required", and its text is that of the last parameter.
    private static void describeForm(OpenApiOperation operation, ApiDescription description)
    {
        if (operation.RequestBody is not OpenApiRequestBody body || body.Content == null)
            return;
        if (!body.Content.TryGetValue("multipart/form-data", out var form))
            return;
        if (form.Schema is not OpenApiSchema schema || schema.Properties == null)
            return;

        body.Description = null;
        schema.Properties = schema.Properties.ToDictionary(field => JsonNamingPolicy.CamelCase.ConvertName(field.Key), field => field.Value);
        schema.Required = description.ParameterDescriptions
            .Where(p => p.ModelMetadata?.IsRequired == true)
            .Select(p => JsonNamingPolicy.CamelCase.ConvertName(p.Name))
            .Where(schema.Properties.ContainsKey)
            .ToHashSet();
    }

    private static async Task describeErrorsAsync(OpenApiOperation operation, OpenApiOperationTransformerContext context,
        CancellationToken cancelToken)
    {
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
    }

    // What goes over the hub is in no endpoint. The client gets its types from here all the same.
    private static async Task addHubTypesAsync(OpenApiDocument document, OpenApiDocumentTransformerContext context, CancellationToken cancelToken)
    {
        foreach (var type in ChatHubTypes.All)
            document.AddComponent(type.Name, await context.GetOrCreateSchemaAsync(type, null, cancelToken));
    }
}
