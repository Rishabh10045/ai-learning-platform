/**
 * Equal, exact and percent splits, then simplify debts. Amounts are integer paise.
 * This is not notes/java-examples/ExpenseSplit.java. add is synchronized. main is one thread and calls proveLock.
 * Run: java notes/java-examples/LldSplitwise.java
 * BigDecimal, if you leave integers: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/math/BigDecimal.html
 */
import java.util.Arrays;
import java.util.Comparator;

public class LldSplitwise {
    public static void main(String[] args) {
        Ledger ledger = new Ledger("A", "B", "C");
        ledger.add(Split.equal("A", 90, "A", "B", "C"));
        ledger.add(Split.exact("B", 50, new String[] {"A", "C"}, new int[] {20, 30}));
        try {
            ledger.add(Split.percent("C", 100, new String[] {"A", "B"}, new int[] {30, 30}));
            System.out.println("percent accepted");
        } catch (IllegalArgumentException ex) {
            System.out.println("percent rejected");
        }
        ledger.add(Split.percent("C", 100, new String[] {"A", "B"}, new int[] {25, 75}));
        System.out.println("net " + ledger.netLine());
        for (String line : ledger.simplify()) System.out.println(line);
        System.out.println(ledger.proveLock());
    }
}

final class Split {
    final String payer;
    final int amount;
    final String[] people;
    final int[] shares;

    private Split(String payer, int amount, String[] people, int[] shares) {
        this.payer = payer;
        this.amount = amount;
        this.people = people;
        this.shares = shares;
    }

    static Split equal(String payer, int amount, String... people) {
        if (people.length == 0 || amount % people.length != 0) throw new IllegalArgumentException("equal split remainder");
        int each = amount / people.length;
        int[] shares = new int[people.length];
        Arrays.fill(shares, each);
        return new Split(payer, amount, people, shares);
    }

    static Split exact(String payer, int amount, String[] people, int[] shares) {
        int sum = 0;
        for (int share : shares) sum += share;
        if (sum != amount) throw new IllegalArgumentException("exact shares");
        return new Split(payer, amount, people, shares);
    }

    static Split percent(String payer, int amount, String[] people, int[] percents) {
        int sum = 0;
        for (int percent : percents) sum += percent;
        if (sum != 100) throw new IllegalArgumentException("percent");
        int[] shares = new int[people.length];
        int used = 0;
        for (int i = 0; i < people.length; i++) {
            shares[i] = amount * percents[i] / 100;
            used += shares[i];
        }
        if (used != amount) throw new IllegalArgumentException("percent remainder");
        return new Split(payer, amount, people, shares);
    }
}

final class Ledger {
    private final String[] names;
    private final int[] net;
    private final Object lock = new Object();

    Ledger(String... names) {
        this.names = names;
        this.net = new int[names.length];
    }

    void add(Split split) {
        synchronized (lock) {
            addNet(split.payer, split.amount);
            for (int i = 0; i < split.people.length; i++) addNet(split.people[i], -split.shares[i]);
        }
    }

    private void addNet(String name, int delta) {
        for (int i = 0; i < names.length; i++) if (names[i].equals(name)) { net[i] += delta; return; }
        throw new IllegalArgumentException(name);
    }

    String netLine() {
        synchronized (lock) {
            StringBuilder out = new StringBuilder();
            for (int i = 0; i < names.length; i++) {
                if (i > 0) out.append(' ');
                out.append(names[i]).append('=').append(net[i]);
            }
            return out.toString();
        }
    }

    java.util.List<String> simplify() {
        synchronized (lock) {
            record Party(String name, int amount) {}
            java.util.List<Party> creditors = new java.util.ArrayList<>();
            java.util.List<Party> debtors = new java.util.ArrayList<>();
            for (int i = 0; i < names.length; i++) {
                if (net[i] > 0) creditors.add(new Party(names[i], net[i]));
                else if (net[i] < 0) debtors.add(new Party(names[i], -net[i]));
            }
            creditors.sort(Comparator.comparing(Party::name));
            debtors.sort(Comparator.comparing(Party::name));
            java.util.List<String> lines = new java.util.ArrayList<>();
            int i = 0, j = 0;
            int[] credit = creditors.stream().mapToInt(Party::amount).toArray();
            int[] debt = debtors.stream().mapToInt(Party::amount).toArray();
            while (i < creditors.size() && j < debtors.size()) {
                int pay = Math.min(credit[i], debt[j]);
                lines.add(debtors.get(j).name + " pays " + pay + " to " + creditors.get(i).name);
                credit[i] -= pay;
                debt[j] -= pay;
                if (credit[i] == 0) i++;
                if (debt[j] == 0) j++;
            }
            return lines;
        }
    }

    String proveLock() {
        synchronized (lock) { return "ledger-lock held " + Thread.holdsLock(lock); }
    }
}
