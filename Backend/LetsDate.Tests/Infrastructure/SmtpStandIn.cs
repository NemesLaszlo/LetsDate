using System.Net;
using System.Net.Sockets;

namespace LetsDate.Tests.Infrastructure;

/// <summary>A mail server that takes everything and keeps what it was told. It knows just enough SMTP for one client.</summary>
public sealed class SmtpStandIn : IDisposable
{
    private readonly TcpListener _listener = new(IPAddress.Loopback, 0);

    public SmtpStandIn()
    {
        _listener.Start();
        _ = serveAsync();
    }

    public int Port => ((IPEndPoint)_listener.LocalEndpoint).Port;

    /// <summary>The commands, without the mail itself.</summary>
    public List<string> Commands { get; } = [];

    /// <summary>The mail as it went over the wire.</summary>
    public string Mail { get; private set; } = "";

    public bool RefuseRecipients { get; init; }

    public void Dispose() => _listener.Dispose();

    private async Task serveAsync()
    {
        while (true)
        {
            using var client = await _listener.AcceptTcpClientAsync();
            await using var stream = client.GetStream();
            using var reader = new StreamReader(stream);
            await using var writer = new StreamWriter(stream) { AutoFlush = true, NewLine = "\r\n" };
            await writer.WriteLineAsync("220 stand-in");
            while (await reader.ReadLineAsync() is { } line)
            {
                Commands.Add(line);
                if (line == "DATA")
                {
                    await writer.WriteLineAsync("354 go on");
                    var mail = new List<string>();
                    while (await reader.ReadLineAsync() is { } text && text != ".")
                        mail.Add(text);
                    Mail = string.Join('\n', mail);
                }
                await writer.WriteLineAsync(line.Split(' ')[0] switch
                {
                    // It takes a password and offers no encryption.
                    "EHLO" => "250-stand-in\r\n250 AUTH PLAIN",
                    "AUTH" => "235 welcome",
                    "RCPT" when RefuseRecipients => "550 unknown",
                    _ => "250 fine"
                });
            }
        }
    }
}
