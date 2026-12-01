import java.util.*;
import java.util.function.*;

// An agent is a model in a loop: it picks the next action (a tool call or a final answer), the application runs the
// tool, appends the observation, and asks again. What makes it production-safe is everything around the loop: a step
// limit, a token budget, a repeat detector, read-only tools by default, and a human approval gate before a write.
// The "model" here is a scripted planner so the run is deterministic.
public class LlmAgentLoop {
    record Action(String tool, String arg) { boolean isFinal() { return tool.equals("final_answer"); } }
    record Tool(String name, boolean writes, Function<String, String> run) {}
    record Result(String status, int steps, int tokens, List<String> trace) {}

    static final Map<String, Tool> TOOLS = Map.of(
            "find_booking", new Tool("find_booking", false, id -> id.equals("BK-7781") ? "booking BK-7781: 2 seats, show 21:30, paid 640" : "not found"),
            "refund_policy", new Tool("refund_policy", false, x -> "full refund until 2 hours before show; fees not refunded"),
            "cancel_booking", new Tool("cancel_booking", true, id -> "cancelled " + id + ", refund 600 queued"));

    static Result run(String goal, Iterator<Action> planner, int maxSteps, int tokenBudget, Predicate<Action> approve) {
        List<String> trace = new ArrayList<>(); Set<Action> seen = new HashSet<>(); int tokens = 0;
        trace.add("goal: " + goal);
        for (int step = 1; step <= maxSteps; step++) {
            tokens += 900;                                    // each model turn re-reads the growing transcript
            if (tokens > tokenBudget) return new Result("STOP: token budget " + tokenBudget + " reached", step - 1, tokens, trace);
            if (!planner.hasNext()) return new Result("STOP: planner gave no action", step - 1, tokens, trace);
            Action a = planner.next();
            if (a.isFinal()) { trace.add(step + ". final: " + a.arg()); return new Result("DONE", step, tokens, trace); }
            if (!seen.add(a)) { trace.add(step + ". repeated " + a + " -> stop, ask a human"); return new Result("STOP: loop detected", step, tokens, trace); }
            Tool t = TOOLS.get(a.tool());
            String obs = t == null ? "error: unknown tool " + a.tool()
                    : t.writes() && !approve.test(a) ? "denied: user did not approve " + a.tool()
                    : t.run().apply(a.arg());
            trace.add(step + ". " + a.tool() + "(" + a.arg() + ") -> " + obs);
        }
        return new Result("STOP: max steps " + maxSteps, maxSteps, tokens, trace);
    }

    static void print(String title, Result r) {
        System.out.println(title);
        r.trace().forEach(l -> System.out.println("  " + l));
        System.out.println("  => " + r.status() + " after " + r.steps() + " steps, ~" + r.tokens() + " tokens\n");
    }

    public static void main(String[] args) {
        List<Action> good = List.of(new Action("find_booking", "BK-7781"), new Action("refund_policy", ""),
                new Action("cancel_booking", "BK-7781"), new Action("final_answer", "Cancelled BK-7781; 600 refunded in 5-7 days (fees not refunded)."));
        print("1) happy path, user approves the write:", run("cancel BK-7781 and tell me the refund", good.iterator(), 6, 8000, a -> true));
        print("2) same plan, user says no at the approval gate:", run("cancel BK-7781", List.of(good.get(0), good.get(2), new Action("final_answer", "Okay, I did not cancel it.")).iterator(), 6, 8000, a -> false));
        List<Action> stuck = List.of(new Action("find_booking", "BK-9999"), new Action("find_booking", "BK-9999"));
        print("3) a confused model repeats the same call:", run("where is my booking", stuck.iterator(), 6, 8000, a -> true));
        Iterator<Action> wander = new Iterator<>() { int i = 0; public boolean hasNext() { return true; } public Action next() { return new Action("refund_policy", "v" + i++); } };
        print("4) a wandering model hits the limits:", run("explain refunds", wander, 6, 4000, a -> true));
    }
}
