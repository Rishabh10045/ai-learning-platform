import java.util.*;

// An offline evaluation harness for a RAG assistant. A golden set lists questions, the document that should be
// retrieved, and facts the answer must contain. It scores retrieval (hit rate@3, MRR) and answers (correctness and
// groundedness: every number in the answer must appear in the retrieved context). A release gate compares two versions.
public class SaiEvalHarness {
    record Golden(String question, String expectedDoc, List<String> mustContain) {}
    record Run(List<String> retrieved, String context, String answer) {}

    static final List<Golden> GOLDEN = List.of(
        new Golden("How long do refunds take?", "refund-policy", List.of("5 to 7")),
        new Golden("How long are seats held?", "seat-hold", List.of("10 minutes")),
        new Golden("Can I combine an offer with a gift voucher?", "offers", List.of("cannot")),
        new Golden("Are convenience fees refunded?", "refund-policy", List.of("not")),
        new Golden("How many seats can I hold?", "seat-hold", List.of("10 seats")));

    static Map<String, Run> versionA() {
        return Map.of(
            "How long do refunds take?", new Run(List.of("refund-policy", "offers", "seat-hold"), "Refunds take 5 to 7 working days.", "Refunds take 5 to 7 working days."),
            "How long are seats held?", new Run(List.of("offers", "seat-hold", "refund-policy"), "Seats are held for 10 minutes.", "Seats are held for 10 minutes."),
            "Can I combine an offer with a gift voucher?", new Run(List.of("refund-policy", "seat-hold", "offers"), "Offers cannot be combined with gift vouchers.", "No, offers cannot be combined with gift vouchers."),
            "Are convenience fees refunded?", new Run(List.of("offers", "seat-hold", "faq"), "One offer per booking.", "Yes, convenience fees are refunded within 3 days."),
            "How many seats can I hold?", new Run(List.of("seat-hold", "offers", "refund-policy"), "Each user can hold at most 10 seats per show.", "You can hold up to 10 seats per show."));
    }

    static Map<String, Run> versionB() {   // better chunking + reranker
        return Map.of(
            "How long do refunds take?", new Run(List.of("refund-policy", "faq", "offers"), "Refunds take 5 to 7 working days.", "Refunds take 5 to 7 working days."),
            "How long are seats held?", new Run(List.of("seat-hold", "offers", "faq"), "Seats are held for 10 minutes.", "Seats are held for 10 minutes."),
            "Can I combine an offer with a gift voucher?", new Run(List.of("offers", "faq", "seat-hold"), "Offers cannot be combined with gift vouchers.", "No, offers cannot be combined with gift vouchers."),
            "Are convenience fees refunded?", new Run(List.of("refund-policy", "faq", "offers"), "Convenience fees are not refunded.", "No, convenience fees are not refunded."),
            "How many seats can I hold?", new Run(List.of("seat-hold", "offers", "faq"), "Each user can hold at most 10 seats per show.", "You can hold up to 10 seats per show."));
    }

    static boolean grounded(String answer, String context) {
        for (String token : answer.split("[^0-9]+")) if (!token.isEmpty() && !context.contains(token)) return false;
        return true;
    }

    static double[] score(String name, Map<String, Run> runs) {
        double hits = 0, mrr = 0, correct = 0, groundedCount = 0;
        for (Golden g : GOLDEN) {
            Run r = runs.get(g.question());
            int rank = r.retrieved().indexOf(g.expectedDoc());
            if (rank >= 0) { hits++; mrr += 1.0 / (rank + 1); }
            boolean ok = g.mustContain().stream().allMatch(s -> r.answer().toLowerCase().contains(s));
            boolean gr = grounded(r.answer(), r.context());
            if (ok) correct++;
            if (gr) groundedCount++;
            if (!ok || !gr) System.out.println("  " + name + " FAIL: " + g.question() + " -> \"" + r.answer() + "\"" + (gr ? "" : " (ungrounded number)"));
        }
        int n = GOLDEN.size();
        double[] s = {hits / n, mrr / n, correct / n, groundedCount / n};
        System.out.println(String.format("%s: hit@3=%.2f MRR=%.2f correct=%.2f grounded=%.2f", name, s[0], s[1], s[2], s[3]));
        return s;
    }

    public static void main(String[] args) {
        double[] a = score("version A", versionA());
        double[] b = score("version B", versionB());
        boolean gate = b[2] >= a[2] && b[3] >= 0.95 && b[0] >= 0.9;
        System.out.println("release gate (correct must not drop, grounded >= 0.95, hit@3 >= 0.90): " + (gate ? "PASS, ship B" : "FAIL, keep A"));
    }
}
