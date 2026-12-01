/**
 * Structural patterns: adapter, decorator, protection proxy, facade, composite.
 * The proxy here is a GoF protection proxy. Day 47's Spring transactional proxy is a different mechanism.
 * Run: java notes/java-examples/LldStructural.java
 * Java Language Specification 21, interfaces: https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html
 */
import java.util.List;

public class LldStructural {
    public static void main(String[] args) {
        EmailApi email = new EmailApi();
        SmsApi sms = new SmsApi();
        Notifier emailChannel = new EmailAdapter(email);
        Notifier smsChannel = new SmsAdapter(sms);
        System.out.println(emailChannel.send("A1"));
        System.out.println(smsChannel.send("A1"));

        Notifier logged = new LoggingDecorator(emailChannel);
        System.out.println(logged.send("A2"));

        SeatDoor door = new SeatDoor();
        System.out.println(new ProtectionProxy(door, false).open("U2"));
        System.out.println(new ProtectionProxy(door, true).open("U1"));

        System.out.println(new BookingFacade(emailChannel).book("U1", "A1"));

        SeatLeaf a1 = new SeatLeaf("A1");
        SeatLeaf a2 = new SeatLeaf("A2");
        SeatGroup row = new SeatGroup("row-A", List.of(a1, a2));
        System.out.println("free " + row.free());
        a1.take();
        System.out.println("free " + row.free());
        System.out.println("leaf " + a2.free());
    }
}

interface Notifier { String send(String seatId); }

final class EmailApi { String sendEmail(String seatId) { return "email " + seatId; } }
final class SmsApi { String push(String seatId) { return "sms " + seatId; } }

final class EmailAdapter implements Notifier {
    private final EmailApi api;
    EmailAdapter(EmailApi api) { this.api = api; }
    public String send(String seatId) { return api.sendEmail(seatId); }
}

final class SmsAdapter implements Notifier {
    private final SmsApi api;
    SmsAdapter(SmsApi api) { this.api = api; }
    public String send(String seatId) { return api.push(seatId); }
}

final class LoggingDecorator implements Notifier {
    private final Notifier inner;
    LoggingDecorator(Notifier inner) { this.inner = inner; }
    public String send(String seatId) { return "log " + inner.send(seatId); }
}

final class SeatDoor { String open(String user) { return "opened " + user; } }

/** GoF protection proxy. Not Spring's transactional proxy. */
final class ProtectionProxy {
    private final SeatDoor door;
    private final boolean allowed;
    ProtectionProxy(SeatDoor door, boolean allowed) { this.door = door; this.allowed = allowed; }
    String open(String user) { return allowed ? door.open(user) : "denied " + user; }
}

final class BookingFacade {
    private final Notifier notifier;
    BookingFacade(Notifier notifier) { this.notifier = notifier; }
    String book(String user, String seatId) { return "booked " + user + " " + notifier.send(seatId); }
}

interface SeatNode { int free(); }

final class SeatLeaf implements SeatNode {
    private final String id;
    private boolean taken;
    SeatLeaf(String id) { this.id = id; }
    void take() { taken = true; }
    public int free() { return taken ? 0 : 1; }
    String id() { return id; }
}

final class SeatGroup implements SeatNode {
    private final String name;
    private final List<SeatNode> children;
    SeatGroup(String name, List<SeatNode> children) { this.name = name; this.children = children; }
    public int free() {
        int n = 0;
        for (SeatNode child : children) n += child.free();
        return n;
    }
    String name() { return name; }
}
