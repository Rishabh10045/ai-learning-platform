import java.util.*;
import java.util.stream.*;

// A complete, dependency-free RAG pipeline: split documents into overlapping chunks, embed them (a toy hashed
// bag-of-words vector stands in for a real embedding model), retrieve top-k above a similarity threshold, and build
// the augmented prompt. An out-of-scope question retrieves nothing, so the prompt tells the model not to answer.
public class SaiRagPipeline {
    record Chunk(String id, String source, String text, double[] vector) {}
    record Hit(Chunk chunk, double score) {}

    static final int DIMS = 256;
    static final Set<String> STOP = Set.of("a", "an", "the", "is", "are", "to", "of", "for", "and", "or", "in", "on", "can", "i", "my", "be", "it", "with", "at", "by", "do", "how", "what", "after", "before");

    static List<String> words(String s) {
        return Arrays.stream(s.toLowerCase().split("[^a-z0-9]+")).filter(w -> !w.isBlank() && !STOP.contains(w))
                .map(w -> w.endsWith("s") && w.length() > 3 ? w.substring(0, w.length() - 1) : w).toList();
    }

    static double[] embed(String text) {
        double[] v = new double[DIMS];
        for (String w : words(text)) v[Math.floorMod(w.hashCode(), DIMS)] += 1;
        double norm = Math.sqrt(Arrays.stream(v).map(x -> x * x).sum());
        if (norm > 0) for (int i = 0; i < DIMS; i++) v[i] /= norm;
        return v;
    }

    static double cosine(double[] a, double[] b) { double s = 0; for (int i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

    // Split on sentences, start a new chunk once maxWords would be exceeded, carry the last sentence over as overlap.
    static List<String> split(String doc, int maxWords) {
        List<String> sentences = Arrays.stream(doc.split("(?<=\\.)\\s+")).toList();
        List<String> chunks = new ArrayList<>();
        List<String> current = new ArrayList<>();
        int count = 0;
        for (String s : sentences) {
            int n = s.split("\\s+").length;
            if (count + n > maxWords && !current.isEmpty()) {
                chunks.add(String.join(" ", current));
                String overlap = current.get(current.size() - 1);
                current = new ArrayList<>(List.of(overlap));
                count = overlap.split("\\s+").length;
            }
            current.add(s);
            count += n;
        }
        if (!current.isEmpty()) chunks.add(String.join(" ", current));
        return chunks;
    }

    public static void main(String[] args) {
        Map<String, String> docs = new LinkedHashMap<>();
        docs.put("refund-policy.md", "Tickets can be cancelled up to 2 hours before showtime. Cancelled tickets are refunded to the original payment method. Refunds take 5 to 7 working days to reach your bank. Convenience fees are not refunded.");
        docs.put("seat-hold.md", "Selected seats are held for 10 minutes while you pay. If payment is not completed the hold expires and seats return to the pool. Each user can hold at most 10 seats per show.");
        docs.put("offers.md", "Bank offers apply only to tickets paid with an eligible card. One offer can be used per booking. Offers cannot be combined with gift vouchers.");

        List<Chunk> store = new ArrayList<>();
        for (var d : docs.entrySet()) {
            List<String> parts = split(d.getValue(), 22);
            for (int i = 0; i < parts.size(); i++) store.add(new Chunk(d.getKey() + "#" + i, d.getKey(), parts.get(i), embed(parts.get(i))));
        }
        System.out.println("ingested " + docs.size() + " documents into " + store.size() + " chunks (target 22 words, whole sentences, 1 sentence overlap)");
        for (Chunk c : store) System.out.println("  " + c.id() + ": " + c.text().split("\\s+").length + " words");

        for (String q : List.of("How long do refunds take to reach my bank?", "How many seats can I hold for one show?", "Which actor plays the villain in the new movie?")) {
            double[] qv = embed(q);
            List<Hit> hits = store.stream().map(c -> new Hit(c, cosine(qv, c.vector())))
                    .filter(h -> h.score() >= 0.25).sorted(Comparator.comparingDouble(Hit::score).reversed()).limit(2).toList();
            System.out.println("Q: " + q);
            if (hits.isEmpty()) {
                System.out.println("  no chunk above threshold 0.25 -> prompt says: answer that the documents do not cover this");
                continue;
            }
            for (Hit h : hits) System.out.println(String.format("  hit %s score=%.2f", h.chunk().id(), h.score()));
            String context = hits.stream().map(h -> "[" + h.chunk().id() + "] " + h.chunk().text()).collect(Collectors.joining("\n"));
            System.out.println("  prompt = instructions + " + hits.size() + " cited chunks (" + context.length() + " chars) + question");
        }
    }
}
