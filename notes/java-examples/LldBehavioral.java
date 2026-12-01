/**
 * Behavioral patterns in one JVM: strategy, observer, command, state, chain, template method, iterator.
 * SeatMachine delegates hold, confirm and cancel to EmptyState, HeldState or BookedState.
 * Report.render() is final, so a subclass cannot reorder the skeleton.
 * The iterator is a hand-written cursor. It is not java.util.stream.Stream from day 6.
 * Run: java notes/java-examples/LldBehavioral.java
 * Java Language Specification 21, classes: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html
 */
import java.util.ArrayList;
import java.util.List;

public class LldBehavioral {
    public static void main(String[] args) {
        System.out.println("hold " + new HoldService(new FixedHold(5)).minutes());
        System.out.println("hold " + new HoldService(new FixedHold(15)).minutes());

        SeatTopic topic = new SeatTopic();
        List<String> heard = new ArrayList<>();
        topic.subscribe(seat -> heard.add("mail " + seat));
        topic.subscribe(seat -> heard.add("audit " + seat));
        topic.booked("A1");
        heard.forEach(System.out::println);

        SeatMemory memory = new SeatMemory();
        BookCommand command = new BookCommand(memory, "U1");
        System.out.println("do " + command.execute());
        System.out.println("owner " + memory.owner());
        System.out.println("undo " + command.undo());
        System.out.println("owner " + memory.owner());

        SeatMachine machine = new SeatMachine();
        System.out.println(machine.hold("U1"));
        System.out.println(machine.confirm());
        System.out.println(machine.hold("U2"));
        System.out.println(machine.cancel());
        System.out.println(new SeatMachine().confirm());

        Checker chain = new UserChecker(new SeatChecker(null));
        System.out.println(chain.check("", "A1"));
        System.out.println(chain.check("U1", ""));
        System.out.println(chain.check("U1", "A1"));

        System.out.println(new SoldReport().render());

        SeatCursor cursor = new SeatCursor(List.of("A1", "A2"));
        while (cursor.hasNext()) System.out.println("next " + cursor.next());
    }
}

interface HoldPolicy { int minutes(); }
final class FixedHold implements HoldPolicy {
    private final int minutes;
    FixedHold(int minutes) { this.minutes = minutes; }
    public int minutes() { return minutes; }
}
final class HoldService {
    private final HoldPolicy policy;
    HoldService(HoldPolicy policy) { this.policy = policy; }
    int minutes() { return policy.minutes(); }
}

interface SeatListener { void onBooked(String seatId); }
final class SeatTopic {
    private final List<SeatListener> listeners = new ArrayList<>();
    void subscribe(SeatListener listener) { listeners.add(listener); }
    void booked(String seatId) { for (SeatListener listener : listeners) listener.onBooked(seatId); }
}

final class SeatMemory {
    private String owner;
    String owner() { return owner == null ? "null" : owner; }
    void setOwner(String owner) { this.owner = owner; }
    boolean isFree() { return owner == null; }
}
final class BookCommand {
    private final SeatMemory memory;
    private final String user;
    private String previous;
    BookCommand(SeatMemory memory, String user) { this.memory = memory; this.user = user; }
    boolean execute() {
        if (!memory.isFree()) return false;
        previous = null;
        memory.setOwner(user);
        return true;
    }
    boolean undo() {
        memory.setOwner(previous);
        return true;
    }
}

interface SeatState {
    String name();
    String hold(SeatMachine machine, String user);
    String confirm(SeatMachine machine);
    String cancel(SeatMachine machine);
}

final class EmptyState implements SeatState {
    public String name() { return "empty"; }
    public String hold(SeatMachine machine, String user) {
        machine.move(SeatMachine.HELD, user);
        return "held " + user;
    }
    public String confirm(SeatMachine machine) { return "reject confirm from empty"; }
    public String cancel(SeatMachine machine) { return "reject cancel from empty"; }
}

final class HeldState implements SeatState {
    public String name() { return "held"; }
    public String hold(SeatMachine machine, String user) { return "reject hold from held"; }
    public String confirm(SeatMachine machine) {
        machine.move(SeatMachine.BOOKED, machine.holder());
        return "booked " + machine.holder();
    }
    public String cancel(SeatMachine machine) {
        machine.move(SeatMachine.EMPTY, null);
        return "cancelled to empty";
    }
}

final class BookedState implements SeatState {
    public String name() { return "booked"; }
    public String hold(SeatMachine machine, String user) { return "reject hold from booked"; }
    public String confirm(SeatMachine machine) { return "reject confirm from booked"; }
    public String cancel(SeatMachine machine) { return "reject cancel from booked"; }
}

final class SeatMachine {
    static final SeatState EMPTY = new EmptyState();
    static final SeatState HELD = new HeldState();
    static final SeatState BOOKED = new BookedState();
    private SeatState state = EMPTY;
    private String holder;

    String hold(String user) { return state.hold(this, user); }
    String confirm() { return state.confirm(this); }
    String cancel() { return state.cancel(this); }
    String holder() { return holder; }
    void move(SeatState next, String nextHolder) {
        state = next;
        holder = nextHolder;
    }
}

abstract class Checker {
    private final Checker next;
    Checker(Checker next) { this.next = next; }
    final String check(String user, String seat) {
        String reason = probe(user, seat);
        if (reason != null) return reason;
        return next == null ? "ok" : next.check(user, seat);
    }
    abstract String probe(String user, String seat);
}
final class UserChecker extends Checker {
    UserChecker(Checker next) { super(next); }
    String probe(String user, String seat) { return user == null || user.isBlank() ? "blank user" : null; }
}
final class SeatChecker extends Checker {
    SeatChecker(Checker next) { super(next); }
    String probe(String user, String seat) { return seat == null || seat.isBlank() ? "blank seat" : null; }
}

abstract class Report {
    final String render() { return header() + " " + body(); }
    abstract String header();
    abstract String body();
}
final class SoldReport extends Report {
    String header() { return "sold"; }
    String body() { return "A1"; }
}

final class SeatCursor {
    private final List<String> seats;
    private int index;
    SeatCursor(List<String> seats) { this.seats = seats; }
    boolean hasNext() { return index < seats.size(); }
    String next() { return seats.get(index++); }
}
