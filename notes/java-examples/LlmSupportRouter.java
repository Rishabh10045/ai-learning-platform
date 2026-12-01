import java.util.*;

// A support assistant is a router in front of three paths: answer from help articles (RAG), do an action through a
// normal service with the user's own identity (tools, confirmation for writes), or hand off to a human. The model is
// an optional dependency: a circuit breaker opens after repeated model failures and the assistant degrades to
// keyword routing and canned answers, while booking itself keeps working on its own path (day 54's rule).
public class LlmSupportRouter {
    enum Route { FAQ, ACTION, HUMAN }
    record Reply(Route route, String text, boolean usedModel) {}

    static int failures = 0, threshold = 3; static boolean open = false;
    static boolean modelUp = true;

    static Route classifyWithModel(String msg) {
        if (!modelUp) throw new IllegalStateException("model timeout after 2s");
        String m = msg.toLowerCase();
        if (m.contains("angry") || m.contains("lawyer") || m.contains("charged twice")) return Route.HUMAN;
        if (m.contains("cancel") || m.contains("change my seat")) return Route.ACTION;
        return Route.FAQ;
    }

    static Route classifyByKeywords(String msg) {
        String m = msg.toLowerCase();
        if (m.contains("cancel")) return Route.ACTION;
        if (m.contains("refund") || m.contains("fee")) return Route.FAQ;
        return Route.HUMAN;                                    // unsure without the model: a person decides
    }

    static Reply handle(String user, String msg) {
        Route r; boolean used = false;
        if (!open) {
            try { r = classifyWithModel(msg); used = true; failures = 0; }
            catch (IllegalStateException e) {
                if (++failures >= threshold) open = true;
                r = classifyByKeywords(msg);
            }
        } else r = classifyByKeywords(msg);
        String text = switch (r) {
            case FAQ -> msg.toLowerCase().contains("fee") ? "Convenience fees are not refunded. [fees]" : "Refunds take 5 to 7 working days. [refund-std]";
            case ACTION -> "I can cancel booking BK-7781 for " + user + " (refund 600). Reply YES to confirm.";
            case HUMAN -> "Connecting you to a support agent with this chat attached. Ticket SUP-" + Math.abs((user + msg).hashCode() % 10000);
        };
        return new Reply(r, text, used);
    }

    static String book(String user) { return "booking service: seat A1 booked for " + user + " (no model involved)"; }

    public static void main(String[] args) {
        String[] msgs = { "When will my refund come?", "Please cancel my booking", "I was charged twice, very angry" };
        System.out.println("model healthy:");
        for (String m : msgs) { Reply r = handle("riya", m); System.out.println("  " + r.route() + (r.usedModel() ? " (model)" : " (fallback)") + " | " + m + " -> " + r.text()); }
        modelUp = false;
        System.out.println("model down:");
        for (String m : List.of("Are fees refunded?", "Please cancel my booking", "Is parking free?", "When will my refund come?")) {
            Reply r = handle("riya", m);
            System.out.println("  breaker " + (open ? "OPEN  " : "closed") + " failures=" + failures + " | " + r.route() + (r.usedModel() ? " (model)" : " (fallback)") + " | " + m + " -> " + r.text());
        }
        System.out.println("  " + book("riya"));
        System.out.println("metrics to watch: containment rate, handoff rate, wrong-action rate, cost per resolved chat, breaker state");
    }
}
