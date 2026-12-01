import java.util.*;

// What a test slice loads, modelled: @WebMvcTest keeps web-layer beans and needs the service mocked;
// @DataJpaTest keeps JPA beans; @SpringBootTest loads everything. Smaller contexts start faster and fail for clearer reasons.
public class JavaSliceTests {
    enum Layer { WEB, SERVICE, DATA, MESSAGING, CONFIG }
    record Bean(String name, Layer layer, double startupMs) {}

    static final List<Bean> app = List.of(
        new Bean("BookingController", Layer.WEB, 15), new Bean("GlobalExceptionHandler", Layer.WEB, 5), new Bean("JsonMapper", Layer.CONFIG, 40),
        new Bean("BookingService", Layer.SERVICE, 10), new Bean("PricingService", Layer.SERVICE, 10),
        new Bean("BookingRepository", Layer.DATA, 120), new Bean("EntityManagerFactory", Layer.DATA, 900), new Bean("DataSource", Layer.DATA, 300),
        new Bean("KafkaTemplate", Layer.MESSAGING, 400), new Bean("BookingEventsListener", Layer.MESSAGING, 50));

    static void slice(String annotation, Set<Layer> keep, List<String> mocks) {
        List<Bean> beans = app.stream().filter(b -> keep.contains(b.layer())).toList();
        double ms = beans.stream().mapToDouble(Bean::startupMs).sum();
        System.out.printf("%-16s beans=%2d startup~%5.0f ms  %s%s%n", annotation, beans.size(), ms,
            beans.stream().map(Bean::name).toList(), mocks.isEmpty() ? "" : "  @MockitoBean " + mocks);
    }

    public static void main(String[] args) {
        slice("@WebMvcTest", EnumSet.of(Layer.WEB, Layer.CONFIG), List.of("BookingService"));
        slice("@DataJpaTest", EnumSet.of(Layer.DATA), List.of());
        slice("@JsonTest", EnumSet.of(Layer.CONFIG), List.of());
        slice("@SpringBootTest", EnumSet.allOf(Layer.class), List.of());
        System.out.println("rule: many fast unit tests, some slice tests, few full-context tests");
    }
}
