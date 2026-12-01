import java.util.ArrayDeque;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.Condition;
import java.util.concurrent.locks.ReentrantLock;

class ConBoundedBuffer {
    private final ArrayDeque<Integer> queue = new ArrayDeque<>();
    private final ReentrantLock lock = new ReentrantLock();
    private final Condition notEmpty = lock.newCondition();
    private final Condition notFull = lock.newCondition();

    void put(int value) throws InterruptedException {
        lock.lockInterruptibly();
        try {
            while (queue.size() == 1) notFull.await();
            queue.addLast(value);
            notEmpty.signal();
        } finally {
            lock.unlock();
        }
    }

    int take() throws InterruptedException {
        lock.lockInterruptibly();
        try {
            while (queue.isEmpty()) notEmpty.await();
            int value = queue.removeFirst();
            notFull.signal();
            return value;
        } finally {
            lock.unlock();
        }
    }

    public static void main(String[] args) throws Exception {
        ConBoundedBuffer buffer = new ConBoundedBuffer();
        buffer.put(7);
        var tasks = Executors.newFixedThreadPool(2);
        try {
            var producer = tasks.submit(() -> { buffer.put(8); return "done"; });
            var consumer = tasks.submit(() -> List.of(buffer.take(), buffer.take()));
            var values = consumer.get(5, TimeUnit.SECONDS);
            producer.get(5, TimeUnit.SECONDS);
            if (!values.equals(List.of(7, 8))) throw new AssertionError(values);
            System.out.println("capacity: 1");
            System.out.println("consumed in order: " + values);
        } finally {
            tasks.shutdownNow();
        }
    }
}
