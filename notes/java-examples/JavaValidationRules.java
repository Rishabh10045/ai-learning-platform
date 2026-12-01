import java.lang.annotation.*;
import java.lang.reflect.*;
import java.util.*;

// Bean Validation, modelled with our own annotations and reflection: constraints on record components,
// collect ALL violations (not just the first), and a cross-field rule. Jakarta Validation + @Valid does this in Spring.
public class JavaValidationRules {
    @Retention(RetentionPolicy.RUNTIME) @interface NotBlank {}
    @Retention(RetentionPolicy.RUNTIME) @interface Size { int min(); int max(); }
    @Retention(RetentionPolicy.RUNTIME) @interface Pattern { String regexp(); String message(); }
    @Retention(RetentionPolicy.RUNTIME) @interface Min { long value(); }

    record BookingRequest(@NotBlank String showId, @Size(min = 1, max = 6) List<String> seats,
                          @Pattern(regexp = "[^@\\s]+@[^@\\s]+\\.[a-z]+", message = "must be an email") String email,
                          @Min(1) long amountPaise) {}

    static List<String> validate(Record r) throws Exception {
        List<String> errors = new ArrayList<>();
        for (RecordComponent c : r.getClass().getRecordComponents()) {
            Object v = c.getAccessor().invoke(r);
            if (c.isAnnotationPresent(NotBlank.class) && (v == null || v.toString().isBlank())) errors.add(c.getName() + ": must not be blank");
            Size s = c.getAnnotation(Size.class);
            if (s != null && (v == null || ((Collection<?>) v).size() < s.min() || ((Collection<?>) v).size() > s.max())) errors.add(c.getName() + ": size must be between " + s.min() + " and " + s.max());
            Pattern p = c.getAnnotation(Pattern.class);
            if (p != null && (v == null || !v.toString().matches(p.regexp()))) errors.add(c.getName() + ": " + p.message());
            Min m = c.getAnnotation(Min.class);
            if (m != null && ((Number) v).longValue() < m.value()) errors.add(c.getName() + ": must be >= " + m.value());
        }
        if (r instanceof BookingRequest b && b.seats() != null && new HashSet<>(b.seats()).size() != b.seats().size()) errors.add("seats: must not repeat a seat"); // cross-field / class-level rule
        Collections.sort(errors);
        return errors;
    }

    public static void main(String[] args) throws Exception {
        System.out.println("valid: " + validate(new BookingRequest("S1", List.of("A1", "A2"), "d@x.in", 50000)));
        System.out.println("invalid:");
        validate(new BookingRequest(" ", List.of("A1", "A1", "A2", "A3", "A4", "A5", "A6"), "not-an-email", 0)).forEach(e -> System.out.println("  " + e));
        System.out.println("-> 400 Bad Request with every field error, not just the first");
    }
}
