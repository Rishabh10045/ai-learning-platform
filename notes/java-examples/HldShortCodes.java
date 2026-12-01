/**
 * URL shortener codes: eight random base62 symbols, made unique by the insert, not by the generator.
 * putIfAbsent stands in for INSERT under a UNIQUE index; a collision retries a bounded number of times.
 * Production draws symbols from SecureRandom. This demo passes a seeded java.util.Random so the
 * output is repeatable, and replays the same seed to force one collision on purpose.
 * Run: java notes/java-examples/HldShortCodes.java
 */
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.random.RandomGenerator;

public class HldShortCodes {
    static final String ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    static final int LENGTH = 8;
    static final int MAX_ATTEMPTS = 3;

    /** The links table: code -> destination, with code as the unique key. */
    static final class LinkStore {
        private final Map<String, String> rows = new HashMap<>();
        synchronized boolean insertIfAbsent(String code, String url) { return rows.putIfAbsent(code, url) == null; }
        synchronized Optional<String> find(String code) { return Optional.ofNullable(rows.get(code)); }
    }

    static String randomCode(RandomGenerator random) {
        StringBuilder out = new StringBuilder(LENGTH);
        for (int i = 0; i < LENGTH; i++) out.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        return out.toString();
    }

    static String shorten(LinkStore store, RandomGenerator random, String url) {
        for (int attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            String code = randomCode(random);
            if (store.insertIfAbsent(code, url)) {
                System.out.println("attempt " + attempt + ": stored " + code + " -> " + url);
                return code;
            }
            System.out.println("attempt " + attempt + ": " + code + " already taken, retrying");
        }
        throw new IllegalStateException("no free code after " + MAX_ATTEMPTS + " attempts");
    }

    public static void main(String[] args) {
        LinkStore store = new LinkStore();
        String first = shorten(store, new Random(7), "https://example.com/docs");
        // Same seed again: the first draw repeats, the insert rejects it, the retry finds a free code.
        String second = shorten(store, new Random(7), "https://example.com/pricing");

        System.out.println("GET /" + first + " -> 302 " + store.find(first).orElse("404"));
        System.out.println("GET /" + second + " -> 302 " + store.find(second).orElse("404"));
        System.out.println("GET /zzzzzzzz -> " + store.find("zzzzzzzz").map(u -> "302 " + u).orElse("404"));

        long space = 1;
        for (int i = 0; i < LENGTH; i++) space *= ALPHABET.length();
        System.out.println("62^8 = " + space + " possible codes");
        // With n codes stored, one new random draw collides with probability n / 62^8.
        System.out.printf("one new draw against 1 billion stored codes collides with p = %.6f%n", 1e9 / space);
    }
}
