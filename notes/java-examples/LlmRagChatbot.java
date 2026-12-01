import java.util.*;
import java.util.stream.*;

// A RAG chatbot is RAG plus conversation. The hard part is the follow-up: "and for IMAX?" means nothing to a vector
// search on its own. So each turn: (1) rewrite the follow-up into a standalone question using recent history,
// (2) retrieve with a score threshold and an access filter, (3) answer only from the retrieved passages and cite
// them, or say "I don't know" and offer a human, (4) store the turn. Retrieval here is word overlap, not embeddings.
public class LlmRagChatbot {
    record Doc(String id, String audience, String text) {}
    record Hit(Doc doc, double score) {}

    static final List<Doc> DOCS = List.of(
            new Doc("refund-std", "all", "Standard tickets can be cancelled for a refund up to 2 hours before the show."),
            new Doc("refund-imax", "all", "IMAX tickets can be cancelled for a refund up to 24 hours before the show."),
            new Doc("fees", "all", "Convenience fees are not refunded when a ticket is cancelled."),
            new Doc("partner-payout", "partner", "Cinema partners receive payouts every Tuesday."));
    static final Set<String> STOP = Set.of("a", "the", "can", "i", "my", "for", "up", "to", "be", "is", "are", "and", "what", "about", "when", "do", "how", "ticket", "tickets", "before", "show");

    static Set<String> words(String s) {
        return Arrays.stream(s.toLowerCase().replaceAll("[^a-z0-9 ]", " ").split("\\s+")).filter(w -> !w.isBlank() && !STOP.contains(w))
                .map(w -> w.endsWith("ed") ? w.substring(0, w.length() - 2) : w.endsWith("s") ? w.substring(0, w.length() - 1) : w).collect(Collectors.toSet());
    }

    // (1) Condense: a real system asks a small model to rewrite the follow-up; here a rule swaps the hall type in the
    // previous user question ("and for IMAX?" after a question about standard tickets).
    static String standalone(String question, List<String> history) {
        var m = java.util.regex.Pattern.compile("(?i)^(?:and|what about)\\s+(?:for\\s+)?(.+?)\\??$").matcher(question.trim());
        if (history.isEmpty() || !m.matches()) return question;
        String lastUser = history.get(history.size() - 2);
        return lastUser.replaceAll("(?i)\\b(standard|imax)\\b", m.group(1));
    }

    static List<Hit> retrieve(String q, String audience, double threshold) {
        Set<String> qw = words(q);
        return DOCS.stream().filter(d -> d.audience().equals("all") || d.audience().equals(audience))
                .map(d -> { Set<String> dw = words(d.text()); long common = qw.stream().filter(dw::contains).count(); return new Hit(d, qw.isEmpty() ? 0 : (double) common / qw.size()); })
                .filter(h -> h.score() >= threshold).sorted(Comparator.comparingDouble(Hit::score).reversed()).limit(2).toList();
    }

    static String answer(List<Hit> hits) {
        if (hits.isEmpty()) return "I don't know from our help articles. Shall I connect you to a support agent?";
        Hit top = hits.get(0);   // the model would write one answer grounded in the passages; we quote the best one
        return top.doc().text() + " " + hits.stream().map(h -> "[" + h.doc().id() + "]").collect(Collectors.joining(""));
    }

    public static void main(String[] args) {
        List<String> history = new ArrayList<>();
        for (String q : List.of("Can I cancel a standard ticket and get a refund?", "and for IMAX?", "Are fees refunded?", "When do partners get payouts?", "Can I bring food inside?")) {
            String sq = standalone(q, history);
            List<Hit> hits = retrieve(sq, "customer", 0.5);
            String a = answer(hits);
            System.out.println("user: " + q);
            if (!sq.equals(q)) System.out.println("  rewritten: " + sq);
            System.out.println("  retrieved: " + hits.stream().map(h -> h.doc().id() + String.format("(%.2f)", h.score())).toList());
            System.out.println("  bot: " + a);
            history.add(q); history.add(a);
        }
        System.out.println("history kept: " + history.size() / 2 + " turns; partner-only docs never reach a customer prompt");
    }
}
