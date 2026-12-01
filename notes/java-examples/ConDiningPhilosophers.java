import java.util.ArrayList;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

class ConDiningPhilosophers {
    public static void main(String[] args) throws Exception {
        int seats = 5;
        ReentrantLock[] forks = new ReentrantLock[seats];
        for (int i = 0; i < seats; i++) forks[i] = new ReentrantLock();

        var start = new CyclicBarrier(seats);
        var diners = Executors.newFixedThreadPool(seats);
        try {
            var meals = new ArrayList<Future<Integer>>();
            for (int i = 0; i < seats; i++) {
                int left = i;
                int right = (i + 1) % seats;
                meals.add(diners.submit(() -> {
                    start.await(5, TimeUnit.SECONDS);
                    ReentrantLock first = forks[Math.min(left, right)];
                    ReentrantLock second = forks[Math.max(left, right)];
                    first.lockInterruptibly();
                    try {
                        second.lockInterruptibly();
                        try {
                            return 1;
                        } finally {
                            second.unlock();
                        }
                    } finally {
                        first.unlock();
                    }
                }));
            }
            int completed = 0;
            for (var meal : meals) completed += meal.get(5, TimeUnit.SECONDS);
            if (completed != seats) throw new AssertionError("A diner missed the round");
            System.out.println("diners completing one meal: " + completed);
        } finally {
            diners.shutdownNow();
        }
    }
}
