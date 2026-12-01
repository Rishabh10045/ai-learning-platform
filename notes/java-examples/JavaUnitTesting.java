import java.util.*;
import java.util.function.*;

// Unit testing without a framework so it runs anywhere: Arrange-Act-Assert, a hand-written fake for a dependency,
// a stub with a controllable clock, and checking an exception. JUnit 5 + AssertJ + Mockito do the same with less code.
public class JavaUnitTesting {
    interface PaymentGateway { boolean charge(String user, long paise); }
    interface Clock { long nowMinutes(); }
    static class HoldService {
        final Map<String, Long> holds = new HashMap<>(); final PaymentGateway gateway; final Clock clock;
        HoldService(PaymentGateway g, Clock c) { gateway = g; clock = c; }
        void hold(String seat) { if (holds.containsKey(seat) && clock.nowMinutes() - holds.get(seat) < 10) throw new IllegalStateException("seat held: " + seat); holds.put(seat, clock.nowMinutes()); }
        String confirm(String user, String seat, long paise) {
            if (!holds.containsKey(seat)) throw new IllegalStateException("no hold for " + seat);
            if (clock.nowMinutes() - holds.get(seat) >= 10) { holds.remove(seat); return "EXPIRED"; }
            return gateway.charge(user, paise) ? "CONFIRMED" : "PAYMENT_FAILED";
        }
    }
    static class FakeGateway implements PaymentGateway {                  // records calls, like a Mockito spy/verify
        final List<String> calls = new ArrayList<>(); boolean approve = true;
        public boolean charge(String u, long p) { calls.add(u + ":" + p); return approve; }
    }
    static class ManualClock implements Clock { long now = 0; public long nowMinutes() { return now; } }

    static int passed = 0, failed = 0;
    static void test(String name, Runnable body) {
        try { body.run(); passed++; System.out.println("PASS " + name); }
        catch (AssertionError | RuntimeException e) { failed++; System.out.println("FAIL " + name + ": " + e.getMessage()); }
    }
    static void assertEquals(Object want, Object got) { if (!Objects.equals(want, got)) throw new AssertionError("expected " + want + " but was " + got); }
    static void assertThrows(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) { if (type.isInstance(t)) return; throw new AssertionError("wrong exception " + t); }
        throw new AssertionError("expected " + type.getSimpleName());
    }

    public static void main(String[] args) {
        test("confirm within 10 minutes charges once", () -> {
            FakeGateway g = new FakeGateway(); ManualClock c = new ManualClock(); HoldService s = new HoldService(g, c);   // arrange
            s.hold("A1"); c.now = 9;
            String result = s.confirm("deepak", "A1", 50000);                                                          // act
            assertEquals("CONFIRMED", result); assertEquals(List.of("deepak:50000"), g.calls);                        // assert
        });
        test("hold expires at exactly 10 minutes and payment is not attempted", () -> {
            FakeGateway g = new FakeGateway(); ManualClock c = new ManualClock(); HoldService s = new HoldService(g, c);
            s.hold("A1"); c.now = 10;
            assertEquals("EXPIRED", s.confirm("deepak", "A1", 50000)); assertEquals(0, g.calls.size());
        });
        test("second hold on a held seat is rejected", () -> {
            HoldService s = new HoldService(new FakeGateway(), new ManualClock()); s.hold("A1");
            assertThrows(IllegalStateException.class, () -> s.hold("A1"));
        });
        test("declined payment is reported", () -> {
            FakeGateway g = new FakeGateway(); g.approve = false; HoldService s = new HoldService(g, new ManualClock()); s.hold("B2");
            assertEquals("PAYMENT_FAILED", s.confirm("ravi", "B2", 100));
        });
        test("deliberately wrong expectation shows a clear failure message", () -> assertEquals("CONFIRMED", "EXPIRED"));
        System.out.println(passed + " passed, " + failed + " failed");
    }
}
