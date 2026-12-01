import java.util.*;
import java.util.function.*;

// Spring AI's ChatClient runs a request through an ordered chain of advisors before the ChatModel call and back out
// in reverse order afterwards (like servlet filters). This model mimics that chain without any library: a system
// prompt default, a retrieval advisor that adds context, a logger, and a token counter on the way back.
public class SaiAdvisorChain {
    record Request(String system, String user, List<String> context) {}
    record Response(String text, int promptTokens, int completionTokens) {}

    interface Advisor { String name(); int order(); Response around(Request req, Function<Request, Response> next); }

    static int tokens(String s) { return s.isBlank() ? 0 : s.trim().split("\\s+").length; }

    static Advisor advisor(String name, int order, UnaryOperator<Request> before) {
        return new Advisor() {
            public String name() { return name; }
            public int order() { return order; }
            public Response around(Request req, Function<Request, Response> next) {
                Request changed = before.apply(req);
                System.out.println("  before " + name + " (order " + order + ")" + (changed == req ? "" : " -> request changed"));
                Response res = next.apply(changed);
                System.out.println("  after  " + name);
                return res;
            }
        };
    }

    static Response model(Request req) {
        String prompt = req.system() + " " + String.join(" ", req.context()) + " " + req.user();
        String answer = req.context().isEmpty() ? "I don't know based on the documents." : "Refunds are allowed up to 2 hours before the show.";
        System.out.println("  ChatModel.call: " + tokens(prompt) + " prompt tokens (whitespace count), context docs=" + req.context().size());
        return new Response(answer, tokens(prompt), tokens(answer));
    }

    static Response run(List<Advisor> advisors, Request req) {
        List<Advisor> sorted = new ArrayList<>(advisors);
        sorted.sort(Comparator.comparingInt(Advisor::order));   // lower order runs first on the way in
        Function<Request, Response> chain = SaiAdvisorChain::model;
        for (int i = sorted.size() - 1; i >= 0; i--) {
            Advisor a = sorted.get(i);
            Function<Request, Response> next = chain;
            chain = r -> a.around(r, next);
        }
        return chain.apply(req);
    }

    public static void main(String[] args) {
        Advisor rag = advisor("RetrievalAdvisor", 0, r -> new Request(r.system(), r.user(),
                List.of("Policy: tickets can be cancelled up to 2 hours before showtime for a full refund.")));
        Advisor logger = advisor("LoggerAdvisor", 100, r -> r);
        Advisor guard = advisor("InputGuardAdvisor", -100, r -> r);
        Request req = new Request("You answer questions about movie ticket bookings only.", "Can I get a refund on my ticket?", List.of());

        System.out.println("call 1: advisors registered as [rag, logger, guard], run by order:");
        Response res = run(List.of(rag, logger, guard), req);
        System.out.println("content(): " + res.text());
        System.out.println("usage: prompt=" + res.promptTokens() + " completion=" + res.completionTokens());

        System.out.println("call 2: same request without the retrieval advisor:");
        Response bare = run(List.of(logger), req);
        System.out.println("content(): " + bare.text());
    }
}
