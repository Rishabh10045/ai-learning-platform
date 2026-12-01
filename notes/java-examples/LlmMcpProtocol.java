import java.util.*;

// Model Context Protocol (MCP), revision 2026-07-28, as plain JSON-RPC 2.0 messages between a client (inside the host
// app that talks to the LLM) and a server that exposes tools. This revision is stateless: there is no initialize
// handshake; every request carries its protocol version and client capabilities in _meta. The server never calls the
// client; when it needs user input it returns resultType "input_required" and the client retries with a new id.
// The JSON is built by hand so the file needs no libraries. Run: java notes/java-examples/LlmMcpProtocol.java
public class LlmMcpProtocol {
    static final String VERSION = "2026-07-28";
    static final Map<String, Integer> seatsLeft = new TreeMap<>(Map.of("show-42", 3, "show-43", 0));

    static String meta(String version) {
        return "\"_meta\":{\"io.modelcontextprotocol/protocolVersion\":\"" + version + "\",\"io.modelcontextprotocol/clientCapabilities\":{\"elicitation\":{}}}";
    }

    static String request(int id, String method, String params, String version) {
        return "{\"jsonrpc\":\"2.0\",\"id\":" + id + ",\"method\":\"" + method + "\",\"params\":{" + meta(version) + (params.isEmpty() ? "" : "," + params) + "}}";
    }

    // The server: a pure function from one request to one response. No session, no memory between calls
    // except the business data (seatsLeft) and whatever state the client echoes back in requestState.
    static String handle(String req) {
        int id = Integer.parseInt(field(req, "\"id\":", ","));
        String version = field(req, "protocolVersion\":\"", "\"");
        if (!version.equals(VERSION))
            return error(id, -32022, "Unsupported protocol version", ",\"data\":{\"supported\":[\"" + VERSION + "\"],\"requested\":\"" + version + "\"}");
        String method = field(req, "\"method\":\"", "\"");
        return switch (method) {
            case "server/discover" -> result(id, "\"supportedVersions\":[\"" + VERSION + "\"],\"capabilities\":{\"tools\":{}},\"ttlMs\":3600000,\"cacheScope\":\"public\"");
            case "tools/list" -> result(id, "\"tools\":[" + tool("check_seats", "Seats left for a show", true) + "," + tool("hold_seats", "Hold seats for 10 minutes", false) + "],\"ttlMs\":300000,\"cacheScope\":\"public\"");
            case "tools/call" -> call(id, req);
            default -> error(id, -32601, "Method not found: " + method);
        };
    }

    static String call(int id, String req) {
        String name = field(req, "\"name\":\"", "\"");
        String show = field(req, "\"show\":\"", "\"");
        return switch (name) {
            case "check_seats" -> seatsLeft.containsKey(show)
                ? toolResult(id, show + " has " + seatsLeft.get(show) + " seats left", false)
                : toolResult(id, "Unknown show '" + show + "'. Valid shows: " + seatsLeft.keySet(), true); // execution error: the model can fix it
            case "hold_seats" -> {
                if (!req.contains("\"inputResponses\""))   // ask the user to confirm through the client (multi round-trip request)
                    yield result(id, "\"resultType\":\"input_required\",\"inputRequests\":{\"confirm\":{\"method\":\"elicitation/create\",\"params\":{\"mode\":\"form\",\"message\":\"Hold 2 seats for " + show + "?\",\"requestedSchema\":{\"type\":\"object\",\"properties\":{\"ok\":{\"type\":\"boolean\"}},\"required\":[\"ok\"]}}}},\"requestState\":\"hold:" + show + "\"");
                if (!req.contains("\"action\":\"accept\"")) yield toolResult(id, "User declined; nothing held", false);
                if (seatsLeft.get(show) < 2) yield toolResult(id, "Only " + seatsLeft.get(show) + " seats left for " + show, true);
                seatsLeft.merge(show, -2, Integer::sum);
                yield toolResult(id, "Held 2 seats for " + show + "; " + seatsLeft.get(show) + " left", false);
            }
            default -> error(id, -32602, "Unknown tool: " + name);   // protocol error: the request itself is wrong
        };
    }

    static String tool(String name, String description, boolean readOnly) {
        return "{\"name\":\"" + name + "\",\"description\":\"" + description + "\",\"inputSchema\":{\"type\":\"object\",\"properties\":{\"show\":{\"type\":\"string\"}},\"required\":[\"show\"]},\"annotations\":{\"readOnlyHint\":" + readOnly + "}}";
    }

    static String toolResult(int id, String text, boolean isError) {
        return raw(id, "\"resultType\":\"complete\",\"content\":[{\"type\":\"text\",\"text\":\"" + text + "\"}],\"isError\":" + isError);
    }

    // Every result carries resultType; "complete" unless the body already says otherwise.
    static String result(int id, String body) { return raw(id, body.startsWith("\"resultType\"") ? body : "\"resultType\":\"complete\"," + body); }

    static String raw(int id, String body) { return "{\"jsonrpc\":\"2.0\",\"id\":" + id + ",\"result\":{" + body + "}}"; }

    static String error(int id, int code, String message) { return error(id, code, message, ""); }

    static String error(int id, int code, String message, String data) {
        return "{\"jsonrpc\":\"2.0\",\"id\":" + id + ",\"error\":{\"code\":" + code + ",\"message\":\"" + message + "\"" + data + "}}";
    }

    static String field(String json, String start, String end) {
        int i = json.indexOf(start);
        if (i < 0) return "";
        i += start.length();
        int j = json.indexOf(end, i);
        return json.substring(i, j < 0 ? json.length() : j).replace("}", "");
    }

    static void exchange(String label, String req) {
        String res = handle(req);
        System.out.println(label);
        System.out.println("  -> " + req.replace(meta(VERSION), "_meta(v" + VERSION + ")"));
        System.out.println("  <- " + res);
    }

    public static void main(String[] args) {
        exchange("1. discover (optional, cacheable)", request(1, "server/discover", "", VERSION));
        exchange("2. list tools; the host turns them into tool definitions for the LLM", request(2, "tools/list", "", VERSION));
        exchange("3. the LLM asked for check_seats", request(3, "tools/call", "\"name\":\"check_seats\",\"arguments\":{\"show\":\"show-42\"}", VERSION));
        exchange("4. bad argument -> tool execution error the LLM can read and fix", request(4, "tools/call", "\"name\":\"check_seats\",\"arguments\":{\"show\":\"show-99\"}", VERSION));
        exchange("5. unknown tool -> JSON-RPC protocol error", request(5, "tools/call", "\"name\":\"cancel_all\",\"arguments\":{}", VERSION));
        exchange("6. side effect -> server asks for user confirmation (input_required)", request(6, "tools/call", "\"name\":\"hold_seats\",\"arguments\":{\"show\":\"show-42\"}", VERSION));
        exchange("7. client retries with the user's answer, a new id and the requestState", request(7, "tools/call", "\"name\":\"hold_seats\",\"arguments\":{\"show\":\"show-42\"},\"inputResponses\":{\"confirm\":{\"action\":\"accept\",\"content\":{\"ok\":true}}},\"requestState\":\"hold:show-42\"", VERSION));
        exchange("8. old client version -> UnsupportedProtocolVersionError", request(8, "tools/list", "", "2025-06-18"));
    }
}
