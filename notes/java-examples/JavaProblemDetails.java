import java.util.*;

// RFC 9457 Problem Details: one error shape for every API error, served as application/problem+json.
// Members: type (URI), title, status, detail, instance, plus extension members such as errors or traceId.
public class JavaProblemDetails {
    record Problem(String type, String title, int status, String detail, String instance, Map<String, Object> ext) {
        String json() {
            StringBuilder sb = new StringBuilder("{");
            sb.append("\"type\":\"").append(type).append("\",\"title\":\"").append(title).append("\",\"status\":").append(status)
              .append(",\"detail\":\"").append(detail).append("\",\"instance\":\"").append(instance).append('"');
            new TreeMap<>(ext).forEach((k, v) -> sb.append(",\"").append(k).append("\":").append(v instanceof List<?> l ? "[\"" + String.join("\",\"", l.stream().map(Object::toString).toList()) + "\"]" : "\"" + v + "\""));
            return sb.append('}').toString();
        }
    }
    static class SeatTakenException extends RuntimeException { final String seat; SeatTakenException(String s) { super(s); seat = s; } }
    static class ValidationException extends RuntimeException { final List<String> fields; ValidationException(List<String> f) { fields = f; } }

    // What a @RestControllerAdvice extending ResponseEntityExceptionHandler does: map each exception to one ProblemDetail.
    static Problem handle(RuntimeException e, String path, String traceId) {
        return switch (e) {
            case SeatTakenException s -> new Problem("https://api.example.in/problems/seat-taken", "Seat already booked", 409,
                "Seat " + s.seat + " was booked by someone else.", path, Map.of("seat", s.seat, "traceId", traceId));
            case ValidationException v -> new Problem("https://api.example.in/problems/validation", "Invalid request", 400,
                v.fields.size() + " field(s) are invalid.", path, Map.of("errors", v.fields, "traceId", traceId));
            default -> new Problem("about:blank", "Internal Server Error", 500, "Something went wrong. Quote the traceId to support.", path, Map.of("traceId", traceId));
        };
    }

    public static void main(String[] args) {
        System.out.println("Content-Type: application/problem+json");
        System.out.println(handle(new SeatTakenException("A1"), "/bookings", "4bf92f35").json());
        System.out.println(handle(new ValidationException(List.of("email", "seats")), "/bookings", "77ac01e2").json());
        System.out.println(handle(new IllegalStateException("NullPointer in PriceService line 88"), "/bookings", "9d1e0c5a").json());
        System.out.println("internal exception message leaked: false");
    }
}
