import java.util.*;
import java.util.function.*;

// The tool-calling loop: the model replies with tool calls, the application runs them and sends the results back,
// until the model answers in text. This model adds what Spring AI 2.1 adds: a per-tool and total call limit, tool
// errors returned to the model as messages, and a tool marked "requires confirmation" that pauses the loop.
public class SaiToolLoop {
    record ToolCall(String name, String args) {}
    record Tool(String name, boolean requiresConfirmation, Function<String, String> body) {}

    static final Map<String, Tool> TOOLS = new LinkedHashMap<>();
    static {
        TOOLS.put("findShows", new Tool("findShows", false, a -> "PVR Pune 19:30 (42 seats), INOX Pune 21:45 (8 seats)"));
        TOOLS.put("seatMap", new Tool("seatMap", false, a -> { if (a.contains("INOX")) throw new IllegalStateException("seat service timeout"); return "row F 7-8 free"; }));
        TOOLS.put("bookSeats", new Tool("bookSeats", true, a -> "booking BK-7781 confirmed"));
    }

    // Scripted "model": decides the next step from the transcript so far.
    static List<ToolCall> model(List<String> transcript, int round) {
        return switch (round) {
            case 0 -> List.of(new ToolCall("findShows", "city=Pune, movie=Dune 3, date=today"));
            case 1 -> List.of(new ToolCall("seatMap", "show=INOX Pune 21:45"), new ToolCall("seatMap", "show=PVR Pune 19:30"));
            case 2 -> List.of(new ToolCall("seatMap", "show=PVR Pune 19:30"));   // a confused model asks again
            case 3 -> List.of(new ToolCall("bookSeats", "show=PVR Pune 19:30 seats=F7,F8"));
            default -> List.of();
        };
    }

    public static void main(String[] args) {
        int maxPerTool = 2, maxTotal = 5;
        Map<String, Integer> perTool = new HashMap<>();
        int total = 0;
        List<String> transcript = new ArrayList<>(List.of("user: book 2 seats for Dune 3 tonight in Pune"));
        for (int round = 0; ; round++) {
            List<ToolCall> calls = model(transcript, round);
            if (calls.isEmpty()) { System.out.println("model: final answer in text"); break; }
            List<ToolCall> needApproval = calls.stream().filter(c -> TOOLS.get(c.name()).requiresConfirmation()).toList();
            if (!needApproval.isEmpty()) {
                System.out.println("round " + round + ": PAUSED, waiting for the user to approve " + needApproval);
                boolean approved = true;   // the app shows "Book F7, F8 at PVR 19:30 for Rs 640?" and the user taps Yes
                System.out.println("  user decision: " + (approved ? "APPROVE" : "REJECT"));
                if (!approved) { transcript.add("tool bookSeats: rejected by user"); continue; }
            }
            for (ToolCall c : calls) {
                total++;
                int used = perTool.merge(c.name(), 1, Integer::sum);
                if (used > maxPerTool || total > maxTotal) {
                    transcript.add("tool " + c.name() + ": limit reached");
                    System.out.println("round " + round + ": " + c.name() + " -> limit reached, told to the model");
                    continue;
                }
                String result;
                try { result = TOOLS.get(c.name()).body().apply(c.args()); }
                catch (RuntimeException e) { result = "ERROR " + e.getMessage(); }   // returned to the model, not thrown to the user
                transcript.add("tool " + c.name() + "(" + c.args() + "): " + result);
                System.out.println("round " + round + ": " + c.name() + "(" + c.args() + ") -> " + result);
            }
        }
        System.out.println("tool calls requested: " + total + " (limits: " + maxPerTool + " per tool, " + maxTotal + " per turn)");
        System.out.println("transcript size sent back to the model on the last round: " + transcript.size() + " messages");
    }
}
