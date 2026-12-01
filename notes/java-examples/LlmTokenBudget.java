import java.util.*;

// Models see tokens, not words. This toy byte-pair-encoding (BPE) tokenizer learns a few merges, then shows why
// Hinglish and code cost more tokens than plain English, and how a context window budget is packed: the system
// prompt and the output reserve are fixed, retrieved chunks are ranked, and the oldest chat turns are dropped first.
public class LlmTokenBudget {
    // Merges a real tokenizer would learn from English text, in priority order.
    static final List<String> MERGES = List.of("t h", "th e", "i n", "in g", "e r", "o n", "r e", "a n", "an d", "e d", "o u", "ou r", "f u", "fu n", "fun d");

    static List<String> tokenize(String text) {
        List<String> out = new ArrayList<>();
        for (String word : text.toLowerCase().split(" ")) {
            List<String> parts = new ArrayList<>();
            for (char c : word.toCharArray()) parts.add(String.valueOf(c));
            for (String merge : MERGES) {
                String[] ab = merge.split(" ");
                for (int i = 0; i + 1 < parts.size(); i++) {
                    if (parts.get(i).equals(ab[0]) && parts.get(i + 1).equals(ab[1])) { parts.set(i, ab[0] + ab[1]); parts.remove(i + 1); i--; }
                }
            }
            out.addAll(parts);
        }
        return out;
    }

    record Piece(String name, int tokens) {}

    public static void main(String[] args) {
        for (String s : List.of("the refund and the order", "refund kab tak aayega bhai", "if(x>0){y++;}")) {
            List<String> t = tokenize(s);
            System.out.printf("%-28s words=%d tokens=%2d %s%n", "\"" + s + "\"", s.split(" ").length, t.size(), t);
        }

        int window = 8000, outputReserve = 1000, system = 400, question = 60;
        List<Piece> chunks = List.of(new Piece("chunk refund-policy (score 0.91)", 700), new Piece("chunk fees (score 0.84)", 650),
                new Piece("chunk seat-change (score 0.62)", 1100), new Piece("chunk loyalty (score 0.41)", 1400));
        Deque<Piece> history = new ArrayDeque<>();
        for (int turn = 1; turn <= 12; turn++) history.add(new Piece("turn " + turn, 450));

        int budget = window - outputReserve - system - question;
        System.out.println("\nwindow " + window + " = output reserve " + outputReserve + " + system " + system + " + question " + question + " + " + budget + " for context and history");
        int used = 0;
        List<String> kept = new ArrayList<>();
        for (Piece c : chunks) {
            if (used + c.tokens() <= budget / 2) { used += c.tokens(); kept.add(c.name()); }
            else System.out.println("  skip " + c.name() + ": retrieval share (50%) would overflow");
        }
        System.out.println("  kept " + kept + " = " + used + " tokens");
        int dropped = 0;
        while (used + history.stream().mapToInt(Piece::tokens).sum() > budget) { history.removeFirst(); dropped++; }
        int hist = history.stream().mapToInt(Piece::tokens).sum();
        System.out.println("  history: dropped the " + dropped + " oldest turns, kept " + history.peekFirst().name() + ".." + history.peekLast().name() + " = " + hist + " tokens");
        System.out.println("  prompt total " + (system + question + used + hist) + " of " + (window - outputReserve) + " allowed; " + outputReserve + " left for the answer");
        System.out.println("if the answer needs more than the reserve, the model stops early: finish reason 'length' (Spring AI category TRUNCATED)");
    }
}
