import java.util.*;

// W3C Trace Context: traceparent = version-traceId-parentSpanId-flags. Every hop keeps the trace id, creates a new
// span id, and forwards the header. The sampled flag decides whether spans are recorded. Logs carry the trace id.
public class ResilTraceContext {
    static int counter = 0;
    static String spanId() { return String.format("%016x", 0xb7ad6b7169203331L + (counter++)); }

    record Ctx(String traceId, String spanId, boolean sampled) {
        String header() { return "00-" + traceId + "-" + spanId + "-" + (sampled ? "01" : "00"); }
        static Ctx parse(String h) { String[] p = h.split("-"); return new Ctx(p[1], p[2], p[3].equals("01")); }
    }

    static Ctx hop(String service, String incoming, String operation, long ms) {
        Ctx parent = Ctx.parse(incoming);
        Ctx mine = new Ctx(parent.traceId(), spanId(), parent.sampled());
        System.out.println(String.format("[%s] trace=%s span=%s parent=%s %s %d ms", service, mine.traceId().substring(0, 8), mine.spanId(), parent.spanId(), operation, ms));
        return mine;
    }

    public static void main(String[] args) {
        String incoming = "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203330-01";   // from the browser or gateway
        Ctx gateway = hop("gateway", incoming, "POST /bookings", 412);
        Ctx booking = hop("booking-service", gateway.header(), "BookingService.hold", 395);
        hop("booking-service", booking.header(), "SELECT seats FOR UPDATE", 12);
        Ctx payment = hop("payment-service", booking.header(), "POST /payments", 360);
        hop("payment-service", payment.header(), "gateway API call", 340);
        hop("notification-service", booking.header(), "kafka consume BookingConfirmed", 8);
        System.out.println("outgoing header from booking-service: traceparent: " + booking.header());
        System.out.println("slowest leaf: payment gateway API call 340 ms of 412 ms total");

        Random r = new Random(1);
        int sampled = 0;
        for (int i = 0; i < 10_000; i++) if (r.nextDouble() < 0.10) sampled++;
        System.out.println("10% head sampling kept " + sampled + " of 10000 traces; the decision travels in the flags so all hops agree");
    }
}
