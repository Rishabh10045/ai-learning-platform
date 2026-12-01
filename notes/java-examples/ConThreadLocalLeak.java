import java.util.concurrent.*;

// ThreadLocal gives each thread its own value. Pool threads live forever, so a value set for one request is still
// there when the same thread serves the next request unless it is removed in finally. Child threads only see a parent's
// value with InheritableThreadLocal, and pools do not re-inherit. Run: java notes/java-examples/ConThreadLocalLeak.java
public class ConThreadLocalLeak {
    static final ThreadLocal<String> currentUser = new ThreadLocal<>();
    static final ThreadLocal<StringBuilder> buffer = ThreadLocal.withInitial(StringBuilder::new);
    static final InheritableThreadLocal<String> traceId = new InheritableThreadLocal<>();

    static String handle(String user, boolean cleanUp) {
        String before = currentUser.get();               // what this pooled thread still carries from the last request
        if (user != null) currentUser.set(user);
        try { return "saw before=" + before + ", acting as " + currentUser.get(); }
        finally { if (cleanUp) currentUser.remove(); }
    }

    public static void main(String[] args) throws Exception {
        try (ExecutorService pool = Executors.newSingleThreadExecutor()) {   // one thread, so requests share it
            System.out.println("leaky   req1 (asha):      " + pool.submit(() -> handle("asha", false)).get());
            System.out.println("leaky   req2 (anonymous): " + pool.submit(() -> handle(null, false)).get() + "  <- asha leaked");
            pool.submit(() -> currentUser.remove()).get();
            System.out.println("cleaned req1 (ravi):      " + pool.submit(() -> handle("ravi", true)).get());
            System.out.println("cleaned req2 (anonymous): " + pool.submit(() -> handle(null, true)).get());
        }

        // withInitial: each thread lazily gets its own non-thread-safe object, no locking needed.
        Thread a = new Thread(() -> buffer.get().append("A"));
        Thread b = new Thread(() -> buffer.get().append("B"));
        a.start(); b.start(); a.join(); b.join();
        System.out.println("main's own buffer is untouched: '" + buffer.get() + "'");

        traceId.set("trace-42");
        currentUser.set("main-user");
        String[] child = new String[2];
        Thread c = new Thread(() -> { child[0] = traceId.get(); child[1] = currentUser.get(); });
        c.start(); c.join();
        System.out.println("child thread sees InheritableThreadLocal=" + child[0] + ", plain ThreadLocal=" + child[1]);

        // Virtual threads support ThreadLocal too, but millions of them each holding a big value costs memory.
        String[] v = new String[1];
        Thread vt = Thread.ofVirtual().start(() -> { currentUser.set("virtual-user"); v[0] = currentUser.get(); });
        vt.join();
        System.out.println("virtual thread has its own value: " + v[0] + "; main still " + currentUser.get());
        currentUser.remove(); traceId.remove();
    }
}
