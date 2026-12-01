import java.util.*;

// Optional as a return type: map/flatMap/filter chains, orElse versus orElseGet, and orElseThrow.
// Run: java notes/java-examples/JavaOptionalUse.java
public class JavaOptionalUse {
    record Address(String city) {}
    record User(String id, Address address, String coupon) {
        Optional<Address> addressOpt() { return Optional.ofNullable(address); }
    }

    static final Map<String, User> USERS = Map.of(
        "u1", new User("u1", new Address("Pune"), "DIWALI10"),
        "u2", new User("u2", null, null));
    static int defaultsBuilt = 0;

    static Optional<User> findUser(String id) { return Optional.ofNullable(USERS.get(id)); }

    static String expensiveDefault() { defaultsBuilt++; return "Bengaluru"; }

    public static void main(String[] args) {
        // map + flatMap: no null checks, no NullPointerException.
        for (String id : List.of("u1", "u2", "u9")) {
            String city = findUser(id).flatMap(User::addressOpt).map(Address::city).orElse("unknown");
            System.out.println(id + " city=" + city);
        }

        // orElse evaluates its argument every time; orElseGet only when the Optional is empty.
        findUser("u1").map(u -> u.address().city()).orElse(expensiveDefault());
        System.out.println("orElse on a present value built defaults: " + defaultsBuilt);
        defaultsBuilt = 0;
        findUser("u1").map(u -> u.address().city()).orElseGet(JavaOptionalUse::expensiveDefault);
        System.out.println("orElseGet on a present value built defaults: " + defaultsBuilt);

        // filter keeps the value only if the predicate holds.
        boolean festive = findUser("u1").map(User::coupon).filter(c -> c.startsWith("DIWALI")).isPresent();
        System.out.println("u1 has a festive coupon: " + festive);

        // orElseThrow for "must exist" lookups gives a clear domain error.
        try {
            findUser("u9").orElseThrow(() -> new NoSuchElementException("user u9 not found"));
        } catch (NoSuchElementException ex) {
            System.out.println("orElseThrow: " + ex.getMessage());
        }

        // Optional.of(null) fails fast; ofNullable is for values that may be absent.
        try { Optional.of(null); } catch (NullPointerException ex) { System.out.println("Optional.of(null) throws NullPointerException"); }

        // Streams of Optionals: flatMap(Optional::stream) drops the empty ones.
        List<String> coupons = List.of("u1", "u2", "u9").stream()
            .map(JavaOptionalUse::findUser).flatMap(Optional::stream)
            .map(u -> Optional.ofNullable(u.coupon())).flatMap(Optional::stream).toList();
        System.out.println("coupons=" + coupons);
    }
}
