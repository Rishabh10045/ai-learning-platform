/**
 * Vending machine: cash in, select, dispense or refund. Inventory and price live on the machine, not the UI.
 * Not thread-safe.
 * Run: java notes/java-examples/LldVending.java
 * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html
 */
public class LldVending {
    public static void main(String[] args) {
        Machine machine = new Machine();
        machine.stock("A1", 10, 1);
        System.out.println(machine.insert(5));
        System.out.println(machine.select("A1"));
        System.out.println(machine.insert(10));
        System.out.println(machine.select("A1"));
        System.out.println(machine.select("A1"));
        System.out.println("credit " + machine.credit());
    }
}

final class Machine {
    private String code;
    private int price;
    private int stock;
    private int credit;

    void stock(String code, int price, int stock) {
        this.code = code;
        this.price = price;
        this.stock = stock;
    }

    String insert(int coins) {
        if (coins <= 0) return "rejected coins";
        credit += coins;
        return "credit " + credit;
    }

    String select(String want) {
        if (!want.equals(code)) return "unknown " + want;
        if (stock <= 0) {
            int back = credit;
            credit = 0;
            return "empty refund " + back;
        }
        if (credit < price) return "need " + (price - credit);
        credit -= price;
        stock--;
        int change = credit;
        credit = 0;
        return "dispense " + want + " change " + change;
    }

    int credit() { return credit; }
}
