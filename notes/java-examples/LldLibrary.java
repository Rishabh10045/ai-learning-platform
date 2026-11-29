/**
 * Library: one copy, one member, borrow and return. A second borrow is rejected. Fine is zero when returned on time.
 * Not thread-safe.
 * Run: java notes/java-examples/LldLibrary.java
 * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html
 */
public class LldLibrary {
    public static void main(String[] args) {
        Library library = new Library();
        library.addBook("B1");
        library.addMember("M1");
        System.out.println(library.borrow("B1", "M1", 1));
        System.out.println(library.borrow("B1", "M1", 2));
        System.out.println(library.giveBack("B1", "M1", 5));
        System.out.println(library.borrow("B1", "M1", 6));
        System.out.println(library.giveBack("B1", "M1", 20));
    }
}

final class Library {
    private final java.util.Set<String> books = new java.util.HashSet<>();
    private final java.util.Set<String> members = new java.util.HashSet<>();
    private final java.util.Map<String, Loan> loans = new java.util.HashMap<>();

    void addBook(String id) { books.add(id); }
    void addMember(String id) { members.add(id); }

    String borrow(String book, String member, int day) {
        if (!books.contains(book) || !members.contains(member)) return "unknown";
        if (loans.containsKey(book)) return "already out " + book;
        loans.put(book, new Loan(member, day + 7));
        return "borrowed " + book + " due " + (day + 7);
    }

    String giveBack(String book, String member, int day) {
        Loan loan = loans.get(book);
        if (loan == null || !loan.member.equals(member)) return "not borrowed " + book;
        int fine = Math.max(0, day - loan.due);
        loans.remove(book);
        return "returned " + book + " fine " + fine;
    }

    static final class Loan {
        final String member;
        final int due;
        Loan(String member, int due) { this.member = member; this.due = due; }
    }
}
