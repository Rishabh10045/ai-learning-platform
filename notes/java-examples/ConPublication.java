import java.util.concurrent.CountDownLatch;

class ConPublication {
    private String[] settings;
    private final CountDownLatch published = new CountDownLatch(1);

    public static void main(String[] args) throws InterruptedException {
        ConPublication example = new ConPublication();
        String[] result = new String[1];
        Thread reader = new Thread(() -> {
            try {
                example.published.await();
                result[0] = example.settings[0];
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
        reader.start();
        example.settings = new String[] { "ready" };
        example.published.countDown();
        reader.join();
        if (!"ready".equals(result[0])) {
            throw new AssertionError("Publication failed");
        }
        System.out.println("reader observed settings: " + result[0]);
    }
}
