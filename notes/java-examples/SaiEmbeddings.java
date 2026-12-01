import java.util.*;

// Embeddings map text to vectors so that similar meaning lands close together. Real models learn dense vectors; here
// a tiny hand-made 4-dimension "meaning space" (refund, seats, payment, movie) shows cosine similarity, why
// normalised vectors make dot product equal cosine, and why mixing two embedding models breaks search.
public class SaiEmbeddings {
    static double dot(double[] a, double[] b) { double s = 0; for (int i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
    static double norm(double[] a) { return Math.sqrt(dot(a, a)); }
    static double cosine(double[] a, double[] b) { return dot(a, b) / (norm(a) * norm(b)); }
    static double[] unit(double[] a) { double n = norm(a); return Arrays.stream(a).map(x -> x / n).toArray(); }
    static double euclid(double[] a, double[] b) { double s = 0; for (int i = 0; i < a.length; i++) s += (a[i] - b[i]) * (a[i] - b[i]); return Math.sqrt(s); }

    public static void main(String[] args) {
        // dimensions: [refund, seats, payment, movie]
        Map<String, double[]> v = new LinkedHashMap<>();
        v.put("How do I get my money back?", new double[]{0.9, 0.0, 0.4, 0.1});
        v.put("Refund policy for cancelled tickets", new double[]{0.8, 0.1, 0.3, 0.2});
        v.put("Choose seats in row F", new double[]{0.0, 0.9, 0.0, 0.3});
        v.put("Card payment failed twice", new double[]{0.2, 0.0, 0.9, 0.0});
        v.put("Is the new thriller worth watching?", new double[]{0.0, 0.1, 0.0, 0.9});

        String query = "How do I get my money back?";
        double[] q = v.get(query);
        System.out.println("query: " + query);
        v.entrySet().stream().filter(e -> !e.getKey().equals(query))
                .sorted(Comparator.comparingDouble((Map.Entry<String, double[]> e) -> cosine(q, e.getValue())).reversed())
                .forEach(e -> System.out.println(String.format("  cosine=%.3f  %s", cosine(q, e.getValue()), e.getKey())));

        double[] a = v.get("Refund policy for cancelled tickets");
        double[] longer = Arrays.stream(a).map(x -> x * 3).toArray();     // same direction, three times the length
        System.out.println(String.format("scaled copy: cosine=%.3f but euclidean distance=%.3f", cosine(a, longer), euclid(a, longer)));
        System.out.println(String.format("after normalising: dot(q,a)=%.3f equals cosine=%.3f", dot(unit(q), unit(a)), cosine(q, a)));

        // A second model orders its dimensions differently: [movie, payment, seats, refund]. Same text, new space.
        double[] otherModelDoc = new double[]{0.2, 0.3, 0.1, 0.8};
        System.out.println(String.format("query from model A vs document from model B: cosine=%.3f (meaningless, re-embed everything)", cosine(q, otherModelDoc)));
        System.out.println("store dims: 1536-d float32 = " + (1536 * 4) + " bytes per vector; 1M chunks = " + (1536L * 4 * 1_000_000 / (1024 * 1024)) + " MiB before index overhead");
    }
}
