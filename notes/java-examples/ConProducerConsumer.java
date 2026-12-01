import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

class ConProducerConsumer {
    private record Item(int id, boolean stop) {}

    public static void main(String[] args) throws Exception {
        var queue = new ArrayBlockingQueue<Item>(1);
        var workers = Executors.newFixedThreadPool(2);
        try {
            var consumer = workers.submit(() -> {
                var ids = new ArrayList<Integer>();
                for (;;) {
                    Item item = queue.take();
                    if (item.stop()) return ids;
                    ids.add(item.id());
                }
            });
            var producer = workers.submit(() -> {
                queue.put(new Item(7, false));
                queue.put(new Item(8, false));
                queue.put(new Item(0, true));
                return null;
            });
            producer.get(5, TimeUnit.SECONDS);
            List<Integer> processed = consumer.get(5, TimeUnit.SECONDS);
            if (!processed.equals(List.of(7, 8))) throw new AssertionError(processed);
            System.out.println("processed: " + processed);
            System.out.println("consumer stopped after the queued work");
        } finally {
            workers.shutdownNow();
        }
    }
}
