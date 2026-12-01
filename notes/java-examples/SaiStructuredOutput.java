import java.util.*;
import java.util.regex.*;

// Structured output: ask for JSON that matches a schema, then parse it into a Java record and validate it. Models
// sometimes wrap JSON in markdown fences, miss fields or invent values, so the app strips fences, validates, and
// re-asks once with the validation error as feedback (self-correction) before giving up.
public class SaiStructuredOutput {
    record BookingIntent(String movie, String city, int seats, String showTime) {}

    static final String SCHEMA = "{movie: string, city: string, seats: integer 1-10, showTime: HH:mm}";
    static final Pattern FENCE = Pattern.compile("```(?:json)?\\s*([\\s\\S]*?)```");
    static final Pattern FIELD = Pattern.compile("\"(\\w+)\"\\s*:\\s*(\"([^\"]*)\"|-?\\d+)");

    static BookingIntent parse(String raw) {
        Matcher m = FENCE.matcher(raw);
        String json = m.find() ? m.group(1).trim() : raw.trim();
        if (!json.startsWith("{")) throw new IllegalArgumentException("not a JSON object");
        Map<String, String> f = new HashMap<>();
        Matcher fm = FIELD.matcher(json);
        while (fm.find()) f.put(fm.group(1), fm.group(3) != null ? fm.group(3) : fm.group(2));
        for (String k : List.of("movie", "city", "seats", "showTime")) if (!f.containsKey(k)) throw new IllegalArgumentException("missing field " + k);
        int seats = Integer.parseInt(f.get("seats"));
        if (seats < 1 || seats > 10) throw new IllegalArgumentException("seats must be 1-10, got " + seats);
        if (!f.get("showTime").matches("([01]\\d|2[0-3]):[0-5]\\d")) throw new IllegalArgumentException("showTime must be HH:mm, got " + f.get("showTime"));
        return new BookingIntent(f.get("movie"), f.get("city"), seats, f.get("showTime"));
    }

    static BookingIntent extract(String userText, List<String> modelReplies) {
        String feedback = "";
        for (int attempt = 0; attempt < modelReplies.size(); attempt++) {
            String reply = modelReplies.get(attempt);
            System.out.println("  attempt " + (attempt + 1) + (feedback.isEmpty() ? "" : " (with feedback: " + feedback + ")"));
            try {
                BookingIntent intent = parse(reply);
                System.out.println("  valid -> " + intent);
                return intent;
            } catch (RuntimeException e) {
                feedback = e.getMessage();
                System.out.println("  invalid: " + feedback);
            }
        }
        System.out.println("  giving up after " + modelReplies.size() + " attempts: ask the user to rephrase");
        return null;
    }

    public static void main(String[] args) {
        System.out.println("format instructions appended to the prompt: respond with JSON only, schema " + SCHEMA);
        System.out.println("case 1: fenced but valid JSON");
        extract("2 tickets for Dune 3 in Pune at 7:30 pm", List.of("Sure! ```json\n{\"movie\":\"Dune 3\",\"city\":\"Pune\",\"seats\":2,\"showTime\":\"19:30\"}\n```"));
        System.out.println("case 2: wrong time format, fixed on retry");
        extract("4 seats for Dune 3, Mumbai, 9.45 pm", List.of("{\"movie\":\"Dune 3\",\"city\":\"Mumbai\",\"seats\":4,\"showTime\":\"9.45 pm\"}",
                "{\"movie\":\"Dune 3\",\"city\":\"Mumbai\",\"seats\":4,\"showTime\":\"21:45\"}"));
        System.out.println("case 3: model keeps inventing a value");
        extract("tickets for the whole office for Dune 3", List.of("{\"movie\":\"Dune 3\",\"city\":\"Pune\",\"seats\":40,\"showTime\":\"19:30\"}",
                "{\"movie\":\"Dune 3\",\"city\":\"Pune\",\"seats\":25,\"showTime\":\"19:30\"}"));
    }
}
