import java.util.*;

// Cost and latency of an LLM feature are arithmetic you can do before launch. Cost = input tokens x input price +
// output tokens x output price (output is usually priced several times higher). Latency ~ time to first token +
// output tokens x time per output token, so long answers are slow even on a fast model. The prices below are
// EXAMPLE numbers for the arithmetic, not any provider's current price list: always read the live pricing page.
public class LlmCostLatency {
    record Model(String name, double inPerMillion, double outPerMillion, double ttftMs, double msPerOutToken) {}
    record Plan(String name, Model model, int inTokens, int outTokens, double cachedShare, double retryRate) {}

    static final Model LARGE = new Model("large model", 2.50, 10.00, 600, 20);
    static final Model SMALL = new Model("small model", 0.15, 0.60, 300, 8);

    // Cached input tokens are billed here at an example 10% of the normal input price; providers differ.
    static double costUsd(Plan p) {
        double in = p.inTokens() * (1 - p.cachedShare()) * p.model().inPerMillion() + p.inTokens() * p.cachedShare() * p.model().inPerMillion() * 0.1;
        double out = p.outTokens() * p.model().outPerMillion();
        return (in + out) / 1_000_000 * (1 + p.retryRate());
    }

    static double latencyMs(Plan p) { return p.model().ttftMs() + p.outTokens() * p.model().msPerOutToken(); }

    public static void main(String[] args) {
        int perDay = 200_000;            // chat requests per day
        double usdToInr = 84.0;          // example rate for the arithmetic
        List<Plan> plans = List.of(
                new Plan("baseline: large model, 6 chunks, 400-token answers", LARGE, 5200, 400, 0.0, 0.05),
                new Plan("trim context to 3 chunks, answers capped at 150", LARGE, 2900, 150, 0.0, 0.05),
                new Plan("+ prompt caching of the fixed 1800-token prefix", LARGE, 2900, 150, 1800.0 / 2900, 0.05),
                new Plan("+ route 80% easy questions to a small model", null, 2900, 150, 1800.0 / 2900, 0.05));
        System.out.printf("%-52s %10s %12s %9s%n", "plan", "$/request", "INR/month", "latency");
        for (Plan p : plans) {
            double cost, lat;
            if (p.model() == null) {
                Plan big = new Plan(p.name(), LARGE, p.inTokens(), p.outTokens(), p.cachedShare(), p.retryRate());
                Plan small = new Plan(p.name(), SMALL, p.inTokens(), p.outTokens(), p.cachedShare(), p.retryRate());
                cost = 0.2 * costUsd(big) + 0.8 * costUsd(small);
                lat = 0.2 * latencyMs(big) + 0.8 * latencyMs(small);
            } else { cost = costUsd(p); lat = latencyMs(p); }
            System.out.printf("%-52s %10.5f %,12.0f %7.0fms%n", p.name(), cost, cost * perDay * 30 * usdToInr, lat);
        }
        Plan base = plans.get(0);
        System.out.printf("%nstreaming does not change cost: first words after ~%.0f ms instead of the full %.0f ms%n", base.model().ttftMs(), latencyMs(base));
        System.out.printf("a retry storm (3 attempts on 30%% of calls) multiplies baseline cost by %.2f%n", (1 + 0.3 * 2) / (1 + base.retryRate()));
        System.out.println("track gen_ai.client.token.usage per feature and alert on cost per request, not only on the monthly bill");
    }
}
