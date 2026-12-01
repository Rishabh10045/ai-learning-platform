// String pool and intern(): which strings are the same object, and why equals is the only safe comparison.
// Run: java notes/java-examples/JavaStringPool.java
public class JavaStringPool {
    static final String PREFIX = "BOOK";          // compile-time constant

    public static void main(String[] args) {
        String a = "BOOK-42";                      // literal: interned in the string pool
        String b = "BOOK-42";                      // same literal, same pooled object
        String c = new String("BOOK-42");          // new forces a separate heap object
        String d = PREFIX + "-42";                 // constant expression: folded at compile time, pooled
        String suffix = "-42";
        String e = "BOOK" + suffix;                // runtime concatenation: a new object
        String f = e.intern();                     // returns the pooled instance with the same contents

        System.out.println("a == b (two literals): " + (a == b));
        System.out.println("a == c (new String): " + (a == c));
        System.out.println("a.equals(c): " + a.equals(c));
        System.out.println("a == d (constant folding): " + (a == d));
        System.out.println("a == e (runtime concat): " + (a == e));
        System.out.println("a == e.intern(): " + (a == f));

        // Strings are immutable, so sharing them is safe: "changing" one creates a new object.
        String upper = a.toLowerCase();
        System.out.println("toLowerCase returns new object: " + (upper != a) + ", original still " + a);

        // switch on String uses hashCode + equals, never ==.
        System.out.println("switch on runtime string: " + classify(e));
    }

    static String classify(String code) {
        return switch (code) {
            case "BOOK-42" -> "matched by equals";
            default -> "no match";
        };
    }
}
