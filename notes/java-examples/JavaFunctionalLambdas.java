import java.util.*;
import java.util.function.*;

// Functional interfaces, composition, the four kinds of method reference, captures and checked exceptions.
// Run: java notes/java-examples/JavaFunctionalLambdas.java
public class JavaFunctionalLambdas {
    @FunctionalInterface
    interface PriceRule { int apply(int paise); }            // one abstract method = functional interface

    @FunctionalInterface
    interface CheckedFunction<T, R> { R apply(T t) throws Exception; }

    static <T, R> Function<T, R> unchecked(CheckedFunction<T, R> f) {
        return t -> {
            try { return f.apply(t); } catch (Exception e) { throw new IllegalStateException(e.getMessage(), e); }
        };
    }

    static int parseSeats(String s) throws Exception {
        if (s.isBlank()) throw new Exception("blank seat count");
        return Integer.parseInt(s.trim());
    }

    public static void main(String[] args) {
        PriceRule gst = p -> p * 118 / 100;
        PriceRule coupon = p -> Math.max(0, p - 5000);
        System.out.println("custom functional interface: " + gst.apply(coupon.apply(50000)));

        Function<Integer, Integer> addFee = p -> p + 2000;
        Function<Integer, Integer> applyGst = p -> p * 118 / 100;
        System.out.println("andThen (fee, then GST): " + addFee.andThen(applyGst).apply(10000));
        System.out.println("compose (GST, then fee): " + addFee.compose(applyGst).apply(10000));

        Predicate<String> vip = s -> s.startsWith("V");
        Predicate<String> front = s -> s.endsWith("1");
        System.out.println("and/negate: " + List.of("V1", "V2", "A1").stream().filter(vip.and(front.negate())).toList());

        Supplier<List<String>> fresh = ArrayList::new;                 // constructor reference
        BiFunction<String, String, Boolean> eq = String::equalsIgnoreCase; // instance method of an arbitrary object
        String prefix = "SEAT-";
        Function<String, String> label = prefix::concat;                // instance method of a particular object
        Function<String, Integer> parse = Integer::parseInt;            // static method
        List<String> out = fresh.get();
        out.add(label.apply("A1"));
        System.out.println("method refs: " + out + " " + eq.apply("a1", "A1") + " " + (parse.apply("41") + 1));

        int base = 100;                      // effectively final: may be captured
        // base++;                           // would not compile: "local variables referenced from a lambda must be final or effectively final"
        IntUnaryOperator plusBase = x -> x + base;
        System.out.println("captured effectively final local: " + plusBase.applyAsInt(5));

        Function<String, Integer> safe = unchecked(JavaFunctionalLambdas::parseSeats);
        System.out.println("checked exception wrapped: " + safe.apply(" 3 "));
        try { safe.apply(" "); } catch (IllegalStateException e) { System.out.println("wrapped failure: " + e.getMessage()); }

        Runnable anon = new Runnable() { public void run() { System.out.println("anonymous class: this is the anonymous object, its simple name is empty = " + this.getClass().getSimpleName().isEmpty()); } };
        anon.run();
        Runnable lambda = () -> System.out.println("lambda: this would be the enclosing instance; a lambda creates no new scope for this");
        lambda.run();
        UnaryOperator<String> upper = String::toUpperCase;
        System.out.println("UnaryOperator: " + upper.apply("pune"));
    }
}
