import java.util.*;

// How temperature, top-k and top-p change the next-token choice. The model outputs a score (logit) per candidate
// token; softmax(logit / T) turns scores into probabilities. Low T sharpens the distribution, high T flattens it.
// Top-k keeps the k best tokens; top-p keeps the smallest set whose probabilities add up to p. None of this makes
// an answer true: the wrong token "2 days" stays possible whenever it is in the candidate set.
public class LlmSampling {
    static final String[] TOKENS = { "5-7 days", "7 days", "a week", "2 days", "instantly" };
    static final double[] LOGITS = { 4.0, 3.2, 2.8, 1.5, 0.2 };

    static double[] softmax(double t) {
        double max = Arrays.stream(LOGITS).max().orElseThrow(), sum = 0;
        double[] p = new double[LOGITS.length];
        for (int i = 0; i < p.length; i++) { p[i] = Math.exp((LOGITS[i] - max) / t); sum += p[i]; }
        for (int i = 0; i < p.length; i++) p[i] /= sum;
        return p;
    }

    static String show(double[] p) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < p.length; i++) if (p[i] > 0) sb.append(String.format("%s=%.2f ", TOKENS[i], p[i]));
        return sb.toString().trim();
    }

    // Keep the smallest prefix (by probability) whose sum reaches topP, then renormalise.
    static double[] topP(double[] p, double topP) {
        Integer[] order = new Integer[p.length];
        for (int i = 0; i < p.length; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> Double.compare(p[b], p[a]));
        double[] out = new double[p.length]; double cum = 0;
        for (int i : order) { if (cum >= topP) break; out[i] = p[i]; cum += p[i]; }
        double sum = Arrays.stream(out).sum();
        for (int i = 0; i < out.length; i++) out[i] /= sum;
        return out;
    }

    static Map<String, Integer> sample(double[] p, long seed, int n) {
        Random r = new Random(seed);
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (String t : TOKENS) counts.put(t, 0);
        for (int k = 0; k < n; k++) {
            double x = r.nextDouble(), cum = 0;
            for (int i = 0; i < p.length; i++) { cum += p[i]; if (x < cum || i == p.length - 1) { counts.merge(TOKENS[i], 1, Integer::sum); break; } }
        }
        counts.values().removeIf(v -> v == 0);
        return counts;
    }

    public static void main(String[] args) {
        System.out.println("prompt: \"Refunds reach your bank in ...\"");
        System.out.println("greedy (T -> 0): always \"" + TOKENS[0] + "\"");
        for (double t : new double[] { 0.2, 0.7, 1.0, 1.5 }) System.out.printf("T=%.1f  %s%n", t, show(softmax(t)));
        double[] p = softmax(1.0);
        System.out.println("top-p 0.9 at T=1.0: " + show(topP(p, 0.9)));
        System.out.println("top-k 2 at T=1.0:   keeps only \"" + TOKENS[0] + "\" and \"" + TOKENS[1] + "\"");
        System.out.println("1000 samples at T=1.0, seed 42: " + sample(p, 42, 1000));
        System.out.println("1000 samples at T=0.2, seed 42: " + sample(softmax(0.2), 42, 1000));
        System.out.println("same seed + same settings = same picks here; hosted models only promise best-effort repeatability");
    }
}
