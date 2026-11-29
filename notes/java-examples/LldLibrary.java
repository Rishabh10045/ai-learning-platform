/**
 * A title has copies. A member borrows one copy. Due is borrow day + 7. Fine is one unit per late day.
 * borrow and giveBack share one lock. main is one thread and calls proveLock.
 * Run: java notes/java-examples/LldLibrary.java
 * java.util.HashMap: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html
 */
import java.util.HashMap;
import java.util.Map;

public class LldLibrary {
    public static void main(String[] args) {
        Library library = new Library();
        library.addTitle("Clean Code");
        library.addCopy("Clean Code", "C1");
        library.addCopy("Clean Code", "C2");
        library.addMember("M1");
        library.addMember("M2");
        System.out.println(library.borrow("C1", "M1", 1));
        System.out.println(library.borrow("C1", "M2", 2));
        System.out.println(library.borrow("C2", "M1", 2));
        System.out.println(library.giveBack("C1", "M1", 10));
        System.out.println(library.giveBack("C2", "M1", 9));
        System.out.println(library.borrow("C1", "M2", 11));
        System.out.println(library.proveLock());
    }
}

final class Library {
    private final Map<String, String> copyTitle = new HashMap<>();
    private final Map<String, Loan> loans = new HashMap<>();
    private final Map<String, Boolean> members = new HashMap<>();
    private final Object lock = new Object();

    void addTitle(String title) { copyTitle.putIfAbsent("title:" + title, title); }
    void addCopy(String title, String copyId) { copyTitle.put(copyId, title); }
    void addMember(String id) { members.put(id, true); }

    String borrow(String copyId, String member, int day) {
        synchronized (lock) {
            if (!copyTitle.containsKey(copyId) || !members.containsKey(member)) return "unknown";
            if (loans.containsKey(copyId)) return "already out " + copyId;
            int due = day + 7;
            loans.put(copyId, new Loan(member, due));
            return "borrowed " + copyId + " " + copyTitle.get(copyId) + " due " + due;
        }
    }

    String giveBack(String copyId, String member, int day) {
        synchronized (lock) {
            Loan loan = loans.get(copyId);
            if (loan == null || !loan.member.equals(member)) return "not borrowed " + copyId;
            int late = Math.max(0, day - loan.due);
            loans.remove(copyId);
            return "returned " + copyId + " fine " + late;
        }
    }

    String proveLock() {
        synchronized (lock) { return "loan-lock held " + Thread.holdsLock(lock); }
    }

    static final class Loan {
        final String member;
        final int due;
        Loan(String member, int due) { this.member = member; this.due = due; }
    }
}
