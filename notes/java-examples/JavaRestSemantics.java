import java.util.*;

// REST semantics modelled in memory: POST creates (201 + Location), GET reads, PUT replaces idempotently,
// conditional update with ETag/If-Match prevents lost updates (412), DELETE is idempotent (204 then 404), errors are 4xx.
public class JavaRestSemantics {
    record Booking(String id, String seat, int version) { String etag() { return "\"v" + version + "\""; } }
    record Response(int status, String body, Map<String, String> headers) {
        public String toString() { return status + " " + body + (headers.isEmpty() ? "" : " " + headers); }
    }
    static final Map<String, Booking> store = new LinkedHashMap<>();
    static int seq = 0;

    static Response post(String seat) {
        if (seat == null || seat.isBlank()) return new Response(400, "seat is required", Map.of());
        String id = "b" + (++seq);
        store.put(id, new Booking(id, seat, 1));
        return new Response(201, id, Map.of("Location", "/bookings/" + id));
    }
    static Response get(String id) {
        Booking b = store.get(id);
        return b == null ? new Response(404, "not found", Map.of()) : new Response(200, b.seat(), Map.of("ETag", b.etag()));
    }
    static Response put(String id, String seat, String ifMatch) {
        Booking b = store.get(id);
        if (b == null) return new Response(404, "not found", Map.of());
        if (ifMatch != null && !ifMatch.equals(b.etag())) return new Response(412, "precondition failed", Map.of());
        if (b.seat().equals(seat)) return new Response(200, seat, Map.of("ETag", b.etag()));   // same state again: idempotent
        Booking n = new Booking(id, seat, b.version() + 1); store.put(id, n);
        return new Response(200, seat, Map.of("ETag", n.etag()));
    }
    static Response delete(String id) { return store.remove(id) != null ? new Response(204, "", Map.of()) : new Response(404, "not found", Map.of()); }

    public static void main(String[] args) {
        System.out.println("POST /bookings            -> " + post("A1"));
        System.out.println("POST /bookings (no seat)  -> " + post(" "));
        System.out.println("GET  /bookings/b1         -> " + get("b1"));
        System.out.println("PUT  b1 seat=A2 If-Match v1 -> " + put("b1", "A2", "\"v1\""));
        System.out.println("PUT  b1 seat=A2 again     -> " + put("b1", "A2", null));
        System.out.println("PUT  b1 seat=A3 stale v1  -> " + put("b1", "A3", "\"v1\""));
        System.out.println("DELETE b1                 -> " + delete("b1"));
        System.out.println("DELETE b1 again           -> " + delete("b1"));
        System.out.println("bookings left: " + store.size());
    }
}
