import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicReference;

class ConCasClaim {
    public static void main(String[] args) throws InterruptedException {
        AtomicReference<String> owner = new AtomicReference<>();
        CountDownLatch start = new CountDownLatch(1);
        boolean[] wins = new boolean[2];
        Thread first = new Thread(() -> claim(start, owner, wins, 0));
        Thread second = new Thread(() -> claim(start, owner, wins, 1));
        first.start();
        second.start();
        start.countDown();
        first.join();
        second.join();

        int successes = (wins[0] ? 1 : 0) + (wins[1] ? 1 : 0);
        String expectedOwner = wins[0] ? "U1" : "U2";
        if (successes != 1 || !expectedOwner.equals(owner.get())) {
            throw new AssertionError("One claim must succeed and own the seat");
        }
        System.out.println("successful claims: " + successes);
        System.out.println("owner agrees with winning claim: true");
    }

    private static void claim(CountDownLatch start, AtomicReference<String> owner,
                              boolean[] wins, int slot) {
        try {
            start.await();
            wins[slot] = owner.compareAndSet(null, "U" + (slot + 1));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
