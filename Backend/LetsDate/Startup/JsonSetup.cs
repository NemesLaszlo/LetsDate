using System.Text.Json;
using System.Text.Json.Serialization;

namespace LetsDate.Startup;

/// <summary>How the application reads and writes JSON.</summary>
internal static class JsonSetup
{
    public static void Configure(JsonSerializerOptions json)
    {
        // Choices are written by their names. A number would also be taken when no value has it.
        json.Converters.Add(new JsonStringEnumConverter(null, allowIntegerValues: false));
        // A number is a number. Otherwise "20" would be one too, and the types of the frontend would say "number or text" everywhere.
        json.NumberHandling = JsonNumberHandling.Strict;
    }
}
