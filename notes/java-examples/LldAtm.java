/**
 * ATM as a state machine: IDLE -> CARD_INSERTED -> AUTHENTICATED -> IDLE.
 * Three wrong PINs retain the card. Cash is planned from the cassette before the bank is debited,
 * and a failed dispense reverses the debit with the same transaction id. The bank is an in-memory fake.
 * Run: java notes/java-examples/LldAtm.java
 */
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;

public class LldAtm {
    enum State { IDLE, CARD_INSERTED, AUTHENTICATED }

    interface Bank {
        boolean checkPin(String card, String pin);
        String debit(String card, int amount, String txnId);   // "ok" or a reason
        void reverse(String card, int amount, String txnId);
        int balance(String card);
    }

    static final class FakeBank implements Bank {
        private final Map<String, String> pins = new LinkedHashMap<>();
        private final Map<String, Integer> balances = new LinkedHashMap<>();
        private final Map<String, Integer> applied = new LinkedHashMap<>();

        FakeBank add(String card, String pin, int balance) { pins.put(card, pin); balances.put(card, balance); return this; }
        public boolean checkPin(String card, String pin) { return pin.equals(pins.get(card)); }
        public synchronized String debit(String card, int amount, String txnId) {
            if (applied.containsKey(txnId)) return "ok";                  // retried call: same effect once
            if (balances.get(card) < amount) return "insufficient funds";
            balances.merge(card, -amount, Integer::sum);
            applied.put(txnId, amount);
            return "ok";
        }
        public synchronized void reverse(String card, int amount, String txnId) {
            if (applied.remove(txnId) != null) balances.merge(card, amount, Integer::sum);
        }
        public int balance(String card) { return balances.get(card); }
    }

    /** Notes by denomination, largest first. plan() never mutates; take() commits a plan. */
    static final class Cassette {
        private final TreeMap<Integer, Integer> notes = new TreeMap<>(java.util.Comparator.reverseOrder());
        boolean jammed;

        Cassette load(int denomination, int count) { notes.merge(denomination, count, Integer::sum); return this; }

        Map<Integer, Integer> plan(int amount) {
            Map<Integer, Integer> out = new LinkedHashMap<>();
            int left = amount;
            for (var e : notes.entrySet()) {
                int use = Math.min(left / e.getKey(), e.getValue());
                if (use > 0) { out.put(e.getKey(), use); left -= use * e.getKey(); }
            }
            return left == 0 ? out : null;
        }

        boolean take(Map<Integer, Integer> plan) {
            if (jammed) return false;
            plan.forEach((d, c) -> notes.merge(d, -c, Integer::sum));
            return true;
        }
    }

    static final class Atm {
        private final Bank bank;
        private final Cassette cassette;
        private State state = State.IDLE;
        private String card;
        private int wrongPins;
        private int txnSeq;

        Atm(Bank bank, Cassette cassette) { this.bank = bank; this.cassette = cassette; }

        synchronized String insert(String c) {
            if (state != State.IDLE) return "busy";
            card = c; wrongPins = 0; state = State.CARD_INSERTED;
            return "card " + c + " -> " + state;
        }

        synchronized String pin(String p) {
            if (state != State.CARD_INSERTED) return "pin ignored in " + state;
            if (bank.checkPin(card, p)) { state = State.AUTHENTICATED; return "pin ok -> " + state; }
            if (++wrongPins == 3) { String c = card; reset(); return "card " + c + " retained -> " + state; }
            return "wrong pin " + wrongPins + "/3";
        }

        synchronized String withdraw(int amount) {
            if (state != State.AUTHENTICATED) return "withdraw ignored in " + state;
            Map<Integer, Integer> plan = cassette.plan(amount);
            if (plan == null) return "cannot dispense " + amount;
            String txn = "T" + (++txnSeq);
            String r = bank.debit(card, amount, txn);
            if (!r.equals("ok")) return "declined " + amount + ": " + r;
            if (!cassette.take(plan)) { bank.reverse(card, amount, txn); return "dispense failed " + txn + ", reversed, balance " + bank.balance(card); }
            return "dispensed " + amount + " as " + plan + " " + txn + ", balance " + bank.balance(card);
        }

        synchronized String eject() { String c = card; reset(); return "card " + c + " ejected -> " + state; }

        private void reset() { state = State.IDLE; card = null; wrongPins = 0; }
    }

    public static void main(String[] args) {
        FakeBank bank = new FakeBank().add("C1", "1234", 10_000).add("C2", "9999", 500).add("C3", "4321", 800);
        Cassette cassette = new Cassette().load(2000, 2).load(500, 4).load(100, 10);
        Atm atm = new Atm(bank, cassette);
        System.out.println(atm.withdraw(100));
        System.out.println(atm.insert("C1"));
        System.out.println(atm.pin("0000"));
        System.out.println(atm.pin("1234"));
        System.out.println(atm.withdraw(3700));
        System.out.println(atm.withdraw(50));
        System.out.println(atm.withdraw(20_000));
        cassette.jammed = true;
        System.out.println(atm.withdraw(1000));
        cassette.jammed = false;
        System.out.println(atm.eject());
        System.out.println(atm.insert("C2"));
        System.out.println(atm.pin("9999"));
        System.out.println(atm.withdraw(1000));
        System.out.println(atm.eject());
        System.out.println(atm.insert("C3"));
        System.out.println(atm.pin("1"));
        System.out.println(atm.pin("2"));
        System.out.println(atm.pin("3"));
        System.out.println(atm.pin("4321"));
    }
}
