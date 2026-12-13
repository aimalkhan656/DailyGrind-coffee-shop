using System.Collections.Concurrent;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

const int Port = 8888;
var listener = new TcpListener(IPAddress.Any, Port);
listener.Start();
Console.WriteLine($"Daily Grind TCP order server listening on port {Port}");
Console.WriteLine("Waiting for React/bridge client connections...");

while (true)
{
    var client = await listener.AcceptTcpClientAsync();
    _ = Task.Run(() => HandleClient(client));
}

static async Task HandleClient(TcpClient client)
{
    var endpoint = client.Client.RemoteEndPoint?.ToString() ?? "unknown";
    Console.WriteLine($"[CONNECTED] {endpoint}");
    var cart = new Dictionary<string, (string Name, decimal Price, int Quantity)>(StringComparer.OrdinalIgnoreCase);
    try
    {
        using (client)
        using (var stream = client.GetStream())
        using (var reader = new StreamReader(stream, Encoding.UTF8, true, 1024, true))
        using (var writer = new StreamWriter(stream, new UTF8Encoding(false), 1024, true) { AutoFlush = true })
        {
            string? line;
            while ((line = await reader.ReadLineAsync()) != null)
            {
                try
                {
                    using var doc = JsonDocument.Parse(line);
                    var root = doc.RootElement;
                    var type = GetString(root, "type");
                    object response = type switch
                    {
                        "chat" => HandleChat(root, cart),
                        "place_order" => HandleOrder(root),
                        _ => new { ok = false, message = "Unknown request. Please try again." }
                    };
                    await writer.WriteLineAsync(JsonSerializer.Serialize(response));
                }
                catch (Exception ex)
                {
                    await writer.WriteLineAsync(JsonSerializer.Serialize(new { ok = false, message = "Could not process that request: " + ex.Message }));
                }
            }
        }
    }
    catch (IOException ex) { Console.WriteLine($"[DISCONNECTED] {endpoint}: {ex.Message}"); }
    catch (Exception ex) { Console.WriteLine($"[ERROR] {endpoint}: {ex.Message}"); }
    finally { Console.WriteLine($"[CLOSED] {endpoint}"); }
}

static object HandleChat(JsonElement root, Dictionary<string, (string Name, decimal Price, int Quantity)> cart)
{
    var text = GetString(root, "text").Trim();
    var lower = text.ToLowerInvariant();
    var menu = root.TryGetProperty("menu", out var menuElement) && menuElement.ValueKind == JsonValueKind.Array
        ? menuElement.EnumerateArray().Select(item => new MenuItem(
            GetString(item, "name"),
            GetDecimal(item, "price"),
            GetString(item, "category"))).ToList()
        : new List<MenuItem>();

    if (lower is "hi" or "hello" or "hey" or "start")
        return new { ok = true, message = "Hello! ☕ Welcome to Daily Grind. Type “menu” to see our menu, or tell me what you'd like to order." };

    if (lower.Contains("help"))
        return new { ok = true, message = "I can show the menu, add items (for example, “2 Cappuccino”), show your cart, remove items, or checkout. Type “menu”, “cart”, “remove cappuccino”, or “checkout”." };

    if (lower.Contains("menu") || lower.Contains("what do you have"))
    {
        var lines = menu.Select(item => $"{item.Name} — {item.Price:C}");
        return new { ok = true, message = menu.Count == 0 ? "The menu has not loaded. Please refresh the website." : "Here's our menu:\n" + string.Join("\n", lines) + "\n\nTo add an item, type its name, for example: 2 Cappuccino." };
    }

    if (lower is "cart" or "my order" or "show cart" or "show my order")
        return CartReply(cart);

    if (lower.Contains("checkout") || lower.Contains("place order") || lower == "confirm")
    {
        if (cart.Count == 0) return new { ok = true, message = "Your chatbot cart is empty. Type “menu” to get started." };
        var total = cart.Values.Sum(item => item.Price * item.Quantity);
        var orderId = $"DG-{DateTime.Now:yyMMdd}-{Interlocked.Increment(ref OrderIds.Counter):D4}";
        var summary = string.Join("\n", cart.Values.Select(item => $"{item.Name} × {item.Quantity} — {item.Price * item.Quantity:C}"));
        cart.Clear();
        return new { ok = true, orderId, message = $"Your order is confirmed! ☕\nOrder: {orderId}\n{summary}\nTotal: {total:C}\nThank you for choosing Daily Grind!" };
    }

    if (lower.StartsWith("remove "))
    {
        var name = lower[7..].Trim();
        var key = cart.Keys.FirstOrDefault(k => k.Contains(name, StringComparison.OrdinalIgnoreCase));
        if (key == null) return new { ok = true, message = "I couldn't find that item in your cart. Type “cart” to see your order." };
        cart.Remove(key);
        return new { ok = true, message = $"Removed {key} from your cart.\n" + CartText(cart) };
    }

    if (lower is "clear" or "clear cart" or "cancel order")
    {
        cart.Clear();
        return new { ok = true, message = "Your chatbot cart has been cleared. Type “menu” to start again." };
    }

    var matched = menu.OrderByDescending(item => item.Name.Length)
        .FirstOrDefault(item => lower.Contains(item.Name.ToLowerInvariant()));
    if (matched != null)
    {
        var match = Regex.Match(lower, @"^\s*(\d+)");
        var quantity = match.Success && int.TryParse(match.Groups[1].Value, out var parsed) ? Math.Clamp(parsed, 1, 50) : 1;
        var current = cart.GetValueOrDefault(
    matched.Name,
    (Name: matched.Name, Price: matched.Price, Quantity: 0)
);
        cart[matched.Name] = (matched.Name, matched.Price, current.Quantity + quantity);
        return new { ok = true, message = $"Added {quantity} × {matched.Name} to your order.\n" + CartText(cart) + "\n\nYou can add more items or type “checkout” to confirm." };
    }

    return new { ok = true, message = "I didn't recognize that item. Type “menu” to see available items, or “help” for examples." };
}

static object HandleOrder(JsonElement root)
{
    var customerName = GetString(root, "customerName");
    var total = GetDecimal(root, "total");
    var itemsText = new List<string>();
    if (root.TryGetProperty("items", out var items) && items.ValueKind == JsonValueKind.Array)
    {
        foreach (var item in items.EnumerateArray())
            itemsText.Add($"{GetString(item, "name")} × {GetInt(item, "quantity")}");
    }
    if (string.IsNullOrWhiteSpace(customerName) || itemsText.Count == 0 || total < 0)
        return new { ok = false, message = "Order details are incomplete." };

    var orderId = $"DG-{DateTime.Now:yyMMdd}-{Interlocked.Increment(ref OrderIds.Counter):D4}";
    Console.WriteLine($"[ORDER {orderId}] {customerName}: {string.Join(", ", itemsText)} | Total {total:C}");
    return new { ok = true, orderId, message = $"Order {orderId} received by Daily Grind server." };
}

static object CartReply(Dictionary<string, (string Name, decimal Price, int Quantity)> cart) =>
    new { ok = true, message = cart.Count == 0 ? "Your cart is empty. Type “menu” to browse." : CartText(cart) };

static string CartText(Dictionary<string, (string Name, decimal Price, int Quantity)> cart)
{
    if (cart.Count == 0) return "Your cart is empty.";
    var lines = cart.Values.Select(item => $"{item.Name} × {item.Quantity} — {item.Price * item.Quantity:C}");
    return "Your order:\n" + string.Join("\n", lines) + $"\nSubtotal: {cart.Values.Sum(item => item.Price * item.Quantity):C}";
}

static string GetString(JsonElement element, string name) =>
    element.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() ?? "" : "";
static decimal GetDecimal(JsonElement element, string name) =>
    element.TryGetProperty(name, out var value) && value.TryGetDecimal(out var number) ? number : 0;
static int GetInt(JsonElement element, string name) =>
    element.TryGetProperty(name, out var value) && value.TryGetInt32(out var number) ? number : 1;

record MenuItem(string Name, decimal Price, string Category);
static class OrderIds { public static int Counter = 0; }
