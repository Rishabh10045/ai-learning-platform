import java.util.*;

// Sealed interfaces + records + pattern-matching switch: the compiler checks every case is handled.
public class JavaSealedPayments {
    sealed interface PaymentResult permits Success, Declined, Pending {}
    record Success(String txnId, long paise) implements PaymentResult {}
    record Declined(String reason, boolean retryable) implements PaymentResult {}
    record Pending(String txnId, int pollAfterSeconds) implements PaymentResult {}

    // No default branch: if a new permitted type is added, this switch stops compiling until it is handled.
    static String next(PaymentResult r) {
        return switch (r) {
            case Success s -> "confirm booking, txn " + s.txnId();
            case Declined d when d.retryable() -> "ask user to retry: " + d.reason();
            case Declined d -> "release seats: " + d.reason();
            case Pending p -> "poll again in " + p.pollAfterSeconds() + "s";
        };
    }

    public static void main(String[] args) {
        List<PaymentResult> results = List.of(new Success("T1", 50000), new Declined("bank timeout", true),
            new Declined("card blocked", false), new Pending("T2", 5));
        for (PaymentResult r : results) System.out.println(r.getClass().getSimpleName() + " -> " + next(r));
        System.out.println("permitted: " + Arrays.stream(PaymentResult.class.getPermittedSubclasses()).map(Class::getSimpleName).toList());
        System.out.println("is sealed: " + PaymentResult.class.isSealed());
    }
}
