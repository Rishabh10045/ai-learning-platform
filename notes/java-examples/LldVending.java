/**
 * Vending machine with state objects: idle, has-credit, and a sold-out select that refunds.
 * insert, select and returnCoins are synchronized. main is one thread and calls proveLock.
 * Run: java notes/java-examples/LldVending.java
 * Sealed classes: https://docs.oracle.com/en/java/javase/21/language/sealed-classes-and-interfaces.html
 */
public class LldVending {
    public static void main(String[] args) {
        Machine machine = new Machine();
        machine.stock("A1", 10, 1);
        System.out.println(machine.insert(10));
        System.out.println(machine.select("A1"));
        System.out.println(machine.insert(5));
        System.out.println(machine.select("A1"));
        System.out.println(machine.select("B1"));
        System.out.println(machine.returnCoins());
        System.out.println(machine.proveLock());
    }
}

interface VendState {
    String name();
    String insert(Machine machine, int coins);
    String select(Machine machine, String code);
    String returnCoins(Machine machine);
}

final class Idle implements VendState {
    public String name() { return "idle"; }
    public String insert(Machine machine, int coins) {
        if (coins <= 0) return "reject coins";
        machine.addCredit(coins);
        machine.become(Machine.HAS_CREDIT);
        return "credit " + machine.credit();
    }
    public String select(Machine machine, String code) { return "need money"; }
    public String returnCoins(Machine machine) { return "credit 0"; }
}

final class HasCredit implements VendState {
    public String name() { return "has-credit"; }
    public String insert(Machine machine, int coins) {
        if (coins <= 0) return "reject coins";
        machine.addCredit(coins);
        return "credit " + machine.credit();
    }
    public String select(Machine machine, String code) {
        if (!machine.known(code)) return "unknown " + code;
        if (machine.stock(code) <= 0) {
            int back = machine.takeCredit();
            machine.become(Machine.IDLE);
            return "sold-out refund " + back;
        }
        if (machine.credit() < machine.price(code)) return "need " + (machine.price(code) - machine.credit());
        int change = machine.takeCredit() - machine.price(code);
        machine.takeOne(code);
        machine.become(Machine.IDLE);
        return "dispense " + code + " change " + change;
    }
    public String returnCoins(Machine machine) {
        int back = machine.takeCredit();
        machine.become(Machine.IDLE);
        return "refund " + back;
    }
}

final class Machine {
    static final VendState IDLE = new Idle();
    static final VendState HAS_CREDIT = new HasCredit();
    private final Object lock = new Object();
    private VendState state = IDLE;
    private String code;
    private int price;
    private int stock;
    private int credit;

    void stock(String code, int price, int stock) {
        this.code = code;
        this.price = price;
        this.stock = stock;
    }

    String insert(int coins) { synchronized (lock) { return state.insert(this, coins); } }
    String select(String code) { synchronized (lock) { return state.select(this, code); } }
    String returnCoins() { synchronized (lock) { return state.returnCoins(this); } }

    void become(VendState next) { state = next; }
    void addCredit(int coins) { credit += coins; }
    int credit() { return credit; }
    int takeCredit() { int n = credit; credit = 0; return n; }
    boolean known(String want) { return want.equals(code); }
    int stock(String want) { return known(want) ? stock : 0; }
    int price(String want) { return price; }
    void takeOne(String want) { stock--; }

    String proveLock() {
        synchronized (lock) { return "vend-lock held " + Thread.holdsLock(lock); }
    }
}
