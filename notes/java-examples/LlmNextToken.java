import java.util.*;

// LLM basics in one file: text becomes token ids, a model scores every possible next token, and generation is a loop
// that appends one token at a time. "Training" changes the weights from examples; "inference" only reads them.
// The model here is a tiny bigram table (next-token counts), not a transformer, but the loop is the same shape.
// Run: java notes/java-examples/LlmNextToken.java
public class LlmNextToken {
    // A toy sub-word vocabulary. Real tokenizers (BPE, SentencePiece) learn ~100k pieces from data, and like here
    // most word pieces carry their leading space (" seat"), so a space is rarely a token of its own.
    static final List<String> VOCAB = List.of("<end>", " ", "book", " book", "ing", "s", " seat", " show", " the", "confirm", "ed", " your");

    // Greedy longest-match tokenization: always take the longest vocabulary piece that matches next.
    static List<Integer> encode(String text) {
        List<Integer> ids = new ArrayList<>();
        int i = 0;
        while (i < text.length()) {
            int best = -1, bestLen = 0;
            for (int id = 1; id < VOCAB.size(); id++) {
                String piece = VOCAB.get(id);
                if (piece.length() > bestLen && text.startsWith(piece, i)) { best = id; bestLen = piece.length(); }
            }
            if (best < 0) throw new IllegalArgumentException("no token for '" + text.charAt(i) + "'");
            ids.add(best);
            i += bestLen;
        }
        return ids;
    }

    static String decode(List<Integer> ids) {
        StringBuilder sb = new StringBuilder();
        for (int id : ids) sb.append(VOCAB.get(id));
        return sb.toString();
    }

    // "Weights": counts[a][b] = how often token b followed token a in the training text.
    static final int[][] counts = new int[VOCAB.size()][VOCAB.size()];

    // Training: read examples and update the weights. This is the expensive, offline part.
    static void train(String text) {
        List<Integer> ids = new ArrayList<>(encode(text));
        ids.add(0); // <end>
        for (int k = 0; k + 1 < ids.size(); k++) counts[ids.get(k)][ids.get(k + 1)]++;
    }

    // Inference step: turn the scores for the next token into probabilities (softmax over log-counts / temperature).
    static double[] nextTokenProbabilities(int last, double temperature) {
        double[] logits = new double[VOCAB.size()];
        for (int b = 0; b < logits.length; b++) logits[b] = counts[last][b] == 0 ? Double.NEGATIVE_INFINITY : Math.log(counts[last][b]);
        double max = Arrays.stream(logits).max().orElseThrow(), sum = 0;
        double[] p = new double[logits.length];
        for (int b = 0; b < p.length; b++) { p[b] = Math.exp((logits[b] - max) / temperature); sum += p[b]; }
        for (int b = 0; b < p.length; b++) p[b] /= sum;
        return p;
    }

    // Greedy decoding: append the most likely token until <end> or the output limit (max tokens).
    static List<Integer> generate(List<Integer> prompt, int maxNewTokens) {
        List<Integer> out = new ArrayList<>(prompt);
        for (int step = 0; step < maxNewTokens; step++) {
            double[] p = nextTokenProbabilities(out.get(out.size() - 1), 1.0);
            int best = 0;
            for (int b = 1; b < p.length; b++) if (p[b] > p[best]) best = b;
            if (best == 0) break;
            out.add(best);
        }
        return out;
    }

    static String top(double[] p, int k) {
        Integer[] order = new Integer[p.length];
        for (int i = 0; i < p.length; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> Double.compare(p[b], p[a]));
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < k && p[order[i]] > 0; i++) sb.append(String.format("'%s'=%.2f ", VOCAB.get(order[i]), p[order[i]]));
        return sb.toString().trim();
    }

    public static void main(String[] args) {
        List<Integer> ids = encode("booking seats");
        System.out.println("tokens for 'booking seats': " + ids + " = " + ids.stream().map(i -> "'" + VOCAB.get(i) + "'").toList());
        System.out.println("characters " + "booking seats".length() + ", tokens " + ids.size());

        // Training corpus: the only knowledge this model will ever have.
        for (String line : List.of("confirm your seats", "confirm your seats", "confirm your booking", "book the show", "book the seats"))
            train(line);
        System.out.println("trained on 5 lines; weights are now frozen");

        int your = VOCAB.indexOf(" your");
        System.out.println("after 'your' (T=1.0): " + top(nextTokenProbabilities(your, 1.0), 3));
        System.out.println("after 'your' (T=0.5): " + top(nextTokenProbabilities(your, 0.5), 3));
        System.out.println("after 'your' (T=2.0): " + top(nextTokenProbabilities(your, 2.0), 3));

        List<Integer> out = generate(encode("confirm"), 10);
        System.out.println("generate('confirm'): '" + decode(out) + "' (" + (out.size() - 1) + " new tokens, one model call each)");
        List<Integer> cut = generate(encode("confirm"), 2);
        System.out.println("max 2 new tokens: '" + decode(cut) + "' (stopped by the output limit, not by <end>)");

        // Inference never learns: a fact absent from training data cannot appear, only plausible continuations.
        int show = VOCAB.indexOf(" show");
        System.out.println("after 'show': " + top(nextTokenProbabilities(show, 1.0), 2) + " (seen only before <end>)");
    }
}
