import java.util.ArrayList;
import java.util.List;

class ConOddEven {
    private final ArrayList<Integer> values = new ArrayList<>();
    private final int limit;
    private int next = 1;
    private boolean cancelled;

    ConOddEven(int limit) {
        this.limit = limit;
    }

    synchronized void appendParity(int parity) {
        try {
            while (!cancelled && next <= limit) {
                while (!cancelled && next <= limit && next % 2 != parity) wait();
                if (cancelled || next > limit) break;
                values.add(next++);
                notifyAll();
            }
        } catch (InterruptedException e) {
            cancelled = true;
            notifyAll();
            Thread.currentThread().interrupt();
        }
    }

    private static List<Integer> run(int limit) throws InterruptedException {
        var example = new ConOddEven(limit);
        Thread even = new Thread(() -> example.appendParity(0));
        Thread odd = new Thread(() -> example.appendParity(1));
        even.start();
        odd.start();
        even.join();
        odd.join();
        return List.copyOf(example.values);
    }

    public static void main(String[] args) throws InterruptedException {
        List<Integer> result = run(5);
        if (!result.equals(List.of(1, 2, 3, 4, 5)) || !run(0).isEmpty()
                || !run(1).equals(List.of(1)) || !run(2).equals(List.of(1, 2))) {
            throw new AssertionError("Wrong order or termination");
        }
        System.out.println("odd and even workers: " + result);
        System.out.println("limits 0, 1 and 2 also terminated");
    }
}
